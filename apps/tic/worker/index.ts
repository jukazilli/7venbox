import { Client } from 'pg';
import {
  HOST_ONLY_SESSION_COOKIE_NAME,
  buildClearHostOnlySessionCookie,
  buildHostOnlySessionCookie,
  evaluateAuthRateLimit,
  evaluateSessionState,
  extractClientIp,
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  hashRateLimitKey,
  isWeakPassword,
  parseTurnstileHostnames,
  validateCsrfOrigin,
  verifyDummyPassword,
  verifyPassword,
  verifyTurnstileToken as verifyTurnstileChallenge,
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

export interface Env {
  readonly ASSETS: Fetcher;
  readonly MEDIA_BUCKET: R2Bucket;
  readonly HYPERDRIVE: Hyperdrive;
  readonly PRODUCT_ID: ProductId;
  readonly ALLOWED_ORIGINS: string;
  readonly TURNSTILE_SECRET_KEY?: string;
  readonly TURNSTILE_HOSTNAMES?: string;
}

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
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

function getAllowedOrigins(env: Env, requestUrl: URL): readonly string[] {
  const configured = env.ALLOWED_ORIGINS.split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');
  if (!configured.includes(requestUrl.origin)) {
    return [...configured, requestUrl.origin];
  }
  return configured;
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('Cookie');
  if (!header) {
    return null;
  }
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    const prefix = `${name}=`;
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length);
    }
  }
  return null;
}

function assertCsrf(request: Request, env: Env, requestUrl: URL): Response | null {
  const origin = request.headers.get('Origin');
  const secFetchSite = request.headers.get('Sec-Fetch-Site');
  const allowedOrigins = getAllowedOrigins(env, requestUrl);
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
  const rawToken = readCookie(request, HOST_ONLY_SESSION_COOKIE_NAME);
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
      WHERE s.token_hash = $1 AND u.deleted_at IS NULL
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

async function handleRegister(request: Request, env: Env, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) {
    return csrfError;
  }
  const body = await readJsonBody(request);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : '';

  if (!email.includes('@') || email.length < 5 || email.length > 254) {
    return jsonResponse({ error: 'Informe um e-mail válido.' }, 400);
  }
  if (displayName.length < 1 || displayName.length > 120) {
    return jsonResponse({ error: 'Informe um nome entre 1 e 120 caracteres.' }, 400);
  }
  if (password.length < 8 || password.length > 256) {
    return jsonResponse({ error: 'A senha deve ter entre 8 e 256 caracteres.' }, 400);
  }
  if (isWeakPassword(password, email)) {
    return jsonResponse(
      {
        error: 'Escolha uma senha mais forte, evitando sequências comuns ou seu próprio e-mail.',
      },
      400,
    );
  }

  const clientIp = extractClientIp(request);
  if (env.TURNSTILE_SECRET_KEY?.trim()) {
    const verification = await verifyTurnstileChallenge({
      secret: env.TURNSTILE_SECRET_KEY,
      token: body?.turnstileToken,
      clientIp,
      expectedAction: 'register',
      expectedHostnames: parseTurnstileHostnames(env.TURNSTILE_HOSTNAMES, url.hostname),
    });
    if (!verification.ok) {
      return jsonResponse(
        { error: 'Verificação de segurança inválida ou expirada. Tente novamente.' },
        403,
      );
    }
  }

  const ipHash = await hashRateLimitKey(`${env.PRODUCT_ID}:register:ip`, clientIp);
  const passwordHash = await hashPassword(password);
  const opaqueToken = generateOpaqueToken(32);
  const tokenHash = await hashOpaqueToken(opaqueToken);
  const expiresAtIso = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  try {
    const outcome = await withDbClient(env, async (client) => {
      await client.query('BEGIN');
      try {
        await client.query('SET LOCAL ROLE satortenet_app');
        const rlRes = await client.query<{ recent_short: number; recent_long: number }>(
          `SELECT
             COUNT(*) FILTER (WHERE created_at > now() - interval '60 minutes')::int AS recent_short,
             COUNT(*) FILTER (WHERE created_at > now() - interval '24 hours')::int AS recent_long
           FROM auth_rate_limits
           WHERE product_id = $1 AND action = 'register' AND ip_hash = $2
             AND created_at > now() - interval '24 hours'`,
          [env.PRODUCT_ID, ipHash],
        );
        const rl = evaluateAuthRateLimit('register', {
          recentShortIp: rlRes.rows[0]?.recent_short ?? 0,
          recentLongIp: rlRes.rows[0]?.recent_long ?? 0,
        });
        if (rl.blocked) {
          await client.query('ROLLBACK');
          return { kind: 'rate_limited' as const, retryAfterSeconds: rl.retryAfterSeconds };
        }
        await client.query('RESET ROLE');

        const userRes = await client.query<{ id: string; email: string; display_name: string }>(
          `INSERT INTO users (email, email_verified, display_name)
           VALUES ($1, false, $2)
           RETURNING id, email, display_name`,
          [email, displayName],
        );
        const created = userRes.rows[0];
        if (!created) {
          throw new Error('Falha ao criar conta.');
        }
        await client.query(
          `INSERT INTO user_credentials (user_id, password_hash) VALUES ($1, $2)`,
          [created.id, passwordHash],
        );
        await client.query(
          `INSERT INTO product_sessions (user_id, product_id, token_hash, expires_at)
           VALUES ($1, $2, $3, $4)`,
          [created.id, env.PRODUCT_ID, tokenHash, expiresAtIso],
        );
        await client.query('SET LOCAL ROLE satortenet_app');
        await client.query(
          `INSERT INTO auth_rate_limits (product_id, action, ip_hash, email_hash)
           VALUES ($1, 'register', $2, NULL)`,
          [env.PRODUCT_ID, ipHash],
        );
        await client.query('COMMIT');
        return { kind: 'created' as const, user: created };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    });

    if (outcome.kind === 'rate_limited') {
      return jsonResponse(
        { error: 'Muitas contas criadas a partir desta conexão. Tente novamente mais tarde.' },
        429,
        { 'Retry-After': String(outcome.retryAfterSeconds) },
      );
    }

    return jsonResponse(
      {
        user: {
          id: outcome.user.id,
          email: outcome.user.email,
          displayName: outcome.user.display_name,
        },
      },
      201,
      { 'Set-Cookie': buildHostOnlySessionCookie(opaqueToken, SESSION_TTL_SECONDS) },
    );
  } catch (err) {
    const pgCode = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
    if (pgCode === '23505') {
      return jsonResponse({ error: 'Já existe uma conta para este e-mail.' }, 409);
    }
    console.error(JSON.stringify({ event: 'register_error', code: pgCode }));
    return jsonResponse({ error: 'Não foi possível criar a conta.' }, 500);
  }
}

async function handleLogin(request: Request, env: Env, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) {
    return csrfError;
  }
  const body = await readJsonBody(request);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!email.includes('@') || password.length === 0) {
    return jsonResponse({ error: 'Credenciais inválidas.' }, 401);
  }

  const clientIp = extractClientIp(request);
  if (env.TURNSTILE_SECRET_KEY?.trim()) {
    const verification = await verifyTurnstileChallenge({
      secret: env.TURNSTILE_SECRET_KEY,
      token: body?.turnstileToken,
      clientIp,
      expectedAction: 'login',
      expectedHostnames: parseTurnstileHostnames(env.TURNSTILE_HOSTNAMES, url.hostname),
    });
    if (!verification.ok) {
      return jsonResponse(
        { error: 'Verificação de segurança inválida ou expirada. Tente novamente.' },
        403,
      );
    }
  }

  const ipHash = await hashRateLimitKey(`${env.PRODUCT_ID}:login:ip`, clientIp);
  const emailHash = await hashRateLimitKey(`${env.PRODUCT_ID}:login:email`, email);
  const opaqueToken = generateOpaqueToken(32);
  const tokenHash = await hashOpaqueToken(opaqueToken);
  const expiresAtIso = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  const loginOutcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const rlRes = await client.query<{
        recent_short_ip: number;
        recent_short_pair: number;
        recent_long_email: number;
      }>(
        `SELECT
           COUNT(*) FILTER (WHERE ip_hash = $2 AND created_at > now() - interval '15 minutes')::int AS recent_short_ip,
           COUNT(*) FILTER (WHERE ip_hash = $2 AND email_hash = $3 AND created_at > now() - interval '15 minutes')::int AS recent_short_pair,
           COUNT(*) FILTER (WHERE email_hash = $3 AND created_at > now() - interval '60 minutes')::int AS recent_long_email
         FROM auth_rate_limits
         WHERE product_id = $1 AND action = 'login_fail'
           AND created_at > now() - interval '60 minutes'
           AND (ip_hash = $2 OR email_hash = $3)`,
        [env.PRODUCT_ID, ipHash, emailHash],
      );
      const rl = evaluateAuthRateLimit('login', {
        recentShortIp: rlRes.rows[0]?.recent_short_ip ?? 0,
        recentShortPair: rlRes.rows[0]?.recent_short_pair ?? 0,
        recentLongEmail: rlRes.rows[0]?.recent_long_email ?? 0,
      });
      if (rl.blocked) {
        await client.query('ROLLBACK');
        return { kind: 'rate_limited' as const, retryAfterSeconds: rl.retryAfterSeconds };
      }
      await client.query('RESET ROLE');

      const res = await client.query<{
        id: string;
        email: string;
        display_name: string;
        password_hash: string;
      }>(
        `SELECT u.id, u.email, u.display_name, c.password_hash
           FROM users u
           JOIN user_credentials c ON c.user_id = u.id
          WHERE lower(u.email) = $1 AND u.deleted_at IS NULL
          LIMIT 1`,
        [email],
      );
      const row = res.rows[0];
      if (!row) {
        await verifyDummyPassword(password);
        await client.query('SET LOCAL ROLE satortenet_app');
        await client.query(
          `INSERT INTO auth_rate_limits (product_id, action, ip_hash, email_hash)
           VALUES ($1, 'login_fail', $2, $3)`,
          [env.PRODUCT_ID, ipHash, emailHash],
        );
        await client.query('COMMIT');
        return { kind: 'invalid' as const };
      }
      const valid = await verifyPassword(password, row.password_hash);
      if (!valid) {
        await client.query('SET LOCAL ROLE satortenet_app');
        await client.query(
          `INSERT INTO auth_rate_limits (product_id, action, ip_hash, email_hash)
           VALUES ($1, 'login_fail', $2, $3)`,
          [env.PRODUCT_ID, ipHash, emailHash],
        );
        await client.query('COMMIT');
        return { kind: 'invalid' as const };
      }
      await client.query(
        `INSERT INTO product_sessions (user_id, product_id, token_hash, expires_at)
         VALUES ($1, $2, $3, $4)`,
        [row.id, env.PRODUCT_ID, tokenHash, expiresAtIso],
      );
      await client.query('COMMIT');
      return {
        kind: 'ok' as const,
        user: { id: row.id, email: row.email, displayName: row.display_name },
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (loginOutcome.kind === 'rate_limited') {
    return jsonResponse(
      { error: 'Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.' },
      429,
      { 'Retry-After': String(loginOutcome.retryAfterSeconds) },
    );
  }
  if (loginOutcome.kind !== 'ok') {
    return jsonResponse({ error: 'E-mail ou senha incorretos.' }, 401);
  }

  return jsonResponse({ user: loginOutcome.user }, 200, {
    'Set-Cookie': buildHostOnlySessionCookie(opaqueToken, SESSION_TTL_SECONDS),
  });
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
  const rawToken = readCookie(request, HOST_ONLY_SESSION_COOKIE_NAME);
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

    if (url.pathname === '/api/v1/health' && request.method === 'GET') {
      return handleHealth(env);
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
    if (url.pathname === '/api/v1/auth/register' && request.method === 'POST') {
      return handleRegister(request, env, url);
    }
    if (url.pathname === '/api/v1/auth/login' && request.method === 'POST') {
      return handleLogin(request, env, url);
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

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
