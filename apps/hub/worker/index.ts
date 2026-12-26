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
  verifyTurnstileToken,
  type ProductId,
  type ProductSession,
} from '@7venbox/auth-core';

export interface Env {
  readonly ASSETS: Fetcher;
  readonly HYPERDRIVE: Hyperdrive;
  readonly PRODUCT_ID: ProductId;
  readonly ALLOWED_ORIGINS: string;
  readonly TURNSTILE_SECRET_KEY?: string;
  readonly TURNSTILE_HOSTNAMES?: string;
}

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const MIN_PUBLIC_RATING_COUNT = 10;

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

async function handleHealth(env: Env): Promise<Response> {
  try {
    const dbCheck = await withDbClient(env, async (client) => {
      const res = await client.query<{ ok: number }>('SELECT 1 AS ok');
      return res.rows[0]?.ok === 1;
    });
    return jsonResponse({
      ok: dbCheck,
      service: 'satortenet-hub',
      db: dbCheck ? 'connected' : 'error',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'hub_health_error', message: String(err) }));
    return jsonResponse(
      {
        ok: false,
        service: 'satortenet-hub',
        db: 'unavailable',
        timestamp: new Date().toISOString(),
      },
      503,
    );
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
    const verification = await verifyTurnstileToken({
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
    console.error(JSON.stringify({ event: 'hub_register_error', code: pgCode }));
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
    const verification = await verifyTurnstileToken({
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

async function handleRatingsSummary(env: Env): Promise<Response> {
  try {
    const summary = await withDbClient(env, async (client) => {
      await client.query('BEGIN');
      try {
        await client.query('SET LOCAL ROLE satortenet_app');
        const res = await client.query<{
          product_id: string;
          count: number;
          avg: number | null;
        }>(
          `SELECT product_id, COUNT(*)::int AS count, AVG(value)::float AS avg
             FROM tool_ratings
            WHERE status = 'active'
            GROUP BY product_id`,
        );
        await client.query('COMMIT');

        const result: Record<
          string,
          { readonly total: number; readonly media: number | null; readonly minPublicCount: number }
        > = {
          tic: { total: 0, media: null, minPublicCount: MIN_PUBLIC_RATING_COUNT },
        };

        for (const row of res.rows) {
          const total = row.count ?? 0;
          const media =
            total >= MIN_PUBLIC_RATING_COUNT && row.avg !== null
              ? Number(row.avg.toFixed(1))
              : null;
          result[row.product_id] = {
            total,
            media,
            minPublicCount: MIN_PUBLIC_RATING_COUNT,
          };
        }

        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    });

    return jsonResponse(summary);
  } catch (err) {
    console.error(JSON.stringify({ event: 'hub_ratings_summary_error', message: String(err) }));
    return jsonResponse({
      tic: { total: 0, media: null, minPublicCount: MIN_PUBLIC_RATING_COUNT },
    });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.hostname === 'www.satortenet.com') {
      return Response.redirect(`https://satortenet.com${url.pathname}${url.search}`, 301);
    }

    if (url.pathname === '/api/v1/health' && request.method === 'GET') {
      return handleHealth(env);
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
    if (url.pathname === '/api/v1/ratings-summary' && request.method === 'GET') {
      return handleRatingsSummary(env);
    }
    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Rota de API não encontrada.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
