import { Client } from 'pg';
import {
  EDITORIAL_PRODUCT_IDS,
  HOST_ONLY_SESSION_COOKIE_NAME,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_SECONDS,
  buildClearHostOnlySessionCookie,
  buildHostOnlySessionCookie,
  buildOtpEmailContent,
  buildPurchaseWelcomeEmailContent,
  computeEntitlementExpiryIso,
  constantTimeEqual,
  evaluateAuthRateLimit,
  evaluateOtpSendRateLimit,
  evaluateSessionState,
  extractClientIp,
  generateNumericOtpCode,
  generateOpaqueToken,
  hashOpaqueToken,
  hashOtpCode,
  hashPassword,
  hashRateLimitKey,
  isWeakPassword,
  mapKiwifyEventToEntitlementAction,
  parseAllowedOrigins,
  parseKiwifyProductMap,
  parseKiwifyWebhookPayload,
  parseTurnstileHostnames,
  readCookieValue,
  resolveKiwifyOffer,
  sendResendEmail,
  validateCsrfOrigin,
  verifyDummyPassword,
  verifyKiwifySignature,
  verifyPassword,
  verifyPkceChallenge,
  verifyTurnstileToken,
  type OtpPurpose,
  type ProductId,
  type ProductSession,
} from '@7venbox/auth-core';

export interface AccountEnv {
  readonly ASSETS: Fetcher;
  readonly HYPERDRIVE: Hyperdrive;
  readonly DOWNLOADS_BUCKET?: R2Bucket;
  readonly PRODUCT_ID: ProductId;
  readonly ALLOWED_ORIGINS: string;
  readonly RESEND_FROM?: string;
  readonly RESEND_API_KEY?: string;
  readonly CONTACT_INBOX_EMAIL?: string;
  readonly TURNSTILE_SECRET_KEY?: string;
  readonly TURNSTILE_HOSTNAMES?: string;
  readonly KIWIFY_WEBHOOK_SECRET?: string;
  readonly KIWIFY_MYFITPENPAL_PRODUCT_IDS?: string;
  readonly KIWIFY_PRODUCT_MAP?: string;
  readonly MYFITPENPAL_URL?: string;
}

const DEFAULT_MYFITPENPAL_URL = 'https://myfitpenpal.satortenet.com';
const MAX_WEBHOOK_BYTES = 262_144; // 256 KB

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const SSO_CODE_TTL_SECONDS = 60; // 1 minute single-use code
const DEFAULT_RESEND_FROM = 'Satortenet <nao-responda@satortenet.com>';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OTP_CODE_PATTERN = /^\d{6}$/;

const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
};

const SSO_ALLOWED_CLIENTS: Readonly<Record<string, readonly string[]>> = {
  hub: ['https://satortenet.com', 'http://127.0.0.1:4323', 'http://localhost:4323'],
  tic: ['https://tic.satortenet.com', 'http://127.0.0.1:4321', 'http://localhost:4321'],
  myfitpenpal: ['https://myfitpenpal.satortenet.com'],
  festi: [
    'https://festi.satortenet.com',
    'https://festi-staging.smkahrun01.workers.dev',
    'http://127.0.0.1:4328',
    'http://localhost:4328',
  ],
  // LEGACY ONLY — superseded by 'likify'; never use in new code
  linka: ['https://linka.satortenet.com'],
  likify: [
    'https://likify.satortenet.com',
    'https://likify-staging.smkahrun01.workers.dev',
    'http://127.0.0.1:4329',
    'http://localhost:4329',
  ],
  recipme: ['https://recipme.satortenet.com'],
  comchef: ['https://comchef.satortenet.com'],
  rekfy: [
    'https://rekfy.satortenet.com',
    'https://rekfy-staging.smkahrun01.workers.dev',
    'http://127.0.0.1:5173',
    'http://localhost:5173',
  ],
};

const INTEGRATION_CATALOG = [
  {
    sourceProduct: 'tic',
    targetProduct: 'festi',
    scope: 'schedule-hours:read',
    purpose: 'Enviar horas e prazos calculados no Tic para planejamento de eventos no Festi.',
    available: true,
  },
  {
    sourceProduct: 'recipme',
    targetProduct: 'myfitpenpal',
    scope: 'recipe-nutrition:read',
    purpose:
      'Enviar resumo nutricional de receitas do RecipMe para o acompanhamento no MyFitPenPal.',
    available: false,
  },
  {
    sourceProduct: 'recipme',
    targetProduct: 'festi',
    scope: 'recipe-ingredients:read',
    purpose: 'Enviar listas de ingredientes do RecipMe para organizar cardápios no Festi.',
    available: false,
  },
] as const;

function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders: Readonly<Record<string, string>> = {},
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

function assertCsrf(request: Request, env: AccountEnv, requestUrl: URL): Response | null {
  const origin = request.headers.get('Origin');
  const secFetchSite = request.headers.get('Sec-Fetch-Site');
  if (
    !validateCsrfOrigin(
      origin,
      parseAllowedOrigins(env.ALLOWED_ORIGINS, requestUrl.origin),
      secFetchSite,
    )
  ) {
    return jsonResponse({ error: 'Origem da requisição não autorizada.' }, 403);
  }
  return null;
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

async function withDbClient<T>(env: AccountEnv, fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: env.HYPERDRIVE.connectionString });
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
  readonly emailVerified: boolean;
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
    email_verified: boolean;
    display_name: string;
  }>(
    `SELECT s.id, s.user_id, s.product_id, s.token_hash, s.issued_at, s.expires_at, s.revoked_at,
            u.email, u.email_verified, u.display_name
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
  if (evaluateSessionState(session, productId, new Date().toISOString()) !== 'authenticated') {
    return null;
  }
  return {
    sessionId: row.id,
    userId: row.user_id,
    email: row.email,
    emailVerified: row.email_verified,
    displayName: row.display_name,
  };
}

function isAllowedRedirectUri(clientId: string, candidate: string): boolean {
  const allowedOrigins = SSO_ALLOWED_CLIENTS[clientId];
  if (!allowedOrigins) {
    return false;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.username || parsed.password) {
      return false;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    return allowedOrigins.includes(parsed.origin);
  } catch {
    return false;
  }
}

async function checkAndRecordOtpSendRateLimit(
  client: Client,
  ipHash: string,
  emailHash: string,
): Promise<{
  readonly blocked: boolean;
  readonly retryAfterSeconds: number;
  readonly reason: string | null;
}> {
  await client.query('SET LOCAL ROLE satortenet_app');
  const rlRes = await client.query<{
    recent_cooldown_email: number;
    recent_hour_email: number;
    recent_hour_ip: number;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE email_hash = $2 AND created_at > now() - interval '60 seconds')::int AS recent_cooldown_email,
       COUNT(*) FILTER (WHERE email_hash = $2 AND created_at > now() - interval '60 minutes')::int AS recent_hour_email,
       COUNT(*) FILTER (WHERE ip_hash = $1 AND created_at > now() - interval '60 minutes')::int AS recent_hour_ip
     FROM auth_rate_limits
     WHERE product_id = 'account'
       AND action = 'otp_send'
       AND created_at > now() - interval '60 minutes'
       AND (ip_hash = $1 OR email_hash = $2)`,
    [ipHash, emailHash],
  );
  const verdict = evaluateOtpSendRateLimit({
    recentCooldownEmail: rlRes.rows[0]?.recent_cooldown_email ?? 0,
    recentHourEmail: rlRes.rows[0]?.recent_hour_email ?? 0,
    recentHourIp: rlRes.rows[0]?.recent_hour_ip ?? 0,
  });
  if (verdict.blocked) {
    return verdict;
  }
  await client.query(
    `INSERT INTO auth_rate_limits (product_id, action, ip_hash, email_hash)
     VALUES ('account', 'otp_send', $1, $2)`,
    [ipHash, emailHash],
  );
  return verdict;
}

async function createAndSendOtp(
  client: Client,
  env: AccountEnv,
  params: {
    readonly userId: string;
    readonly email: string;
    readonly displayName: string;
    readonly purpose: OtpPurpose;
  },
): Promise<{ readonly ok: boolean; readonly error?: string }> {
  const apiKey = env.RESEND_API_KEY?.trim() ?? '';
  if (!apiKey) {
    return { ok: false, error: 'Envio de e-mail ainda não configurado neste ambiente.' };
  }

  const code = generateNumericOtpCode();
  const codeHash = await hashOtpCode(params.purpose, params.email, code);
  const expiresAtIso = new Date(Date.now() + OTP_TTL_SECONDS * 1000).toISOString();

  await client.query('SET LOCAL ROLE satortenet_app');
  await client.query(
    `UPDATE email_otp_tokens
        SET consumed_at = now()
      WHERE lower(email) = $1 AND purpose = $2 AND consumed_at IS NULL`,
    [params.email, params.purpose],
  );
  await client.query(
    `INSERT INTO email_otp_tokens (user_id, email, purpose, code_hash, attempts, max_attempts, expires_at)
     VALUES ($1, $2, $3, $4, 0, $5, $6)`,
    [params.userId, params.email, params.purpose, codeHash, OTP_MAX_ATTEMPTS, expiresAtIso],
  );

  const emailContent = buildOtpEmailContent({
    purpose: params.purpose,
    code,
    displayName: params.displayName,
  });
  const sendResult = await sendResendEmail({
    apiKey,
    from: env.RESEND_FROM?.trim() || DEFAULT_RESEND_FROM,
    to: params.email,
    ...emailContent,
  });
  if (!sendResult.ok) {
    return { ok: false, error: 'Não foi possível enviar o código por e-mail agora.' };
  }
  return { ok: true };
}

async function verifyStoredOtp(
  client: Client,
  params: {
    readonly email: string;
    readonly purpose: OtpPurpose;
    readonly code: string;
  },
): Promise<
  { readonly ok: true; readonly userId: string } | { readonly ok: false; readonly error: string }
> {
  if (!OTP_CODE_PATTERN.test(params.code)) {
    return { ok: false, error: 'Informe o código numérico de 6 dígitos.' };
  }
  await client.query('SET LOCAL ROLE satortenet_app');
  const res = await client.query<{
    id: string;
    user_id: string;
    code_hash: string;
    attempts: number;
    max_attempts: number;
    expires_at: Date;
  }>(
    `SELECT id, user_id, code_hash, attempts, max_attempts, expires_at
       FROM email_otp_tokens
      WHERE lower(email) = $1
        AND purpose = $2
        AND consumed_at IS NULL
      ORDER BY created_at DESC
      LIMIT 1`,
    [params.email, params.purpose],
  );
  const row = res.rows[0];
  if (!row) {
    return { ok: false, error: 'Código inválido ou expirado. Solicite um novo código.' };
  }
  if (row.expires_at.getTime() <= Date.now()) {
    await client.query(`UPDATE email_otp_tokens SET consumed_at = now() WHERE id = $1`, [row.id]);
    return { ok: false, error: 'Este código expirou. Solicite um novo código.' };
  }
  if (row.attempts >= row.max_attempts) {
    await client.query(`UPDATE email_otp_tokens SET consumed_at = now() WHERE id = $1`, [row.id]);
    return {
      ok: false,
      error: 'Limite de tentativas excedido para este código. Solicite um novo.',
    };
  }

  const candidateHash = await hashOtpCode(params.purpose, params.email, params.code);
  if (!constantTimeEqual(candidateHash, row.code_hash)) {
    const nextAttempts = row.attempts + 1;
    await client.query(
      `UPDATE email_otp_tokens
          SET attempts = $2,
              consumed_at = CASE WHEN $2 >= max_attempts THEN now() ELSE NULL END
        WHERE id = $1`,
      [row.id, nextAttempts],
    );
    return { ok: false, error: 'Código incorreto. Confira os 6 dígitos e tente novamente.' };
  }

  await client.query(`UPDATE email_otp_tokens SET consumed_at = now() WHERE id = $1`, [row.id]);
  return { ok: true, userId: row.user_id };
}

async function handleHealth(env: AccountEnv): Promise<Response> {
  const kiwifyWebhookConfigured = Boolean(env.KIWIFY_WEBHOOK_SECRET?.trim());
  const downloadsBucketBound = Boolean(env.DOWNLOADS_BUCKET);
  try {
    const ok = await withDbClient(env, async (client) => {
      const res = await client.query<{ ok: number }>('SELECT 1 AS ok');
      return res.rows[0]?.ok === 1;
    });
    return jsonResponse({
      ok,
      service: 'satortenet-account',
      db: ok ? 'connected' : 'error',
      resendConfigured: Boolean(env.RESEND_API_KEY?.trim()),
      kiwifyWebhookConfigured,
      downloadsBucketBound,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return jsonResponse(
      {
        ok: false,
        service: 'satortenet-account',
        db: 'unavailable',
        resendConfigured: Boolean(env.RESEND_API_KEY?.trim()),
        kiwifyWebhookConfigured,
        downloadsBucketBound,
      },
      503,
    );
  }
}

async function handleRegister(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;

  if (!env.RESEND_API_KEY?.trim()) {
    return jsonResponse(
      { error: 'O envio de códigos por e-mail ainda está sendo ativado. Tente em instantes.' },
      503,
    );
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
      { error: 'Escolha uma senha mais forte, evitando sequências comuns ou seu próprio e-mail.' },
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

  const ipHash = await hashRateLimitKey('account:register:ip', clientIp);
  const emailHash = await hashRateLimitKey('account:register:email', email);
  const passwordHash = await hashPassword(password);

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
           WHERE product_id = 'account' AND action = 'register' AND ip_hash = $1
             AND created_at > now() - interval '24 hours'`,
          [ipHash],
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

        const userRes = await client.query<{ id: string }>(
          `INSERT INTO users (email, email_verified, display_name)
           VALUES ($1, false, $2)
           RETURNING id`,
          [email, displayName],
        );
        const userId = userRes.rows[0]?.id;
        if (!userId) {
          throw new Error('Falha ao criar usuário.');
        }
        await client.query(
          `INSERT INTO user_credentials (user_id, password_hash) VALUES ($1, $2)`,
          [userId, passwordHash],
        );
        await client.query('SET LOCAL ROLE satortenet_app');
        await client.query(
          `INSERT INTO auth_rate_limits (product_id, action, ip_hash, email_hash)
           VALUES ('account', 'register', $1, $2), ('account', 'otp_send', $1, $2)`,
          [ipHash, emailHash],
        );

        const sendResult = await createAndSendOtp(client, env, {
          userId,
          email,
          displayName,
          purpose: 'verify_email',
        });
        if (!sendResult.ok) {
          await client.query('ROLLBACK');
          return { kind: 'email_error' as const, error: sendResult.error ?? 'Erro ao enviar OTP.' };
        }
        await client.query('COMMIT');
        return { kind: 'otp_sent' as const, email };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    });

    if (outcome.kind === 'rate_limited') {
      return jsonResponse(
        { error: 'Muitas contas criadas a partir desta conexão. Tente mais tarde.' },
        429,
        { 'Retry-After': String(outcome.retryAfterSeconds) },
      );
    }
    if (outcome.kind === 'email_error') {
      return jsonResponse({ error: outcome.error }, 502);
    }
    return jsonResponse({ ok: true, requiresVerification: true, email: outcome.email }, 201);
  } catch (err) {
    const pgCode = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
    if (pgCode === '23505') {
      return jsonResponse({ error: 'Já existe uma conta para este e-mail.' }, 409);
    }
    return jsonResponse({ error: 'Não foi possível criar a conta.' }, 500);
  }
}

async function handleVerifyEmail(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;

  const body = await readJsonBody(request);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  if (!email.includes('@')) {
    return jsonResponse({ error: 'Informe um e-mail válido.' }, 400);
  }

  const opaqueToken = generateOpaqueToken(32);
  const tokenHash = await hashOpaqueToken(opaqueToken);
  const expiresAtIso = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  const outcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      const check = await verifyStoredOtp(client, { email, purpose: 'verify_email', code });
      if (!check.ok) {
        await client.query('COMMIT');
        return check;
      }
      await client.query('RESET ROLE');
      const userRes = await client.query<{
        id: string;
        email: string;
        display_name: string;
        email_verified: boolean;
      }>(
        `UPDATE users SET email_verified = true, last_login_at = now(), updated_at = now()
          WHERE id = $1 AND deleted_at IS NULL AND status = 'active'
          RETURNING id, email, display_name, email_verified`,
        [check.userId],
      );
      const user = userRes.rows[0];
      if (!user) {
        await client.query('ROLLBACK');
        return { ok: false as const, error: 'Conta indisponível ou bloqueada.' };
      }
      await client.query(
        `INSERT INTO product_sessions (user_id, product_id, token_hash, expires_at)
         VALUES ($1, 'account', $2, $3)`,
        [user.id, tokenHash, expiresAtIso],
      );
      await client.query('COMMIT');
      return {
        ok: true as const,
        user: {
          id: user.id,
          email: user.email,
          emailVerified: user.email_verified,
          displayName: user.display_name,
        },
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (!outcome.ok) {
    return jsonResponse({ error: outcome.error }, 400);
  }

  return jsonResponse({ ok: true, user: outcome.user }, 200, {
    'Set-Cookie': buildHostOnlySessionCookie(opaqueToken, SESSION_TTL_SECONDS),
  });
}

async function handleResendOtp(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!env.RESEND_API_KEY?.trim()) {
    return jsonResponse({ error: 'O envio de códigos por e-mail ainda está sendo ativado.' }, 503);
  }

  const body = await readJsonBody(request);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const rawPurpose = typeof body?.purpose === 'string' ? body.purpose : 'verify_email';
  const purpose: OtpPurpose = rawPurpose === 'reset_password' ? 'reset_password' : 'verify_email';
  if (!email.includes('@')) {
    return jsonResponse({ error: 'Informe um e-mail válido.' }, 400);
  }

  const clientIp = extractClientIp(request);
  if (env.TURNSTILE_SECRET_KEY?.trim()) {
    const verification = await verifyTurnstileToken({
      secret: env.TURNSTILE_SECRET_KEY,
      token: body?.turnstileToken,
      clientIp,
      expectedAction: purpose === 'reset_password' ? 'login' : 'register',
      expectedHostnames: parseTurnstileHostnames(env.TURNSTILE_HOSTNAMES, url.hostname),
    });
    if (!verification.ok) {
      return jsonResponse({ error: 'Verificação de segurança inválida ou expirada.' }, 403);
    }
  }

  const ipHash = await hashRateLimitKey('account:otp:ip', clientIp);
  const emailHash = await hashRateLimitKey('account:otp:email', email);

  const outcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      const rl = await checkAndRecordOtpSendRateLimit(client, ipHash, emailHash);
      if (rl.blocked) {
        await client.query('ROLLBACK');
        return { kind: 'rate_limited' as const, retryAfterSeconds: rl.retryAfterSeconds };
      }
      await client.query('RESET ROLE');
      const userRes = await client.query<{
        id: string;
        display_name: string;
        email_verified: boolean;
      }>(
        `SELECT id, display_name, email_verified
           FROM users
          WHERE lower(email) = $1 AND deleted_at IS NULL AND status = 'active'
          LIMIT 1`,
        [email],
      );
      const user = userRes.rows[0];
      if (!user || (purpose === 'verify_email' && user.email_verified)) {
        await client.query('COMMIT');
        return { kind: 'ok' as const };
      }
      const sendRes = await createAndSendOtp(client, env, {
        userId: user.id,
        email,
        displayName: user.display_name,
        purpose,
      });
      await client.query('COMMIT');
      return sendRes.ok
        ? { kind: 'ok' as const }
        : { kind: 'email_error' as const, error: sendRes.error ?? 'Erro ao enviar código.' };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (outcome.kind === 'rate_limited') {
    return jsonResponse({ error: 'Aguarde antes de solicitar um novo código.' }, 429, {
      'Retry-After': String(outcome.retryAfterSeconds),
    });
  }
  if (outcome.kind === 'email_error') {
    return jsonResponse({ error: outcome.error }, 502);
  }
  return jsonResponse({
    ok: true,
    message: 'Se o e-mail estiver elegível, enviamos um novo código de 6 dígitos.',
  });
}

async function handleLogin(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;

  const body = await readJsonBody(request);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email.includes('@') || !password) {
    return jsonResponse({ error: 'E-mail ou senha incorretos.' }, 401);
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
      return jsonResponse({ error: 'Verificação de segurança inválida ou expirada.' }, 403);
    }
  }

  const ipHash = await hashRateLimitKey('account:login:ip', clientIp);
  const emailHash = await hashRateLimitKey('account:login:email', email);
  const opaqueToken = generateOpaqueToken(32);
  const tokenHash = await hashOpaqueToken(opaqueToken);
  const expiresAtIso = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  const outcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const rlRes = await client.query<{
        recent_short_ip: number;
        recent_short_pair: number;
        recent_long_email: number;
      }>(
        `SELECT
           COUNT(*) FILTER (WHERE ip_hash = $1 AND created_at > now() - interval '15 minutes')::int AS recent_short_ip,
           COUNT(*) FILTER (WHERE ip_hash = $1 AND email_hash = $2 AND created_at > now() - interval '15 minutes')::int AS recent_short_pair,
           COUNT(*) FILTER (WHERE email_hash = $2 AND created_at > now() - interval '60 minutes')::int AS recent_long_email
         FROM auth_rate_limits
         WHERE product_id = 'account' AND action = 'login_fail'
           AND created_at > now() - interval '60 minutes'
           AND (ip_hash = $1 OR email_hash = $2)`,
        [ipHash, emailHash],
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
        email_verified: boolean;
        display_name: string;
        status: string;
        password_hash: string;
      }>(
        `SELECT u.id, u.email, u.email_verified, u.display_name, u.status, c.password_hash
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
           VALUES ('account', 'login_fail', $1, $2)`,
          [ipHash, emailHash],
        );
        await client.query('COMMIT');
        return { kind: 'invalid' as const };
      }
      const valid = await verifyPassword(password, row.password_hash);
      if (!valid) {
        await client.query('SET LOCAL ROLE satortenet_app');
        await client.query(
          `INSERT INTO auth_rate_limits (product_id, action, ip_hash, email_hash)
           VALUES ('account', 'login_fail', $1, $2)`,
          [ipHash, emailHash],
        );
        await client.query('COMMIT');
        return { kind: 'invalid' as const };
      }
      if (row.status === 'blocked') {
        await client.query('COMMIT');
        return { kind: 'blocked' as const };
      }
      if (!row.email_verified) {
        await client.query('COMMIT');
        return { kind: 'unverified' as const, email: row.email };
      }
      await client.query(`UPDATE users SET last_login_at = now() WHERE id = $1`, [row.id]);
      await client.query(
        `INSERT INTO product_sessions (user_id, product_id, token_hash, expires_at)
         VALUES ($1, 'account', $2, $3)`,
        [row.id, tokenHash, expiresAtIso],
      );
      await client.query('COMMIT');
      return {
        kind: 'ok' as const,
        user: {
          id: row.id,
          email: row.email,
          emailVerified: row.email_verified,
          displayName: row.display_name,
        },
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (outcome.kind === 'rate_limited') {
    return jsonResponse(
      { error: 'Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.' },
      429,
      { 'Retry-After': String(outcome.retryAfterSeconds) },
    );
  }
  if (outcome.kind === 'blocked') {
    return jsonResponse(
      {
        error: 'Sua conta está bloqueada. Entre em contato com o suporte se precisar de ajuda.',
        code: 'ACCOUNT_BLOCKED',
      },
      403,
    );
  }
  if (outcome.kind === 'unverified') {
    return jsonResponse(
      {
        error: 'Confirme seu e-mail com o código de 6 dígitos antes de entrar.',
        code: 'EMAIL_NOT_VERIFIED',
        email: outcome.email,
      },
      403,
    );
  }
  if (outcome.kind !== 'ok') {
    return jsonResponse({ error: 'E-mail ou senha incorretos.' }, 401);
  }

  return jsonResponse({ user: outcome.user }, 200, {
    'Set-Cookie': buildHostOnlySessionCookie(opaqueToken, SESSION_TTL_SECONDS),
  });
}

async function handleForgotPassword(
  request: Request,
  env: AccountEnv,
  url: URL,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!env.RESEND_API_KEY?.trim()) {
    return jsonResponse(
      { error: 'O envio de códigos de recuperação ainda está sendo ativado.' },
      503,
    );
  }

  const body = await readJsonBody(request);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email.includes('@')) {
    return jsonResponse({ error: 'Informe um e-mail válido.' }, 400);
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
      return jsonResponse({ error: 'Verificação de segurança inválida ou expirada.' }, 403);
    }
  }

  const ipHash = await hashRateLimitKey('account:otp:ip', clientIp);
  const emailHash = await hashRateLimitKey('account:otp:email', email);

  const outcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      const rl = await checkAndRecordOtpSendRateLimit(client, ipHash, emailHash);
      if (rl.blocked) {
        await client.query('ROLLBACK');
        return { kind: 'rate_limited' as const, retryAfterSeconds: rl.retryAfterSeconds };
      }
      await client.query('RESET ROLE');
      const userRes = await client.query<{ id: string; display_name: string }>(
        `SELECT id, display_name FROM users WHERE lower(email) = $1 AND deleted_at IS NULL AND status = 'active' LIMIT 1`,
        [email],
      );
      const user = userRes.rows[0];
      if (user) {
        await createAndSendOtp(client, env, {
          userId: user.id,
          email,
          displayName: user.display_name,
          purpose: 'reset_password',
        });
      }
      await client.query('COMMIT');
      return { kind: 'ok' as const };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (outcome.kind === 'rate_limited') {
    return jsonResponse({ error: 'Aguarde antes de pedir um novo código de recuperação.' }, 429, {
      'Retry-After': String(outcome.retryAfterSeconds),
    });
  }
  return jsonResponse({
    ok: true,
    message:
      'Se este e-mail estiver cadastrado, enviamos um código de 6 dígitos para redefinir sua senha.',
  });
}

async function handleResetPassword(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;

  const body = await readJsonBody(request);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

  if (!email.includes('@')) {
    return jsonResponse({ error: 'Informe um e-mail válido.' }, 400);
  }
  if (newPassword.length < 8 || newPassword.length > 256) {
    return jsonResponse({ error: 'A nova senha deve ter entre 8 e 256 caracteres.' }, 400);
  }
  if (isWeakPassword(newPassword, email)) {
    return jsonResponse(
      { error: 'Escolha uma senha mais forte, evitando sequências comuns ou seu próprio e-mail.' },
      400,
    );
  }

  const newHash = await hashPassword(newPassword);
  const outcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      const check = await verifyStoredOtp(client, { email, purpose: 'reset_password', code });
      if (!check.ok) {
        await client.query('COMMIT');
        return check;
      }
      await client.query('RESET ROLE');
      const statusCheck = await client.query<{ id: string }>(
        `SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL AND status = 'active' LIMIT 1`,
        [check.userId],
      );
      if (!statusCheck.rows[0]) {
        await client.query('ROLLBACK');
        return { ok: false as const, error: 'Conta indisponível ou bloqueada.' };
      }
      await client.query(
        `UPDATE user_credentials SET password_hash = $2, updated_at = now() WHERE user_id = $1`,
        [check.userId, newHash],
      );
      await client.query(
        `UPDATE users SET email_verified = true, updated_at = now() WHERE id = $1`,
        [check.userId],
      );
      // Security: revoke all active sessions across every satortenet product after password reset
      await client.query(
        `UPDATE product_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
        [check.userId],
      );
      await client.query('COMMIT');
      return { ok: true as const };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (!outcome.ok) {
    return jsonResponse({ error: outcome.error }, 400);
  }
  return jsonResponse({ ok: true }, 200, {
    'Set-Cookie': buildClearHostOnlySessionCookie(),
  });
}

async function handleSession(request: Request, env: AccountEnv): Promise<Response> {
  const session = await withDbClient(env, (client) =>
    getAuthenticatedSession(client, request, 'account'),
  );
  if (!session) {
    return jsonResponse({ authenticated: false, user: null });
  }
  return jsonResponse({
    authenticated: true,
    user: {
      id: session.userId,
      email: session.email,
      emailVerified: session.emailVerified,
      displayName: session.displayName,
    },
  });
}

async function handleLogout(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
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

async function handleLogoutAll(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, 'account');
    if (!session) return;
    await client.query(
      `UPDATE product_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
      [session.userId],
    );
  });
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': buildClearHostOnlySessionCookie() });
}

async function handleUpdateProfile(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  const body = await readJsonBody(request);
  const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : '';
  if (displayName.length < 1 || displayName.length > 120) {
    return jsonResponse({ error: 'Informe um nome entre 1 e 120 caracteres.' }, 400);
  }

  const updated = await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, 'account');
    if (!session) return null;
    const res = await client.query<{
      id: string;
      email: string;
      email_verified: boolean;
      display_name: string;
    }>(
      `UPDATE users SET display_name = $2, updated_at = now()
        WHERE id = $1 AND deleted_at IS NULL
        RETURNING id, email, email_verified, display_name`,
      [session.userId, displayName],
    );
    const row = res.rows[0];
    return row
      ? {
          id: row.id,
          email: row.email,
          emailVerified: row.email_verified,
          displayName: row.display_name,
        }
      : null;
  });

  if (!updated) {
    return jsonResponse({ error: 'Sessão inválida.' }, 401);
  }
  return jsonResponse({ user: updated });
}

async function handleListIntegrations(request: Request, env: AccountEnv): Promise<Response> {
  const result = await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, 'account');
    if (!session) return null;
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [session.userId]);
      const res = await client.query<{
        id: string;
        source_product: string;
        target_product: string;
        scopes: string[];
        purpose: string;
        granted_at: Date;
      }>(
        `SELECT id, source_product, target_product, scopes, purpose, granted_at
           FROM integration_grants
          WHERE revoked_at IS NULL
          ORDER BY granted_at DESC`,
      );
      await client.query('COMMIT');
      return res.rows;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
  if (!result) {
    return jsonResponse({ error: 'Sessão inválida.' }, 401);
  }
  return jsonResponse({ catalog: INTEGRATION_CATALOG, grants: result });
}

async function handleGrantIntegration(
  request: Request,
  env: AccountEnv,
  url: URL,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  const body = await readJsonBody(request);
  const sourceProduct = typeof body?.sourceProduct === 'string' ? body.sourceProduct : '';
  const targetProduct = typeof body?.targetProduct === 'string' ? body.targetProduct : '';

  const match = INTEGRATION_CATALOG.find(
    (item) => item.sourceProduct === sourceProduct && item.targetProduct === targetProduct,
  );
  if (!match) {
    return jsonResponse({ error: 'Integração não disponível.' }, 400);
  }

  const created = await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, 'account');
    if (!session) return null;
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [session.userId]);
      const existingRes = await client.query<{ id: string }>(
        `SELECT id FROM integration_grants
          WHERE actor_user_id = $1
            AND source_product = $2
            AND target_product = $3
            AND revoked_at IS NULL
          LIMIT 1`,
        [session.userId, match.sourceProduct, match.targetProduct],
      );
      if (existingRes.rows[0]?.id) {
        await client.query('COMMIT');
        return { id: existingRes.rows[0].id, created: false };
      }
      const res = await client.query<{ id: string }>(
        `INSERT INTO integration_grants (
           actor_user_id, source_product, target_product, scopes, purpose, policy_version
         ) VALUES ($1, $2, $3, $4, $5, '2026-12-26')
         RETURNING id`,
        [session.userId, match.sourceProduct, match.targetProduct, [match.scope], match.purpose],
      );
      await client.query('COMMIT');
      return { id: res.rows[0]?.id ?? '', created: true };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (!created || !created.id) {
    return jsonResponse({ error: 'Sessão inválida.' }, 401);
  }
  return jsonResponse({ ok: true, id: created.id }, created.created ? 201 : 200);
}

async function handleRevokeIntegration(
  request: Request,
  env: AccountEnv,
  url: URL,
  grantId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(grantId)) {
    return jsonResponse({ error: 'Identificador inválido.' }, 400);
  }

  const revoked = await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, 'account');
    if (!session) return 'unauth' as const;
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [session.userId]);
      const res = await client.query(
        `UPDATE integration_grants SET revoked_at = now()
          WHERE id = $1 AND revoked_at IS NULL`,
        [grantId],
      );
      await client.query('COMMIT');
      return (res.rowCount ?? 0) > 0 ? ('ok' as const) : ('not_found' as const);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (revoked === 'unauth') return jsonResponse({ error: 'Sessão inválida.' }, 401);
  if (revoked === 'not_found') return jsonResponse({ error: 'Permissão não encontrada.' }, 404);
  return jsonResponse({ ok: true });
}

async function handleSsoAuthorize(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  const body = await readJsonBody(request);
  const clientId = typeof body?.clientId === 'string' ? body.clientId.trim() : '';
  const redirectUri = typeof body?.redirectUri === 'string' ? body.redirectUri.trim() : '';
  const codeChallenge = typeof body?.codeChallenge === 'string' ? body.codeChallenge.trim() : '';
  const state = typeof body?.state === 'string' ? body.state.trim() : '';

  if (!isAllowedRedirectUri(clientId, redirectUri)) {
    return jsonResponse({ error: 'Cliente ou endereço de retorno não autorizado.' }, 400);
  }
  if (
    codeChallenge.length < 43 ||
    codeChallenge.length > 128 ||
    state.length < 8 ||
    state.length > 200
  ) {
    return jsonResponse({ error: 'Parâmetros PKCE/state inválidos.' }, 400);
  }

  const rawCode = generateOpaqueToken(32);
  const codeHash = await hashOpaqueToken(rawCode);
  const expiresAtIso = new Date(Date.now() + SSO_CODE_TTL_SECONDS * 1000).toISOString();

  const authOutcome = await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, 'account');
    if (!session) return 'unauth' as const;
    if (!session.emailVerified) return 'unverified' as const;
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(
        `INSERT INTO sso_authorization_codes (
           code_hash, user_id, client_id, redirect_uri, code_challenge, code_challenge_method, state, expires_at
         ) VALUES ($1, $2, $3, $4, $5, 'S256', $6, $7)`,
        [codeHash, session.userId, clientId, redirectUri, codeChallenge, state, expiresAtIso],
      );
      await client.query('COMMIT');
      return 'ok' as const;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (authOutcome === 'unauth') return jsonResponse({ error: 'Faça login primeiro.' }, 401);
  if (authOutcome === 'unverified') {
    return jsonResponse({ error: 'Confirme seu e-mail antes de acessar aplicativos.' }, 403);
  }

  const redirect = new URL(redirectUri);
  redirect.searchParams.set('code', rawCode);
  redirect.searchParams.set('state', state);
  return jsonResponse({ redirectUrl: redirect.toString() });
}

async function handleSsoToken(request: Request, env: AccountEnv): Promise<Response> {
  const body = await readJsonBody(request);
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  const codeVerifier = typeof body?.codeVerifier === 'string' ? body.codeVerifier.trim() : '';
  const clientId = typeof body?.clientId === 'string' ? body.clientId.trim() : '';
  const redirectUri = typeof body?.redirectUri === 'string' ? body.redirectUri.trim() : '';

  if (code.length < 32 || !clientId || !redirectUri) {
    return jsonResponse({ error: 'Parâmetros de troca inválidos.' }, 400);
  }

  const codeHash = await hashOpaqueToken(code);
  const outcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query<{
        id: string;
        user_id: string;
        client_id: string;
        redirect_uri: string;
        code_challenge: string;
        expires_at: Date;
        consumed_at: Date | null;
      }>(
        `SELECT id, user_id, client_id, redirect_uri, code_challenge, expires_at, consumed_at
           FROM sso_authorization_codes
          WHERE code_hash = $1
          FOR UPDATE`,
        [codeHash],
      );
      const row = res.rows[0];
      if (
        !row ||
        row.consumed_at !== null ||
        row.expires_at.getTime() <= Date.now() ||
        row.client_id !== clientId ||
        row.redirect_uri !== redirectUri
      ) {
        await client.query('ROLLBACK');
        return { ok: false as const };
      }

      const pkceValid = await verifyPkceChallenge(codeVerifier, row.code_challenge);
      if (!pkceValid) {
        await client.query('ROLLBACK');
        return { ok: false as const };
      }

      await client.query(`UPDATE sso_authorization_codes SET consumed_at = now() WHERE id = $1`, [
        row.id,
      ]);
      await client.query('RESET ROLE');
      const userRes = await client.query<{
        id: string;
        email: string;
        display_name: string;
        email_verified: boolean;
      }>(
        `SELECT id, email, display_name, email_verified
           FROM users
          WHERE id = $1 AND deleted_at IS NULL AND status = 'active' AND email_verified = true
          LIMIT 1`,
        [row.user_id],
      );
      const user = userRes.rows[0];
      if (!user) {
        await client.query('ROLLBACK');
        return { ok: false as const };
      }
      await client.query('COMMIT');
      return {
        ok: true as const,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          emailVerified: user.email_verified,
        },
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (!outcome.ok) {
    return jsonResponse({ error: 'Código de autorização inválido ou expirado.' }, 401);
  }
  return jsonResponse({ user: outcome.user });
}

function isEntitlementActiveRow(
  row:
    | {
        readonly status: string;
        readonly expires_at: Date | null;
      }
    | undefined,
): boolean {
  if (!row || row.status !== 'active') {
    return false;
  }
  if (row.expires_at && row.expires_at.getTime() <= Date.now()) {
    return false;
  }
  return true;
}

function isInternalServiceBindingRequest(request: Request, url: URL): boolean {
  return url.hostname === 'account.internal' && !request.headers.get('CF-Connecting-IP');
}

async function handleListEntitlements(request: Request, env: AccountEnv): Promise<Response> {
  const result = await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, 'account');
    if (!session) return null;
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [session.userId]);
      const res = await client.query(
        `SELECT id, product_id, provider, external_order_id, external_subscription_id,
                status, granted_at, expires_at, revoked_at, revoked_reason
           FROM user_app_entitlements
          ORDER BY updated_at DESC`,
      );
      await client.query('COMMIT');
      return res.rows;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
  if (!result) {
    return jsonResponse({ error: 'Sessão inválida.' }, 401);
  }
  return jsonResponse({ entitlements: result });
}

async function handleKiwifyWebhook(request: Request, env: AccountEnv, url: URL): Promise<Response> {
  const secret = env.KIWIFY_WEBHOOK_SECRET?.trim() ?? '';
  if (!secret) {
    return jsonResponse({ error: 'Webhook Kiwify ainda não configurado neste ambiente.' }, 503);
  }

  const rawBuffer = await request.arrayBuffer();
  if (rawBuffer.byteLength === 0 || rawBuffer.byteLength > MAX_WEBHOOK_BYTES) {
    return jsonResponse({ error: 'Corpo da requisição inválido ou muito grande.' }, 400);
  }
  const rawBytes = new Uint8Array(rawBuffer);
  const signature = url.searchParams.get('signature');
  const signatureValid = await verifyKiwifySignature(rawBytes, signature, secret);
  if (!signatureValid) {
    return jsonResponse({ error: 'Assinatura HMAC-SHA1 inválida.' }, 401);
  }

  const rawText = new TextDecoder().decode(rawBytes);
  const parsed = await parseKiwifyWebhookPayload(rawText);
  if (!parsed || !parsed.eventType) {
    return jsonResponse({ error: 'Payload Kiwify inválido.' }, 400);
  }

  const decision = mapKiwifyEventToEntitlementAction(parsed.eventType);
  if (decision.action !== 'ignore' && !parsed.customerEmail.includes('@')) {
    return jsonResponse({ error: 'E-mail do comprador ausente no payload.' }, 400);
  }

  const productMap = parseKiwifyProductMap(env.KIWIFY_PRODUCT_MAP);
  const resolvedOffer = resolveKiwifyOffer(
    parsed.kiwifyProductId,
    productMap,
    env.KIWIFY_MYFITPENPAL_PRODUCT_IDS,
  );
  const productAllowed = resolvedOffer !== null;

  let welcomeEmailTask: {
    readonly email: string;
    readonly displayName: string;
    readonly isNewAccount: boolean;
    readonly productName: string;
    readonly isDigitalPdf: boolean;
  } | null = null;

  const outcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      const eventInsert = await client.query<{ id: string }>(
        `INSERT INTO webhook_events (
           provider, external_event_key, order_id, subscription_id, event_type,
           customer_email, signature_valid, outcome, payload_summary
         ) VALUES ('kiwify', $1, $2, $3, $4, $5, true, 'processed', $6::jsonb)
         ON CONFLICT (provider, external_event_key) DO NOTHING
         RETURNING id`,
        [
          parsed.externalEventKey,
          parsed.orderId || null,
          parsed.subscriptionId,
          parsed.eventType,
          parsed.customerEmail || null,
          JSON.stringify(parsed.summary),
        ],
      );
      const webhookEventId = eventInsert.rows[0]?.id;
      if (!webhookEventId) {
        await client.query('COMMIT');
        return { kind: 'duplicate' as const };
      }

      if (decision.action === 'ignore' || !productAllowed || !resolvedOffer) {
        await client.query(`UPDATE webhook_events SET outcome = 'ignored' WHERE id = $1`, [
          webhookEventId,
        ]);
        await client.query('COMMIT');
        return { kind: 'ignored' as const };
      }

      if (decision.action === 'grant') {
        const existingUser = await client.query<{
          id: string;
          display_name: string;
          deleted_at: Date | null;
        }>(
          `SELECT id, display_name, deleted_at
             FROM users
            WHERE lower(email) = $1 AND deleted_at IS NULL
            LIMIT 1`,
          [parsed.customerEmail],
        );

        let userId: string;
        let displayName: string;
        let isNewAccount = false;

        if (existingUser.rows[0]) {
          userId = existingUser.rows[0].id;
          displayName = existingUser.rows[0].display_name;
        } else {
          const randomPasswordHash = await hashPassword(generateOpaqueToken(32));
          const created = await client.query<{ id: string }>(
            `INSERT INTO users (email, email_verified, display_name)
             VALUES ($1, false, $2)
             RETURNING id`,
            [parsed.customerEmail, parsed.customerName],
          );
          const createdId = created.rows[0]?.id;
          if (!createdId) throw new Error('Falha ao provisionar usuário Kiwify.');
          await client.query(
            `INSERT INTO user_credentials (user_id, password_hash) VALUES ($1, $2)`,
            [createdId, randomPasswordHash],
          );
          userId = createdId;
          displayName = parsed.customerName;
          isNewAccount = true;
        }

        await client.query('SET LOCAL ROLE satortenet_app');
        await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userId]);

        if (resolvedOffer.kind === 'digital_pdf') {
          const dpRes = await client.query<{ id: string; title: string }>(
            `SELECT id, title FROM digital_products WHERE slug = $1 LIMIT 1`,
            [resolvedOffer.digitalSlug],
          );
          const digitalProduct = dpRes.rows[0];
          if (!digitalProduct) {
            await client.query(`UPDATE webhook_events SET outcome = 'ignored' WHERE id = $1`, [
              webhookEventId,
            ]);
            await client.query('COMMIT');
            return { kind: 'ignored' as const };
          }
          await client.query(
            `INSERT INTO user_digital_entitlements (
               user_id, digital_product_id, provider, external_order_id,
               status, granted_at, revoked_at, revoked_reason, metadata
             ) VALUES ($1, $2, 'kiwify', $3, 'active', now(), NULL, NULL, $4::jsonb)
             ON CONFLICT (user_id, digital_product_id) DO UPDATE SET
               provider = 'kiwify',
               external_order_id = COALESCE(EXCLUDED.external_order_id, user_digital_entitlements.external_order_id),
               status = 'active',
               revoked_at = NULL,
               revoked_reason = NULL,
               metadata = EXCLUDED.metadata,
               updated_at = now()`,
            [userId, digitalProduct.id, parsed.orderId || null, JSON.stringify(parsed.summary)],
          );
          await client.query('COMMIT');
          welcomeEmailTask = {
            email: parsed.customerEmail,
            displayName,
            isNewAccount,
            productName: digitalProduct.title,
            isDigitalPdf: true,
          };
          return { kind: 'granted' as const };
        }

        const existingEnt = await client.query<{ expires_at: Date | null }>(
          `SELECT expires_at FROM user_app_entitlements WHERE user_id = $1 AND product_id = $2 LIMIT 1`,
          [userId, resolvedOffer.productId],
        );
        const expiresAtIso = computeEntitlementExpiryIso({
          nowIso: new Date().toISOString(),
          webhookExpiresAtIso: parsed.accessExpiresAtIso,
          existingExpiresAtIso: existingEnt.rows[0]?.expires_at
            ? existingEnt.rows[0].expires_at.toISOString()
            : null,
          durationDays: resolvedOffer.durationDays,
        });

        await client.query(
          `INSERT INTO user_app_entitlements (
             user_id, product_id, provider, external_order_id, external_subscription_id,
             status, granted_at, expires_at, revoked_at, revoked_reason, metadata
           ) VALUES ($1, $2, 'kiwify', $3, $4, 'active', now(), $5::timestamptz, NULL, NULL, $6::jsonb)
           ON CONFLICT (user_id, product_id) DO UPDATE SET
             provider = 'kiwify',
             external_order_id = COALESCE(EXCLUDED.external_order_id, user_app_entitlements.external_order_id),
             external_subscription_id = COALESCE(EXCLUDED.external_subscription_id, user_app_entitlements.external_subscription_id),
             status = 'active',
             expires_at = EXCLUDED.expires_at,
             revoked_at = NULL,
             revoked_reason = NULL,
             metadata = EXCLUDED.metadata,
             updated_at = now()`,
          [
            userId,
            resolvedOffer.productId,
            parsed.orderId || null,
            parsed.subscriptionId,
            expiresAtIso,
            JSON.stringify(parsed.summary),
          ],
        );

        await client.query('COMMIT');
        welcomeEmailTask = {
          email: parsed.customerEmail,
          displayName,
          isNewAccount,
          productName:
            resolvedOffer.productId === 'myfitpenpal' ? 'MyFitPenPal' : resolvedOffer.productId,
          isDigitalPdf: false,
        };
        return { kind: 'granted' as const };
      }

      // Revoke / past_due flow
      const targetUser = await client.query<{ id: string }>(
        `SELECT id FROM users WHERE lower(email) = $1 AND deleted_at IS NULL LIMIT 1`,
        [parsed.customerEmail],
      );
      const targetId = targetUser.rows[0]?.id;
      if (targetId && decision.nextStatus) {
        await client.query('SET LOCAL ROLE satortenet_app');
        await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [targetId]);

        if (resolvedOffer.kind === 'digital_pdf') {
          await client.query(
            `UPDATE user_digital_entitlements ude
                SET status = 'revoked', revoked_at = now(), revoked_reason = $3, updated_at = now()
               FROM digital_products dp
              WHERE dp.id = ude.digital_product_id
                AND ude.user_id = $1
                AND dp.slug = $2`,
            [targetId, resolvedOffer.digitalSlug, parsed.eventType],
          );
        } else {
          await client.query(
            `INSERT INTO user_app_entitlements (
               user_id, product_id, provider, external_order_id, external_subscription_id,
               status, revoked_at, revoked_reason, metadata
             ) VALUES ($1, $2, 'kiwify', $3, $4, $5, now(), $6, $7::jsonb)
             ON CONFLICT (user_id, product_id) DO UPDATE SET
               status = EXCLUDED.status,
               revoked_at = now(),
               revoked_reason = EXCLUDED.revoked_reason,
               external_order_id = COALESCE(EXCLUDED.external_order_id, user_app_entitlements.external_order_id),
               external_subscription_id = COALESCE(EXCLUDED.external_subscription_id, user_app_entitlements.external_subscription_id),
               metadata = EXCLUDED.metadata,
               updated_at = now()`,
            [
              targetId,
              resolvedOffer.productId,
              parsed.orderId || null,
              parsed.subscriptionId,
              decision.nextStatus,
              parsed.eventType,
              JSON.stringify(parsed.summary),
            ],
          );
          await client.query(
            `UPDATE product_sessions
                SET revoked_at = now()
              WHERE user_id = $1 AND product_id = $2 AND revoked_at IS NULL`,
            [targetId, resolvedOffer.productId],
          );
        }
      }

      await client.query('COMMIT');
      return { kind: 'revoked' as const };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (welcomeEmailTask && env.RESEND_API_KEY?.trim()) {
    const task: {
      readonly email: string;
      readonly displayName: string;
      readonly isNewAccount: boolean;
      readonly productName: string;
      readonly isDigitalPdf: boolean;
    } = welcomeEmailTask;
    const content = buildPurchaseWelcomeEmailContent({
      displayName: task.displayName,
      productName: task.productName,
      email: task.email,
      isNewAccount: task.isNewAccount,
      accountUrl: 'https://account.satortenet.com',
      appUrl: task.isDigitalPdf
        ? 'https://account.satortenet.com/'
        : env.MYFITPENPAL_URL?.trim() || DEFAULT_MYFITPENPAL_URL,
    });
    await sendResendEmail({
      apiKey: env.RESEND_API_KEY,
      from: env.RESEND_FROM?.trim() || DEFAULT_RESEND_FROM,
      to: task.email,
      ...content,
    }).catch(() => {});
  }

  return jsonResponse({
    ok: true,
    duplicate: outcome.kind === 'duplicate',
    ignored: outcome.kind === 'ignored',
    action: outcome.kind,
  });
}

async function handleListDownloads(request: Request, env: AccountEnv): Promise<Response> {
  const result = await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, 'account');
    if (!session) return null;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [session.userId]);
      const res = await client.query<{
        slug: string;
        title: string;
        description: string;
        product_id: string;
        granted_at: Date;
      }>(
        `SELECT dp.slug, dp.title, dp.description, dp.product_id, ude.granted_at
           FROM user_digital_entitlements ude
           JOIN digital_products dp ON dp.id = ude.digital_product_id
          WHERE ude.status = 'active'
            AND dp.status = 'published'
          ORDER BY ude.granted_at DESC`,
      );
      await client.query('COMMIT');
      return res.rows.map((row) => ({
        slug: row.slug,
        title: row.title,
        description: row.description,
        product_id: row.product_id,
        granted_at: row.granted_at.toISOString(),
        downloadUrl: `/api/v1/account/downloads/${encodeURIComponent(row.slug)}`,
      }));
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
  if (!result) {
    return jsonResponse({ error: 'Autenticação necessária.' }, 401);
  }
  return jsonResponse({ downloads: result });
}

async function handleDownloadFile(
  request: Request,
  env: AccountEnv,
  slug: string,
): Promise<Response> {
  if (!env.DOWNLOADS_BUCKET) {
    return jsonResponse({ error: 'Armazenamento de downloads indisponível.' }, 503);
  }
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
    return jsonResponse({ error: 'Identificador inválido.' }, 400);
  }

  const record = await withDbClient(env, async (client) => {
    const session = await getAuthenticatedSession(client, request, 'account');
    if (!session) return { status: 401 as const };

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [session.userId]);
      const res = await client.query<{ r2_key: string; slug: string }>(
        `SELECT dp.r2_key, dp.slug
           FROM user_digital_entitlements ude
           JOIN digital_products dp ON dp.id = ude.digital_product_id
          WHERE dp.slug = $1
            AND dp.status = 'published'
            AND ude.status = 'active'
          LIMIT 1`,
        [cleanSlug],
      );
      await client.query('COMMIT');
      if (!res.rows[0]) {
        return { status: 403 as const };
      }
      return { status: 200 as const, r2Key: res.rows[0].r2_key, slug: res.rows[0].slug };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (record.status === 401) {
    return jsonResponse({ error: 'Autenticação necessária.' }, 401);
  }
  if (record.status === 403) {
    return jsonResponse({ error: 'Você não possui acesso a este material.' }, 403);
  }

  const obj = await env.DOWNLOADS_BUCKET.get(record.r2Key);
  if (!obj) {
    return jsonResponse({ error: 'Arquivo não encontrado no servidor.' }, 404);
  }
  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${record.slug}.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function handleInternalSessionExchange(request: Request, env: AccountEnv): Promise<Response> {
  const body = await readJsonBody(request);
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  const codeVerifier = typeof body?.codeVerifier === 'string' ? body.codeVerifier.trim() : '';
  const clientId = typeof body?.clientId === 'string' ? body.clientId.trim() : '';
  const redirectUri = typeof body?.redirectUri === 'string' ? body.redirectUri.trim() : '';

  if (code.length < 32 || !clientId || !redirectUri) {
    return jsonResponse({ error: 'Parâmetros de troca inválidos.' }, 400);
  }

  const codeHash = await hashOpaqueToken(code);
  const sessionToken = generateOpaqueToken(32);
  const sessionTokenHash = await hashOpaqueToken(sessionToken);
  const expiresAtIso = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  const outcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query<{
        id: string;
        user_id: string;
        client_id: string;
        redirect_uri: string;
        code_challenge: string;
        expires_at: Date;
        consumed_at: Date | null;
      }>(
        `SELECT id, user_id, client_id, redirect_uri, code_challenge, expires_at, consumed_at
           FROM sso_authorization_codes
          WHERE code_hash = $1
          FOR UPDATE`,
        [codeHash],
      );
      const row = res.rows[0];
      if (
        !row ||
        row.consumed_at !== null ||
        row.expires_at.getTime() <= Date.now() ||
        row.client_id !== clientId ||
        row.redirect_uri !== redirectUri
      ) {
        await client.query('ROLLBACK');
        return { ok: false as const };
      }

      const pkceValid = await verifyPkceChallenge(codeVerifier, row.code_challenge);
      if (!pkceValid) {
        await client.query('ROLLBACK');
        return { ok: false as const };
      }

      await client.query(`UPDATE sso_authorization_codes SET consumed_at = now() WHERE id = $1`, [
        row.id,
      ]);
      await client.query('RESET ROLE');

      const userRes = await client.query<{
        id: string;
        email: string;
        display_name: string;
        email_verified: boolean;
      }>(
        `SELECT id, email, display_name, email_verified
           FROM users
          WHERE id = $1 AND deleted_at IS NULL AND status = 'active' AND email_verified = true
          LIMIT 1`,
        [row.user_id],
      );
      const user = userRes.rows[0];
      if (!user) {
        await client.query('ROLLBACK');
        return { ok: false as const };
      }

      await client.query(
        `INSERT INTO product_sessions (user_id, product_id, token_hash, expires_at)
         VALUES ($1, $2, $3, $4)`,
        [user.id, clientId, sessionTokenHash, expiresAtIso],
      );

      const entRes = await client.query<{
        status: string;
        provider: string;
        expires_at: Date | null;
        granted_at: Date;
      }>(
        `SELECT status, provider, expires_at, granted_at
           FROM user_app_entitlements
          WHERE user_id = $1 AND product_id = $2
          LIMIT 1`,
        [user.id, clientId],
      );
      const ent = entRes.rows[0];
      const hasActiveEntitlement = isEntitlementActiveRow(ent);

      await client.query('COMMIT');
      return {
        ok: true as const,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          emailVerified: user.email_verified,
        },
        hasActiveEntitlement,
        entitlement: ent
          ? {
              status: ent.status,
              provider: ent.provider,
              expiresAt: ent.expires_at ? ent.expires_at.toISOString() : null,
              grantedAt: ent.granted_at.toISOString(),
            }
          : null,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  if (!outcome.ok) {
    return jsonResponse({ error: 'Código de autorização inválido ou expirado.' }, 401);
  }
  return jsonResponse({
    sessionToken,
    expiresIn: SESSION_TTL_SECONDS,
    user: outcome.user,
    hasActiveEntitlement: outcome.hasActiveEntitlement,
    entitlement: outcome.entitlement,
  });
}

async function handleInternalSessionVerify(request: Request, env: AccountEnv): Promise<Response> {
  const body = await readJsonBody(request);
  const productId = typeof body?.productId === 'string' ? body.productId.trim() : '';
  const token = typeof body?.token === 'string' ? body.token.trim() : '';
  if (!productId || token.length < 32) {
    return jsonResponse({
      authenticated: false,
      user: null,
      hasActiveEntitlement: false,
      entitlement: null,
    });
  }

  const tokenHash = await hashOpaqueToken(token);
  const result = await withDbClient(env, async (client) => {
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
      email_verified: boolean;
    }>(
      `SELECT s.id, s.user_id, s.product_id, s.token_hash, s.issued_at, s.expires_at, s.revoked_at,
              u.email, u.display_name, u.email_verified
         FROM product_sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = $1
          AND u.deleted_at IS NULL
          AND u.status = 'active'
          AND u.email_verified = true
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
    if (
      evaluateSessionState(session, productId as ProductId, new Date().toISOString()) !==
      'authenticated'
    ) {
      return null;
    }
    const entRes = await client.query<{
      status: string;
      provider: string;
      expires_at: Date | null;
      granted_at: Date;
    }>(
      `SELECT status, provider, expires_at, granted_at
         FROM user_app_entitlements
        WHERE user_id = $1 AND product_id = $2
        LIMIT 1`,
      [row.user_id, productId],
    );
    const ent = entRes.rows[0];
    return {
      user: {
        id: row.user_id,
        email: row.email,
        displayName: row.display_name,
        emailVerified: row.email_verified,
      },
      hasActiveEntitlement: isEntitlementActiveRow(ent),
      entitlement: ent
        ? {
            status: ent.status,
            provider: ent.provider,
            expiresAt: ent.expires_at ? ent.expires_at.toISOString() : null,
            grantedAt: ent.granted_at.toISOString(),
          }
        : null,
    };
  });

  if (!result) {
    return jsonResponse({
      authenticated: false,
      user: null,
      hasActiveEntitlement: false,
      entitlement: null,
    });
  }
  return jsonResponse({
    authenticated: true,
    user: result.user,
    hasActiveEntitlement: result.hasActiveEntitlement,
    entitlement: result.entitlement,
  });
}

async function handleInternalSessionRevoke(request: Request, env: AccountEnv): Promise<Response> {
  const body = await readJsonBody(request);
  const productId = typeof body?.productId === 'string' ? body.productId.trim() : '';
  const token = typeof body?.token === 'string' ? body.token.trim() : '';
  if (!productId || token.length < 32) {
    return jsonResponse({ ok: true });
  }
  const tokenHash = await hashOpaqueToken(token);
  await withDbClient(env, async (client) => {
    await client.query(
      `UPDATE product_sessions
          SET revoked_at = now()
        WHERE token_hash = $1 AND product_id = $2 AND revoked_at IS NULL`,
      [tokenHash, productId],
    );
  });
  return jsonResponse({ ok: true });
}

function escapeHtmlContact(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const CONTACT_ALLOWED_TOPICS = new Set([
  'Dúvida geral',
  'Suporte Tic',
  'Suporte Rekfy',
  'Suporte Likify',
  'Suporte MyFitPenPal',
  'Privacidade / LGPD',
  'Parcerias',
]);

async function handleInternalContactSend(request: Request, env: AccountEnv): Promise<Response> {
  const inbox = env.CONTACT_INBOX_EMAIL?.trim() || '';
  const apiKey = env.RESEND_API_KEY?.trim() || '';
  if (!inbox || !apiKey) {
    return jsonResponse(
      { ok: false, error: 'Canal de contato temporariamente indisponível.' },
      503,
    );
  }
  const body = await readJsonBody(request);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const topic = typeof body?.topic === 'string' ? body.topic.trim() : '';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const sourcePath =
    typeof body?.sourcePath === 'string' ? body.sourcePath.trim().slice(0, 120) : '/contato/';

  if (name.length < 2 || name.length > 100) {
    return jsonResponse({ ok: false, error: 'Informe um nome válido.' }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 180) {
    return jsonResponse({ ok: false, error: 'Informe um e-mail válido.' }, 400);
  }
  if (!CONTACT_ALLOWED_TOPICS.has(topic)) {
    return jsonResponse({ ok: false, error: 'Selecione um assunto válido.' }, 400);
  }
  if (message.length < 15 || message.length > 2500) {
    return jsonResponse(
      { ok: false, error: 'Escreva uma mensagem entre 15 e 2.500 caracteres.' },
      400,
    );
  }

  const subject = `[satortenet.com · ${topic}] Mensagem de ${name.replace(/[\r\n]+/g, ' ')}`;
  const text = [
    'Nova mensagem recebida pelo formulário de satortenet.com',
    '',
    `Nome: ${name}`,
    `E-mail: ${email}`,
    `Assunto: ${topic}`,
    `Origem: ${sourcePath}`,
    '',
    'Mensagem:',
    message,
  ].join('\n');

  const html = `<div style="font-family:system-ui,sans-serif;color:#111827;max-width:600px">
    <h2 style="margin:0 0 12px">Nova mensagem · satortenet.com</h2>
    <p style="margin:0 0 6px"><strong>Nome:</strong> ${escapeHtmlContact(name)}</p>
    <p style="margin:0 0 6px"><strong>E-mail:</strong> ${escapeHtmlContact(email)}</p>
    <p style="margin:0 0 6px"><strong>Assunto:</strong> ${escapeHtmlContact(topic)}</p>
    <p style="margin:0 0 16px"><strong>Origem:</strong> ${escapeHtmlContact(sourcePath)}</p>
    <div style="padding:14px 16px;background:#f4f4f5;border-radius:8px;white-space:pre-wrap;line-height:1.6">${escapeHtmlContact(message)}</div>
  </div>`;

  const result = await sendResendEmail({
    apiKey,
    from: env.RESEND_FROM?.trim() || DEFAULT_RESEND_FROM,
    to: inbox,
    replyTo: email,
    subject,
    html,
    text,
  });

  if (!result.ok) {
    console.error(
      JSON.stringify({ event: 'contact_send_failed', error: result.error, status: result.status }),
    );
    return jsonResponse({ ok: false, error: 'Não foi possível enviar sua mensagem agora.' }, 503);
  }

  return jsonResponse({ ok: true });
}

const INTERNAL_RATING_PRODUCTS = new Set<string>(EDITORIAL_PRODUCT_IDS);
const INTERNAL_RATING_TOOL_PATTERN = /^[a-z0-9_-]{1,64}$/;
const MIN_PUBLIC_RATING_COUNT = 10;

function formatInternalRatingSummary(toolId: string, rawCount: number, rawAverage: number | null) {
  const count = Number.isFinite(rawCount) && rawCount > 0 ? Math.trunc(rawCount) : 0;
  const average =
    count >= MIN_PUBLIC_RATING_COUNT && rawAverage !== null && Number.isFinite(rawAverage)
      ? Math.round(rawAverage * 10) / 10
      : null;
  return {
    toolId,
    count,
    average,
    minPublicCount: MIN_PUBLIC_RATING_COUNT,
  };
}

async function handleInternalRatingSummary(url: URL, env: AccountEnv): Promise<Response> {
  const productId = (url.searchParams.get('productId') ?? '').trim();
  const toolId = (url.searchParams.get('toolId') ?? '').trim();
  if (!INTERNAL_RATING_PRODUCTS.has(productId) || !INTERNAL_RATING_TOOL_PATTERN.test(toolId)) {
    return jsonResponse({ error: 'Parâmetros de avaliação inválidos.' }, 400);
  }
  const summary = await withDbClient(env, async (client) => {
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
      return formatInternalRatingSummary(toolId, row?.count ?? 0, row?.avg ?? null);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
  return jsonResponse(summary);
}

async function handleInternalRatingSubmit(request: Request, env: AccountEnv): Promise<Response> {
  const body = await readJsonBody(request);
  const productId = typeof body?.productId === 'string' ? body.productId.trim() : '';
  const toolId = typeof body?.toolId === 'string' ? body.toolId.trim() : '';
  const actorKey = typeof body?.actorKey === 'string' ? body.actorKey.trim() : '';
  const value = body?.value;
  const resultEventId = typeof body?.resultEventId === 'string' ? body.resultEventId.trim() : '';
  let comment: string | null = null;

  if (!INTERNAL_RATING_PRODUCTS.has(productId) || !INTERNAL_RATING_TOOL_PATTERN.test(toolId)) {
    return jsonResponse({ error: 'Ferramenta inválida para avaliação.' }, 400);
  }
  if (actorKey.length < 8 || actorKey.length > 128) {
    return jsonResponse({ error: 'Chave de ator inválida.' }, 400);
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5) {
    return jsonResponse({ error: 'Escolha uma nota inteira de 1 a 5.' }, 400);
  }
  if (resultEventId.length < 8 || resultEventId.length > 128) {
    return jsonResponse({ error: 'Identificador do resultado inválido.' }, 400);
  }
  if (body?.comment !== undefined && body?.comment !== null) {
    if (typeof body.comment !== 'string') {
      return jsonResponse({ error: 'Comentário inválido.' }, 400);
    }
    const trimmed = body.comment.trim();
    if (trimmed.length > 500) {
      return jsonResponse({ error: 'O comentário deve ter no máximo 500 caracteres.' }, 400);
    }
    comment = trimmed === '' ? null : trimmed;
  }

  const summary = await withDbClient(env, async (client) => {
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
        [productId, toolId, actorKey, value, comment, resultEventId],
      );
      const res = await client.query<{ count: number; avg: number | null }>(
        `SELECT COUNT(*)::int AS count, AVG(value)::float AS avg
           FROM tool_ratings
          WHERE product_id = $1 AND tool_id = $2 AND status = 'active'`,
        [productId, toolId],
      );
      await client.query('COMMIT');
      const row = res.rows[0];
      return formatInternalRatingSummary(toolId, row?.count ?? 0, row?.avg ?? null);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });

  return jsonResponse({ ok: true, summary });
}

export default {
  async fetch(request: Request, env: AccountEnv): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const { method } = request;

    if (pathname === '/api/v1/health' && method === 'GET') return handleHealth(env);
    if (pathname === '/api/v1/auth/register' && method === 'POST')
      return handleRegister(request, env, url);
    if (pathname === '/api/v1/auth/verify-email' && method === 'POST')
      return handleVerifyEmail(request, env, url);
    if (pathname === '/api/v1/auth/resend-otp' && method === 'POST')
      return handleResendOtp(request, env, url);
    if (pathname === '/api/v1/auth/login' && method === 'POST')
      return handleLogin(request, env, url);
    if (pathname === '/api/v1/auth/forgot-password' && method === 'POST')
      return handleForgotPassword(request, env, url);
    if (pathname === '/api/v1/auth/reset-password' && method === 'POST')
      return handleResetPassword(request, env, url);
    if (pathname === '/api/v1/auth/session' && method === 'GET') return handleSession(request, env);
    if (pathname === '/api/v1/auth/logout' && method === 'POST')
      return handleLogout(request, env, url);
    if (pathname === '/api/v1/auth/logout-all' && method === 'POST')
      return handleLogoutAll(request, env, url);
    if (pathname === '/api/v1/account/profile' && method === 'PATCH')
      return handleUpdateProfile(request, env, url);
    if (pathname === '/api/v1/account/integrations' && method === 'GET')
      return handleListIntegrations(request, env);
    if (pathname === '/api/v1/account/integrations' && method === 'POST')
      return handleGrantIntegration(request, env, url);
    if (pathname.startsWith('/api/v1/account/integrations/') && method === 'DELETE') {
      return handleRevokeIntegration(
        request,
        env,
        url,
        pathname.slice('/api/v1/account/integrations/'.length),
      );
    }
    if (pathname.startsWith('/api/v1/internal/')) {
      if (!isInternalServiceBindingRequest(request, url)) {
        return jsonResponse({ error: 'Rota não encontrada.' }, 404);
      }
      if (pathname === '/api/v1/internal/sessions/exchange' && method === 'POST') {
        return handleInternalSessionExchange(request, env);
      }
      if (pathname === '/api/v1/internal/sessions/verify' && method === 'POST') {
        return handleInternalSessionVerify(request, env);
      }
      if (pathname === '/api/v1/internal/sessions/revoke' && method === 'POST') {
        return handleInternalSessionRevoke(request, env);
      }
      if (pathname === '/api/v1/internal/contact/send' && method === 'POST') {
        return handleInternalContactSend(request, env);
      }
      if (pathname === '/api/v1/internal/ratings/summary' && method === 'GET') {
        return handleInternalRatingSummary(url, env);
      }
      if (pathname === '/api/v1/internal/ratings/submit' && method === 'POST') {
        return handleInternalRatingSubmit(request, env);
      }
      return jsonResponse({ error: 'Rota interna não encontrada.' }, 404);
    }
    if (pathname === '/api/v1/webhooks/kiwify' && method === 'POST') {
      return handleKiwifyWebhook(request, env, url);
    }
    if (pathname === '/api/v1/account/entitlements' && method === 'GET') {
      return handleListEntitlements(request, env);
    }
    if (pathname === '/api/v1/account/downloads' && method === 'GET') {
      return handleListDownloads(request, env);
    }
    const downloadMatch = /^\/api\/v1\/account\/downloads\/([a-z0-9-]+)$/.exec(pathname);
    if (downloadMatch && method === 'GET') {
      return handleDownloadFile(request, env, downloadMatch[1] ?? '');
    }
    if (pathname === '/api/v1/sso/authorize' && method === 'POST')
      return handleSsoAuthorize(request, env, url);
    if (pathname === '/api/v1/sso/token' && method === 'POST') return handleSsoToken(request, env);
    if (pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Rota não encontrada.' }, 404);
    }

    const asset = await env.ASSETS.fetch(request);
    const headers = new Headers(asset.headers);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      if (k !== 'Cache-Control' || !pathname.startsWith('/_astro/')) {
        headers.set(k, v);
      }
    }
    return new Response(asset.body, { status: asset.status, headers });
  },
} satisfies ExportedHandler<AccountEnv>;
