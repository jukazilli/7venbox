import { Client } from 'pg';
import {
  HOST_ONLY_SESSION_COOKIE_NAME,
  buildClearHostOnlySessionCookie,
  buildHostOnlySessionCookie,
  constantTimeEqual,
  createPkcePair,
  evaluateSessionState,
  generateOpaqueToken,
  hashOpaqueToken,
  parseAllowedOrigins,
  readCookieValue,
  validateCsrfOrigin,
  validateReturnTo,
  type ProductId,
  type ProductSession,
} from '@7venbox/auth-core';
import {
  formatPublicRatingSummary,
  isValidRatingToolId,
  validateRatingPayload,
} from './ratings.ts';
import {
  buildSharedCsv,
  isShareRateLimited,
  renderSharedNotFoundHtml,
  renderSharedResultHtml,
  validateSharePayload,
  type ShareSnapshotPayload,
} from './shares.ts';
import { handleTicBlogRequest } from './blog-ssr.ts';

export interface Env {
  readonly ASSETS: Fetcher;
  readonly MEDIA_BUCKET: R2Bucket;
  readonly HYPERDRIVE: Hyperdrive;
  readonly PRODUCT_ID: ProductId;
  readonly ALLOWED_ORIGINS: string;
  readonly ACCOUNT_URL?: string;
  readonly ACCOUNT_SERVICE?: Fetcher;
  readonly PAINEL_SERVICE?: Fetcher;
  readonly ENV_NAME?: string;
  readonly ADSENSE_CLIENT_ID?: string;
  readonly TURNSTILE_SECRET_KEY?: string;
  readonly TURNSTILE_HOSTNAMES?: string;
}

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const OIDC_STATE_TTL_SECONDS = 600; // 10 minutes
const OIDC_VERIFIER_COOKIE_NAME = '__Host-satortenet_oidc_v';
const DEFAULT_ACCOUNT_URL = 'https://account.satortenet.com';
const SHARE_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24,80}$/;
const ALLOWED_MEDIA_CONTENT_TYPES = new Set<string>(['image/avif', 'image/webp', 'image/svg+xml']);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders: Readonly<Record<string, string>> = {},
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function getAccountOrigin(env: Env): string {
  return (env.ACCOUNT_URL?.trim() || DEFAULT_ACCOUNT_URL).replace(/\/+$/, '');
}

function assertCsrf(request: Request, env: Env, requestUrl: URL): Response | null {
  const origin = request.headers.get('Origin');
  const secFetchSite = request.headers.get('Sec-Fetch-Site');
  const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS, requestUrl.origin);
  if (!validateCsrfOrigin(origin, allowedOrigins, secFetchSite)) {
    return jsonResponse({ error: 'Origem da requisição não autorizada.' }, 403);
  }
  return null;
}

async function withDbClient<T>(env: Env, fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({
    connectionString: env.HYPERDRIVE.connectionString,
  });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function getAuthenticatedSession(
  client: Client,
  request: Request,
  productId: ProductId,
): Promise<{
  readonly sessionId: string;
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
} | null> {
  const rawToken = readCookieValue(request.headers.get('Cookie'), HOST_ONLY_SESSION_COOKIE_NAME);
  if (!rawToken || rawToken.length < 32) {
    return null;
  }
  const tokenHash = await hashOpaqueToken(rawToken);
  const res = await client.query<{
    id: string;
    user_id: string;
    product_id: ProductId;
    token_hash: string;
    issued_at: Date;
    expires_at: Date;
    revoked_at: Date | null;
    email: string;
    display_name: string;
  }>(
    `SELECT s.id, s.user_id, s.product_id, s.token_hash, s.issued_at, s.expires_at, s.revoked_at,
            u.email, u.display_name
       FROM product_sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND u.deleted_at IS NULL AND u.status = 'active'
      LIMIT 1`,
    [tokenHash],
  );
  const row = res.rows[0];
  if (!row) {
    return null;
  }
  const session: ProductSession = {
    id: row.id,
    userId: row.user_id,
    productId: row.product_id,
    tokenHash: row.token_hash,
    issuedAtIso: row.issued_at.toISOString(),
    expiresAtIso: row.expires_at.toISOString(),
    revokedAtIso: row.revoked_at ? row.revoked_at.toISOString() : null,
  };
  const state = evaluateSessionState(session, productId, new Date().toISOString());
  if (state !== 'authenticated') {
    return null;
  }
  return {
    sessionId: row.id,
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name,
  };
}

async function handleMediaRequest(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  url: URL,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  const key = decodeURIComponent(url.pathname.slice('/media/'.length));
  if (key === '' || key.includes('..') || key.startsWith('/')) {
    return new Response('Not Found', { status: 404 });
  }

  const cache = caches.default;
  const cacheKey = new Request(url.toString(), { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    return request.method === 'HEAD'
      ? new Response(null, { status: cached.status, headers: cached.headers })
      : cached;
  }

  const object = await env.MEDIA_BUCKET.get(key);
  if (!object) {
    return new Response('Not Found', { status: 404 });
  }

  const rawType = object.httpMetadata?.contentType ?? 'application/octet-stream';
  const contentType = ALLOWED_MEDIA_CONTENT_TYPES.has(rawType)
    ? rawType
    : 'application/octet-stream';
  const headers = new Headers();
  headers.set('Content-Type', contentType);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('ETag', object.httpEtag);

  const response = new Response(object.body, { status: 200, headers });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  if (request.method === 'HEAD') {
    return new Response(null, { status: 200, headers });
  }
  return response;
}

async function handleHealth(env: Env): Promise<Response> {
  try {
    const dbCheck = await withDbClient(env, async (client) => {
      const res = await client.query<{ ok: number }>('SELECT 1 AS ok');
      return res.rows[0]?.ok === 1;
    });
    return jsonResponse({
      ok: dbCheck,
      service: 'satortenet-tic',
      db: dbCheck ? 'connected' : 'error',
      r2: 'bound',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'health_error', message: String(err) }));
    return jsonResponse(
      {
        ok: false,
        service: 'satortenet-tic',
        db: 'unavailable',
        r2: 'bound',
        timestamp: new Date().toISOString(),
      },
      503,
    );
  }
}

async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  const contentLength = Number(request.headers.get('Content-Length') ?? '0');
  if (contentLength > 64_000) {
    return null;
  }
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

async function handleSsoStart(request: Request, env: Env, url: URL): Promise<Response> {
  const intent = url.searchParams.get('intent') === 'register' ? 'register' : 'login';
  const rawNext = url.searchParams.get('next') ?? '/minhas-atividades';
  const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS, url.origin);
  const returnTo = validateReturnTo(rawNext, allowedOrigins, '/minhas-atividades');
  const accountOrigin = getAccountOrigin(env);
  const callbackUrl = `${url.origin}/api/v1/auth/sso/callback`;

  const state = generateOpaqueToken(24);
  const nonce = generateOpaqueToken(24);
  const pkce = await createPkcePair();
  const stateHash = await hashOpaqueToken(state);
  const nonceHash = await hashOpaqueToken(nonce);
  const pkceVerifierHash = await hashOpaqueToken(pkce.codeVerifier);
  const expiresAtIso = new Date(Date.now() + OIDC_STATE_TTL_SECONDS * 1000).toISOString();

  await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_product_id', $1, true)`, [env.PRODUCT_ID]);
      await client.query(
        `INSERT INTO oidc_auth_states (
           product_id, state_hash, nonce_hash, pkce_verifier_hash, return_to, expires_at
         ) VALUES ($1, $2, $3, $4, $5, $6)`,
        [env.PRODUCT_ID, stateHash, nonceHash, pkceVerifierHash, returnTo, expiresAtIso],
      );
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  const target = new URL(`/${intent === 'register' ? 'criar-conta' : 'entrar'}`, accountOrigin);
  target.searchParams.set('client_id', env.PRODUCT_ID);
  target.searchParams.set('redirect_uri', callbackUrl);
  target.searchParams.set('code_challenge', pkce.codeChallenge);
  target.searchParams.set('state', state);

  return new Response(null, {
    status: 302,
    headers: {
      Location: target.toString(),
      'Set-Cookie': buildHostOnlySessionCookie(
        pkce.codeVerifier,
        OIDC_STATE_TTL_SECONDS,
        OIDC_VERIFIER_COOKIE_NAME,
      ),
      'Cache-Control': 'no-store',
    },
  });
}

async function handleSsoCallback(request: Request, env: Env, url: URL): Promise<Response> {
  const clearVerifierCookie = buildClearHostOnlySessionCookie(OIDC_VERIFIER_COOKIE_NAME);
  const failRedirect = () =>
    new Response(null, {
      status: 302,
      headers: {
        Location: `${url.origin}/minhas-atividades?sso_error=1`,
        'Set-Cookie': clearVerifierCookie,
        'Cache-Control': 'no-store',
      },
    });

  const code = url.searchParams.get('code')?.trim() ?? '';
  const state = url.searchParams.get('state')?.trim() ?? '';
  const verifier =
    readCookieValue(request.headers.get('Cookie'), OIDC_VERIFIER_COOKIE_NAME)?.trim() ?? '';

  if (code.length < 32 || state.length < 24 || verifier.length < 43) {
    return failRedirect();
  }

  const stateHash = await hashOpaqueToken(state);
  const verifierHash = await hashOpaqueToken(verifier);
  const callbackUrl = `${url.origin}/api/v1/auth/sso/callback`;

  const stateRow = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_product_id', $1, true)`, [env.PRODUCT_ID]);
      const res = await client.query<{
        id: string;
        pkce_verifier_hash: string;
        return_to: string;
        expires_at: Date;
        consumed_at: Date | null;
      }>(
        `SELECT id, pkce_verifier_hash, return_to, expires_at, consumed_at
           FROM oidc_auth_states
          WHERE state_hash = $1
          FOR UPDATE`,
        [stateHash],
      );
      const row = res.rows[0];
      if (
        !row ||
        row.consumed_at !== null ||
        row.expires_at.getTime() <= Date.now() ||
        !constantTimeEqual(verifierHash, row.pkce_verifier_hash)
      ) {
        await client.query('ROLLBACK');
        return null;
      }
      await client.query(`UPDATE oidc_auth_states SET consumed_at = now() WHERE id = $1`, [row.id]);
      await client.query('COMMIT');
      return row;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (!stateRow) {
    return failRedirect();
  }

  const accountOrigin = getAccountOrigin(env);
  const tokenPayload = JSON.stringify({
    code,
    codeVerifier: verifier,
    clientId: env.PRODUCT_ID,
    redirectUri: callbackUrl,
  });
  let tokenResp: Response;
  try {
    tokenResp = env.ACCOUNT_SERVICE
      ? await env.ACCOUNT_SERVICE.fetch('https://account.satortenet.com/api/v1/sso/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: tokenPayload,
        })
      : await fetch(`${accountOrigin}/api/v1/sso/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: tokenPayload,
        });
  } catch {
    return failRedirect();
  }

  if (!tokenResp.ok) {
    return failRedirect();
  }
  let userId = '';
  try {
    const parsed = (await tokenResp.json()) as {
      user?: { id?: unknown };
    };
    if (typeof parsed?.user?.id === 'string' && UUID_PATTERN.test(parsed.user.id)) {
      userId = parsed.user.id;
    }
  } catch {
    return failRedirect();
  }
  if (!userId) {
    return failRedirect();
  }

  const opaqueToken = generateOpaqueToken(32);
  const tokenHash = await hashOpaqueToken(opaqueToken);
  const expiresAtIso = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  await withDbClient(env, async (client) => {
    await client.query(
      `INSERT INTO product_sessions (user_id, product_id, token_hash, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [userId, env.PRODUCT_ID, tokenHash, expiresAtIso],
    );
  });

  const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS, url.origin);
  const safeDest = validateReturnTo(stateRow.return_to, allowedOrigins, '/minhas-atividades');
  const finalLocation = safeDest.startsWith('http') ? safeDest : `${url.origin}${safeDest}`;

  const headers = new Headers({
    Location: finalLocation,
    'Cache-Control': 'no-store',
  });
  headers.append('Set-Cookie', buildHostOnlySessionCookie(opaqueToken, SESSION_TTL_SECONDS));
  headers.append('Set-Cookie', clearVerifierCookie);
  return new Response(null, { status: 302, headers });
}

async function handleSession(request: Request, env: Env): Promise<Response> {
  const session = await withDbClient(env, (client) =>
    getAuthenticatedSession(client, request, env.PRODUCT_ID),
  );
  if (!session) {
    return jsonResponse({ authenticated: false, user: null });
  }
  return jsonResponse({
    authenticated: true,
    user: { id: session.userId, email: session.email, displayName: session.displayName },
  });
}

async function handleLogout(request: Request, env: Env, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) {
    return csrfError;
  }
  const rawToken = readCookieValue(request.headers.get('Cookie'), HOST_ONLY_SESSION_COOKIE_NAME);
  if (rawToken && rawToken.length >= 32) {
    const tokenHash = await hashOpaqueToken(rawToken);
    await withDbClient(env, async (client) => {
      await client.query(
        `UPDATE product_sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL`,
        [tokenHash],
      );
    });
  }
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': buildClearHostOnlySessionCookie() });
}

async function handleListActivities(request: Request, env: Env): Promise<Response> {
  return withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, env.PRODUCT_ID);
    if (!session) {
      return jsonResponse({ error: 'Autenticação necessária.' }, 401);
    }
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [session.userId]);
      const res = await client.query<{
        id: string;
        tool_id: string;
        rule_version: string;
        title: string;
        snapshot: unknown;
        created_at: Date;
        updated_at: Date;
      }>(
        `SELECT id, tool_id, rule_version, title, snapshot, created_at, updated_at
           FROM personal_activities
          WHERE deleted_at IS NULL
          ORDER BY created_at DESC
          LIMIT 50`,
      );
      await client.query('COMMIT');
      return jsonResponse({ activities: res.rows });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleCreateActivity(request: Request, env: Env, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) {
    return csrfError;
  }
  const body = await readJsonBody(request);
  const toolId = typeof body?.toolId === 'string' ? body.toolId.trim() : '';
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const ruleVersion = typeof body?.ruleVersion === 'string' ? body.ruleVersion.trim() : 'r46';
  const snapshot = body?.snapshot;

  if (!toolId || toolId.length > 64 || !title || title.length > 160 || snapshot === undefined) {
    return jsonResponse({ error: 'Dados da atividade inválidos.' }, 400);
  }

  return withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, env.PRODUCT_ID);
    if (!session) {
      return jsonResponse({ error: 'Autenticação necessária.' }, 401);
    }
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [session.userId]);
      const res = await client.query<{ id: string; title: string; tool_id: string }>(
        `INSERT INTO personal_activities (user_id, product_id, tool_id, rule_version, title, snapshot)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)
         RETURNING id, title, tool_id`,
        [session.userId, env.PRODUCT_ID, toolId, ruleVersion, title, JSON.stringify(snapshot)],
      );
      await client.query('COMMIT');
      return jsonResponse({ activity: res.rows[0] }, 201);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleDeleteActivity(
  request: Request,
  env: Env,
  url: URL,
  activityId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) {
    return csrfError;
  }
  if (!UUID_PATTERN.test(activityId)) {
    return jsonResponse({ error: 'Identificador inválido.' }, 400);
  }

  return withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, env.PRODUCT_ID);
    if (!session) {
      return jsonResponse({ error: 'Autenticação necessária.' }, 401);
    }
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [session.userId]);
      const res = await client.query(
        `UPDATE personal_activities SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL`,
        [activityId],
      );
      await client.query('COMMIT');
      if (res.rowCount === 0) {
        return jsonResponse({ error: 'Atividade não encontrada.' }, 404);
      }
      return jsonResponse({ ok: true });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function verifyTurnstileToken(
  secret: string,
  token: string | null,
  remoteIp: string | null,
): Promise<boolean> {
  if (!token) {
    return false;
  }
  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', token);
    if (remoteIp) {
      form.set('remoteip', remoteIp);
    }
    const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!resp.ok) {
      return false;
    }
    const parsed = (await resp.json()) as { success?: unknown };
    return parsed.success === true;
  } catch {
    return false;
  }
}

async function queryRatingSummary(client: Client, productId: ProductId, toolId: string) {
  await client.query('BEGIN');
  try {
    await client.query('SET LOCAL ROLE satortenet_app');
    const res = await client.query<{ count: number; avg: number | null }>(
      `SELECT COUNT(*)::int AS count, AVG(value)::float AS avg
         FROM tool_ratings
        WHERE product_id = $1 AND tool_id = $2 AND status = 'active'`,
      [productId, toolId],
    );
    await client.query('COMMIT');
    const row = res.rows[0];
    return formatPublicRatingSummary(toolId, row?.count ?? 0, row?.avg ?? null);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

async function handleGetRatings(env: Env, url: URL): Promise<Response> {
  const toolId = (url.searchParams.get('tool') ?? '').trim();
  if (!isValidRatingToolId(toolId)) {
    return jsonResponse({ error: 'Ferramenta inválida.' }, 400);
  }
  const summary = await withDbClient(env, (client) =>
    queryRatingSummary(client, env.PRODUCT_ID, toolId),
  );
  return jsonResponse(summary);
}

async function handlePostRating(request: Request, env: Env, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) {
    return csrfError;
  }
  const body = await readJsonBody(request);
  const validated = validateRatingPayload(body);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const remoteIp = request.headers.get('CF-Connecting-IP');
  if (env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SECRET_KEY.trim() !== '') {
    const turnstileOk = await verifyTurnstileToken(
      env.TURNSTILE_SECRET_KEY,
      validated.data.turnstileToken,
      remoteIp,
    );
    if (!turnstileOk) {
      return jsonResponse({ error: 'Verificação antispam falhou. Tente novamente.' }, 403);
    }
  }

  const userAgent = request.headers.get('User-Agent') ?? '';
  const summary = await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, env.PRODUCT_ID);
    const actorRaw = session
      ? `user:${session.userId}:${env.PRODUCT_ID}`
      : `anon:${remoteIp ?? 'local'}|${userAgent.slice(0, 120)}|${env.PRODUCT_ID}`;
    const actorHash = await hashOpaqueToken(actorRaw);
    const actorKey = `${session ? 'u:' : 'a:'}${actorHash}`;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(
        `INSERT INTO tool_ratings (product_id, tool_id, actor_key, value, comment, result_event_id, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         ON CONFLICT (product_id, tool_id, actor_key)
         DO UPDATE SET
           value = EXCLUDED.value,
           comment = EXCLUDED.comment,
           result_event_id = EXCLUDED.result_event_id,
           status = 'active',
           updated_at = now()`,
        [
          env.PRODUCT_ID,
          validated.data.toolId,
          actorKey,
          validated.data.value,
          validated.data.comment,
          validated.data.resultEventId,
        ],
      );
      const res = await client.query<{ count: number; avg: number | null }>(
        `SELECT COUNT(*)::int AS count, AVG(value)::float AS avg
           FROM tool_ratings
          WHERE product_id = $1 AND tool_id = $2 AND status = 'active'`,
        [env.PRODUCT_ID, validated.data.toolId],
      );
      await client.query('COMMIT');
      const row = res.rows[0];
      return formatPublicRatingSummary(validated.data.toolId, row?.count ?? 0, row?.avg ?? null);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  return jsonResponse({ ok: true, summary });
}

async function handleCreateShare(request: Request, env: Env, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) {
    return csrfError;
  }
  const body = await readJsonBody(request);
  const validated = validateSharePayload(body);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const rawToken = generateOpaqueToken(24);
  const tokenHash = await hashOpaqueToken(rawToken);
  const clientIp =
    request.headers.get('CF-Connecting-IP')?.trim() ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';
  const creatorIpHash = await hashOpaqueToken(`${env.PRODUCT_ID}|share-rl|${clientIp}`);
  const expiresAtIso = new Date(Date.now() + SHARE_TTL_SECONDS * 1000).toISOString();

  const rateLimited = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const rlRes = await client.query<{ recent_10m: number; recent_24h: number }>(
        `SELECT
           COUNT(*) FILTER (WHERE created_at > now() - interval '10 minutes')::int AS recent_10m,
           COUNT(*) FILTER (WHERE created_at > now() - interval '24 hours')::int AS recent_24h
         FROM shared_results
         WHERE creator_ip_hash = $1
           AND created_at > now() - interval '24 hours'`,
        [creatorIpHash],
      );
      const counts = rlRes.rows[0];
      if (isShareRateLimited(counts?.recent_10m ?? 0, counts?.recent_24h ?? 0)) {
        await client.query('ROLLBACK');
        return true;
      }
      await client.query(
        `INSERT INTO shared_results (token_hash, product_id, tool_id, title, snapshot, expires_at, creator_ip_hash)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)`,
        [
          tokenHash,
          env.PRODUCT_ID,
          validated.data.toolId,
          validated.data.title,
          JSON.stringify(validated.data),
          expiresAtIso,
          creatorIpHash,
        ],
      );
      await client.query('COMMIT');
      return false;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (rateLimited) {
    return jsonResponse(
      { error: 'Muitos links criados em pouco tempo. Aguarde alguns minutos e tente novamente.' },
      429,
      { 'Retry-After': '600' },
    );
  }

  const shareUrl = `${url.origin}/r/${rawToken}`;
  return jsonResponse(
    {
      token: rawToken,
      url: shareUrl,
      expiresAtIso,
    },
    201,
    { 'X-Robots-Tag': 'noindex, nofollow' },
  );
}

async function loadActiveShare(
  env: Env,
  rawToken: string,
): Promise<{
  readonly snapshot: ShareSnapshotPayload;
  readonly createdAtIso: string;
  readonly expiresAtIso: string;
} | null> {
  if (!SHARE_TOKEN_PATTERN.test(rawToken)) {
    return null;
  }
  const tokenHash = await hashOpaqueToken(rawToken);
  return withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query<{
        snapshot: ShareSnapshotPayload;
        created_at: Date;
        expires_at: Date;
      }>(
        `SELECT snapshot, created_at, expires_at
           FROM shared_results
          WHERE token_hash = $1
            AND product_id = $2
            AND revoked_at IS NULL
            AND expires_at > now()
          LIMIT 1`,
        [tokenHash, env.PRODUCT_ID],
      );
      await client.query('COMMIT');
      const row = res.rows[0];
      if (!row) {
        return null;
      }
      return {
        snapshot: row.snapshot,
        createdAtIso: row.created_at.toISOString(),
        expiresAtIso: row.expires_at.toISOString(),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleGetShareJson(env: Env, rawToken: string): Promise<Response> {
  const found = await loadActiveShare(env, rawToken);
  if (!found) {
    return jsonResponse({ error: 'Link expirado ou removido.' }, 404, {
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    });
  }
  return jsonResponse(found, 200, {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
  });
}

async function handleRevokeShare(
  request: Request,
  env: Env,
  url: URL,
  rawToken: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) {
    return csrfError;
  }
  if (!SHARE_TOKEN_PATTERN.test(rawToken)) {
    return jsonResponse({ error: 'Identificador inválido.' }, 400);
  }
  const tokenHash = await hashOpaqueToken(rawToken);
  const updated = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query(
        `UPDATE shared_results
            SET revoked_at = now()
          WHERE token_hash = $1 AND product_id = $2 AND revoked_at IS NULL`,
        [tokenHash, env.PRODUCT_ID],
      );
      await client.query('COMMIT');
      return (res.rowCount ?? 0) > 0;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (!updated) {
    return jsonResponse({ error: 'Link não encontrado ou já removido.' }, 404);
  }
  return jsonResponse({ ok: true });
}

async function handleRenderSharePage(env: Env, url: URL, rawToken: string): Promise<Response> {
  const securityHeaders = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  };
  const found = await loadActiveShare(env, rawToken);
  if (!found) {
    return new Response(renderSharedNotFoundHtml(url.origin), {
      status: 404,
      headers: securityHeaders,
    });
  }
  const html = renderSharedResultHtml({
    snapshot: found.snapshot,
    origin: url.origin,
    shareUrl: `${url.origin}/r/${rawToken}`,
    csvUrl: `${url.origin}/r/${rawToken}/csv`,
    createdAtIso: found.createdAtIso,
    expiresAtIso: found.expiresAtIso,
  });
  return new Response(html, {
    status: 200,
    headers: securityHeaders,
  });
}

function slugifyShareFilename(value: string): string {
  return (
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'resumo'
  );
}

async function handleDownloadShareCsv(env: Env, url: URL, rawToken: string): Promise<Response> {
  const baseHeaders = {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  };
  const found = await loadActiveShare(env, rawToken);
  if (!found) {
    return new Response(renderSharedNotFoundHtml(url.origin), {
      status: 404,
      headers: {
        ...baseHeaders,
        'Content-Type': 'text/html; charset=utf-8',
      },
    });
  }
  const csv = buildSharedCsv(found.snapshot);
  const filename = `tic-${slugifyShareFilename(found.snapshot.modeLabel)}.csv`;
  return new Response(csv, {
    status: 200,
    headers: {
      ...baseHeaders,
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/media/')) {
      return handleMediaRequest(request, env, ctx, url);
    }

    if (url.pathname.startsWith('/r/') && request.method === 'GET') {
      const rest = url.pathname.slice('/r/'.length).replace(/\/$/, '');
      if (rest.endsWith('/csv')) {
        const token = rest.slice(0, -'/csv'.length);
        return handleDownloadShareCsv(env, url, token);
      }
      return handleRenderSharePage(env, url, rest);
    }

    if (url.pathname === '/api/v1/health' && (request.method === 'GET' || request.method === 'HEAD')) {
      const resp = await handleHealth(env);
      return request.method === 'HEAD'
        ? new Response(null, { status: resp.status, headers: resp.headers })
        : resp;
    }
    if (url.pathname === '/api/v1/shares' && request.method === 'POST') {
      return handleCreateShare(request, env, url);
    }
    if (url.pathname.startsWith('/api/v1/shares/') && request.method === 'GET') {
      const token = url.pathname.slice('/api/v1/shares/'.length);
      return handleGetShareJson(env, token);
    }
    if (url.pathname.startsWith('/api/v1/shares/') && request.method === 'DELETE') {
      const token = url.pathname.slice('/api/v1/shares/'.length);
      return handleRevokeShare(request, env, url, token);
    }
    if (url.pathname === '/entrar' || url.pathname === '/entrar/') {
      const next = url.searchParams.get('next') ?? '/minhas-atividades';
      return Response.redirect(
        `${url.origin}/api/v1/auth/sso/start?intent=login&next=${encodeURIComponent(next)}`,
        302,
      );
    }
    if (url.pathname === '/criar-conta' || url.pathname === '/criar-conta/') {
      const next = url.searchParams.get('next') ?? '/minhas-atividades';
      return Response.redirect(
        `${url.origin}/api/v1/auth/sso/start?intent=register&next=${encodeURIComponent(next)}`,
        302,
      );
    }
    if (url.pathname === '/api/v1/auth/sso/start' && request.method === 'GET') {
      return handleSsoStart(request, env, url);
    }
    if (url.pathname === '/api/v1/auth/sso/callback' && request.method === 'GET') {
      return handleSsoCallback(request, env, url);
    }
    if (url.pathname === '/api/v1/auth/register' && request.method === 'POST') {
      return jsonResponse(
        { error: 'A autenticação foi centralizada em account.satortenet.com.' },
        410,
      );
    }
    if (url.pathname === '/api/v1/auth/login' && request.method === 'POST') {
      return jsonResponse(
        { error: 'A autenticação foi centralizada em account.satortenet.com.' },
        410,
      );
    }
    if (url.pathname === '/api/v1/auth/session' && request.method === 'GET') {
      return handleSession(request, env);
    }
    if (url.pathname === '/api/v1/auth/logout' && request.method === 'POST') {
      return handleLogout(request, env, url);
    }
    if (url.pathname === '/api/v1/activities' && request.method === 'GET') {
      return handleListActivities(request, env);
    }
    if (url.pathname === '/api/v1/activities' && request.method === 'POST') {
      return handleCreateActivity(request, env, url);
    }
    if (url.pathname.startsWith('/api/v1/activities/') && request.method === 'DELETE') {
      const activityId = url.pathname.slice('/api/v1/activities/'.length);
      return handleDeleteActivity(request, env, url, activityId);
    }
    if (url.pathname === '/api/v1/ratings' && request.method === 'GET') {
      return handleGetRatings(env, url);
    }
    if (url.pathname === '/api/v1/ratings' && request.method === 'POST') {
      return handlePostRating(request, env, url);
    }
    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Rota de API não encontrada.' }, 404);
    }

    const blogResponse = await handleTicBlogRequest(request, env, url);
    if (blogResponse) {
      return blogResponse;
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
