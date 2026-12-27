import { Client } from 'pg';
import {
  EDITORIAL_PRODUCT_IDS,
  ENTITLEMENT_PRODUCT_IDS,
  HOST_ONLY_SESSION_COOKIE_NAME,
  buildClearHostOnlySessionCookie,
  buildHostOnlySessionCookie,
  evaluateAuthRateLimit,
  extractClientIp,
  generateOpaqueToken,
  hashOpaqueToken,
  hashRateLimitKey,
  parseAllowedOrigins,
  parseTurnstileHostnames,
  readCookieValue,
  validateCsrfOrigin,
  verifyDummyPassword,
  verifyPassword,
  verifyTurnstileToken,
} from '@7venbox/auth-core';
import {
  DEFAULT_EDITORIAL_TIMEZONE,
  EditorialError,
  MCP_ALLOWED_SCOPES,
  assertCanScheduleRevision,
  computeContentSha256,
  estimateReadingTimeMinutes,
  evaluateArticleSeo,
  localDateTimeToUtcIso,
  normalizeSlug,
  parseMarkdownWithFrontmatter,
  sanitizeAdPolicy,
  sanitizeFaqItems,
  sanitizeKeywords,
  validateReviewChecklist,
  type AdminRole,
  type EditorialProductId,
  type EditorialSource,
  type ReviewChecklist,
} from '@7venbox/editorial-core';
import {
  authenticateAdmin,
  hasRequiredAdminRole,
  type AuthenticatedAdmin,
  type PainelEnv,
} from './auth.ts';
import {
  cleanupAuthRateLimits,
  cleanupExpiredShares,
  publishApprovedRevisionInTx,
  runScheduledPublisher,
} from './publisher.ts';

const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours per SATORTENET.md
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_PRODUCTS = new Set<string>(EDITORIAL_PRODUCT_IDS);
const VALID_MEDIA_FORMATS = new Set<string>(['avif', 'webp']);
const VALID_MEDIA_VARIANTS = new Set<string>(['cover-1600', 'card-800']);
const MAX_COVER_MEDIA_BYTES = 600_000;
const MAX_CARD_MEDIA_BYTES = 250_000;

function hasValidMediaMagicBytes(bytes: Uint8Array, format: 'avif' | 'webp'): boolean {
  if (bytes.byteLength < 16) return false;
  if (format === 'webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  const isFtyp = bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
  if (!isFtyp) return false;
  const brand = String.fromCharCode(...bytes.slice(8, 16));
  return brand.includes('avif') || brand.includes('avis') || brand.includes('mif1');
}

const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
};

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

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

function assertCsrf(request: Request, env: PainelEnv, url: URL): Response | null {
  const origin = request.headers.get('Origin');
  const secFetchSite = request.headers.get('Sec-Fetch-Site');
  if (
    !validateCsrfOrigin(origin, parseAllowedOrigins(env.ALLOWED_ORIGINS, url.origin), secFetchSite)
  ) {
    return jsonResponse({ error: 'Origem da requisição não autorizada.' }, 403);
  }
  return null;
}

async function readJsonBody(
  request: Request,
  maxBytes = 64_000,
): Promise<Record<string, unknown> | null> {
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  const contentLength = Number(request.headers.get('Content-Length') ?? '0');
  if (contentLength > maxBytes) {
    return null;
  }
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > maxBytes) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

async function withDbClient<T>(env: PainelEnv, fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: env.HYPERDRIVE.connectionString });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function writeAudit(
  client: Client,
  params: {
    readonly productId: string;
    readonly actorId: string;
    readonly action: string;
    readonly targetType: string;
    readonly targetId?: string | null;
    readonly outcome: 'allowed' | 'denied' | 'failed';
    readonly metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO editorial_audit_logs (
       product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
     ) VALUES ($1, 'human_admin', $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      params.productId,
      params.actorId,
      params.action,
      params.targetType,
      params.targetId ?? null,
      params.outcome,
      JSON.stringify(params.metadata ?? {}),
    ],
  );
}

async function requireAdmin(
  client: Client,
  request: Request,
  env: PainelEnv,
  minimumRole: AdminRole,
): Promise<{ admin: AuthenticatedAdmin; error: null } | { admin: null; error: Response }> {
  const admin = await authenticateAdmin(client, request, env);
  if (!admin) {
    return {
      admin: null,
      error: jsonResponse({ error: 'Autenticação administrativa necessária.' }, 401),
    };
  }
  if (!hasRequiredAdminRole(admin.role, minimumRole)) {
    return {
      admin: null,
      error: jsonResponse({ error: 'Permissão insuficiente para esta ação.' }, 403),
    };
  }
  return { admin, error: null };
}

function parseSources(raw: unknown): readonly EditorialSource[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const result: EditorialSource[] = [];
  for (const item of raw) {
    if (typeof item === 'object' && item !== null) {
      const rec = item as Record<string, unknown>;
      const label = typeof rec.label === 'string' ? rec.label.trim() : '';
      const url = typeof rec.url === 'string' ? rec.url.trim() : '';
      const checkedAt = typeof rec.checkedAt === 'string' ? rec.checkedAt.trim() : '';
      if (label && url) {
        result.push({ label, url, checkedAt });
      }
    }
  }
  return result;
}

function parseChecklist(raw: unknown): ReviewChecklist {
  const rec = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    sourcesVerified: rec.sourcesVerified === true,
    coverAltVerified: rec.coverAltVerified === true,
    toolCtaVerified: rec.toolCtaVerified === true,
    seoMetadataVerified: rec.seoMetadataVerified === true,
    humanClaimsVerified: rec.humanClaimsVerified === true,
  };
}

function base64ToUint8Array(b64: string): Uint8Array {
  const cleaned = b64.includes(',') ? (b64.split(',')[1] ?? '') : b64;
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function handleHealth(env: PainelEnv): Promise<Response> {
  try {
    const ok = await withDbClient(env, async (client) => {
      const res = await client.query<{ ok: number }>('SELECT 1 AS ok');
      return res.rows[0]?.ok === 1;
    });
    return jsonResponse({
      ok,
      service: 'satortenet-painel',
      authMode: env.AUTH_MODE,
      db: ok ? 'connected' : 'error',
      r2: 'bound',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return jsonResponse(
      { ok: false, service: 'satortenet-painel', db: 'unavailable', r2: 'bound' },
      503,
    );
  }
}

async function handleLogin(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  if (env.AUTH_MODE !== 'owner_session') {
    return jsonResponse({ error: 'Login por senha desabilitado neste ambiente.' }, 403);
  }
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;

  const body = await readJsonBody(request);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email.includes('@') || !password) {
    return jsonResponse({ error: 'E-mail ou senha inválidos.' }, 401);
  }

  const clientIp = extractClientIp(request);
  if (env.TURNSTILE_SECRET_KEY?.trim()) {
    const verification = await verifyTurnstileToken({
      secret: env.TURNSTILE_SECRET_KEY,
      token: body?.turnstileToken,
      clientIp,
      expectedAction: 'admin_login',
      expectedHostnames: parseTurnstileHostnames(env.TURNSTILE_HOSTNAMES, url.hostname),
    });
    if (!verification.ok) {
      return jsonResponse(
        { error: 'Verificação de segurança inválida ou expirada. Tente novamente.' },
        403,
      );
    }
  }

  const ipHash = await hashRateLimitKey('painel:admin_login:ip', clientIp);
  const emailHash = await hashRateLimitKey('painel:admin_login:email', email);
  const opaqueToken = generateOpaqueToken(32);
  const tokenHash = await hashOpaqueToken(opaqueToken);
  const expiresAtIso = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  const outcome = await withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const rlRes = await client.query<{
        recent_short_ip: number;
        recent_long_email: number;
      }>(
        `SELECT
           COUNT(*) FILTER (WHERE ip_hash = $1 AND created_at > now() - interval '15 minutes')::int AS recent_short_ip,
           COUNT(*) FILTER (WHERE email_hash = $2 AND created_at > now() - interval '60 minutes')::int AS recent_long_email
         FROM auth_rate_limits
         WHERE product_id = 'painel' AND action = 'admin_login_fail'
           AND created_at > now() - interval '60 minutes'
           AND (ip_hash = $1 OR email_hash = $2)`,
        [ipHash, emailHash],
      );
      const rl = evaluateAuthRateLimit('admin_login', {
        recentShortIp: rlRes.rows[0]?.recent_short_ip ?? 0,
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
        role: AdminRole;
      }>(
        `SELECT u.id, u.email, u.display_name, c.password_hash, r.role
           FROM users u
           JOIN user_credentials c ON c.user_id = u.id
           JOIN editorial_admin_roles r ON r.user_id = u.id
          WHERE lower(u.email) = $1
            AND r.status = 'active'
            AND u.deleted_at IS NULL
            AND u.status = 'active'
          LIMIT 1`,
        [email],
      );
      const row = res.rows[0];
      if (!row) {
        await verifyDummyPassword(password);
        await client.query('SET LOCAL ROLE satortenet_app');
        await client.query(
          `INSERT INTO auth_rate_limits (product_id, action, ip_hash, email_hash)
           VALUES ('painel', 'admin_login_fail', $1, $2)`,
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
           VALUES ('painel', 'admin_login_fail', $1, $2)`,
          [ipHash, emailHash],
        );
        await client.query('COMMIT');
        return { kind: 'invalid' as const };
      }

      await client.query(`UPDATE users SET last_login_at = now() WHERE id = $1`, [row.id]);
      await client.query(
        `INSERT INTO product_sessions (user_id, product_id, token_hash, expires_at)
         VALUES ($1, 'painel', $2, $3)`,
        [row.id, tokenHash, expiresAtIso],
      );
      await writeAudit(client, {
        productId: 'painel',
        actorId: row.id,
        action: 'admin_login',
        targetType: 'session',
        outcome: 'allowed',
      });
      await client.query('COMMIT');
      return {
        kind: 'ok' as const,
        admin: {
          userId: row.id,
          email: row.email,
          displayName: row.display_name,
          role: row.role,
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
  if (outcome.kind !== 'ok') {
    return jsonResponse({ error: 'Credenciais inválidas ou acesso não autorizado.' }, 401);
  }

  return jsonResponse({ admin: outcome.admin }, 200, {
    'Set-Cookie': buildHostOnlySessionCookie(opaqueToken, SESSION_TTL_SECONDS),
  });
}

async function handleLogout(request: Request, env: PainelEnv, url: URL): Promise<Response> {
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

async function handleOverview(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  const productParam = (url.searchParams.get('product') ?? 'tic').trim();
  const productId = VALID_PRODUCTS.has(productParam) ? productParam : 'tic';

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'viewer');
    if (auth.error) return auth.error;

    const entitlementStatsRes = await client.query<{
      active: number;
      expired: number;
      revoked: number;
      kiwify_active: number;
      manual_active: number;
    }>(
      `SELECT
         COUNT(*) FILTER (
           WHERE status = 'active' AND (expires_at IS NULL OR expires_at > now())
         )::int AS active,
         COUNT(*) FILTER (
           WHERE status = 'expired' OR (status = 'active' AND expires_at IS NOT NULL AND expires_at <= now())
         )::int AS expired,
         COUNT(*) FILTER (WHERE status = 'revoked')::int AS revoked,
         COUNT(*) FILTER (
           WHERE status = 'active' AND provider = 'kiwify' AND (expires_at IS NULL OR expires_at > now())
         )::int AS kiwify_active,
         COUNT(*) FILTER (
           WHERE status = 'active' AND provider = 'manual' AND (expires_at IS NULL OR expires_at > now())
         )::int AS manual_active
       FROM user_app_entitlements
       WHERE product_id = $1`,
      [productId],
    );

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const articlesRes = await client.query<{ status: string; count: number }>(
        `SELECT status, COUNT(*)::int AS count
           FROM editorial_articles
          WHERE product_id = $1
          GROUP BY status`,
        [productId],
      );
      const schedulesRes = await client.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count
           FROM editorial_schedules s
           JOIN editorial_articles a ON a.id = s.article_id
          WHERE a.product_id = $1 AND s.status = 'scheduled'`,
        [productId],
      );
      const ratingsRes = await client.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count
           FROM tool_ratings
          WHERE product_id = $1 AND status = 'active'`,
        [productId],
      );
      const mediaRes = await client.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count
           FROM media_assets
          WHERE product_id = $1`,
        [productId],
      );
      const userStatsRes = await client.query<{
        total_users: number;
        verified_users: number;
        unverified_users: number;
        blocked_users: number;
        new_users_7d: number;
        new_users_30d: number;
      }>(
        `SELECT
           COUNT(*)::int AS total_users,
           COUNT(*) FILTER (WHERE email_verified = true)::int AS verified_users,
           COUNT(*) FILTER (WHERE email_verified = false)::int AS unverified_users,
           COUNT(*) FILTER (WHERE status = 'blocked')::int AS blocked_users,
           COUNT(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS new_users_7d,
           COUNT(*) FILTER (WHERE created_at > now() - interval '30 days')::int AS new_users_30d
         FROM users
         WHERE deleted_at IS NULL`,
      );
      const sessionsByProductRes = await client.query<{ product_id: string; count: number }>(
        `SELECT product_id, COUNT(*)::int AS count
           FROM product_sessions
          WHERE revoked_at IS NULL AND expires_at > now()
          GROUP BY product_id`,
      );
      const activitiesByToolRes = await client.query<{ tool_id: string; count: number }>(
        `SELECT tool_id, COUNT(*)::int AS count
           FROM personal_activities
          WHERE deleted_at IS NULL
          GROUP BY tool_id`,
      );
      const sharedRes = await client.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count
           FROM shared_results
          WHERE revoked_at IS NULL AND expires_at > now()`,
      );
      await client.query('COMMIT');

      const byStatus: Record<string, number> = {};
      let totalArticles = 0;
      for (const row of articlesRes.rows) {
        byStatus[row.status] = row.count;
        totalArticles += row.count;
      }

      const activeSessionsByProduct: Record<string, number> = {};
      let activeSessionsTotal = 0;
      for (const row of sessionsByProductRes.rows) {
        activeSessionsByProduct[row.product_id] = row.count;
        activeSessionsTotal += row.count;
      }

      const savedActivitiesByTool: Record<string, number> = {};
      let savedActivitiesTotal = 0;
      for (const row of activitiesByToolRes.rows) {
        savedActivitiesByTool[row.tool_id] = row.count;
        savedActivitiesTotal += row.count;
      }

      const uStats = userStatsRes.rows[0];
      const eStats = entitlementStatsRes.rows[0];
      return jsonResponse({
        productId,
        articles: { total: totalArticles, byStatus },
        scheduledCount: schedulesRes.rows[0]?.count ?? 0,
        activeRatingsCount: ratingsRes.rows[0]?.count ?? 0,
        mediaAssetsCount: mediaRes.rows[0]?.count ?? 0,
        entitlementStats: {
          active: eStats?.active ?? 0,
          expired: eStats?.expired ?? 0,
          revoked: eStats?.revoked ?? 0,
          kiwifyActive: eStats?.kiwify_active ?? 0,
          manualActive: eStats?.manual_active ?? 0,
        },
        ecosystemMetrics: {
          totalUsers: uStats?.total_users ?? 0,
          verifiedUsers: uStats?.verified_users ?? 0,
          unverifiedUsers: uStats?.unverified_users ?? 0,
          blockedUsers: uStats?.blocked_users ?? 0,
          newUsers7d: uStats?.new_users_7d ?? 0,
          newUsers30d: uStats?.new_users_30d ?? 0,
          activeSessionsTotal,
          activeSessionsByProduct,
          savedActivitiesTotal,
          savedActivitiesByTool,
          activeSharedResults: sharedRes.rows[0]?.count ?? 0,
        },
        externalAnalytics: {
          searchConsole: null,
          bingWebmaster: null,
          cloudflareWebAnalytics: null,
          adSense: null,
        },
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleListArticles(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  const productParam = (url.searchParams.get('product') ?? 'tic').trim();
  const productId = VALID_PRODUCTS.has(productParam) ? productParam : 'tic';
  const statusFilter = (url.searchParams.get('status') ?? '').trim();

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'viewer');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const params: unknown[] = [productId];
      let statusClause = '';
      if (statusFilter && statusFilter !== 'all') {
        params.push(statusFilter);
        statusClause = ` AND a.status = $2`;
      }
      const res = await client.query(
        `SELECT a.id, a.product_id, a.slug, a.category, a.target_tool_id, a.cta_href, a.cta_label,
                a.status, a.current_revision_id, a.published_revision_id, a.updated_at,
                r.revision_number, r.title, r.status AS revision_status, r.ai_assisted,
                (SELECT s.publish_at_utc FROM editorial_schedules s
                  WHERE s.article_id = a.id AND s.status = 'scheduled'
                  ORDER BY s.publish_at_utc ASC LIMIT 1) AS next_publish_at_utc
           FROM editorial_articles a
           LEFT JOIN editorial_revisions r ON r.id = a.current_revision_id
          WHERE a.product_id = $1${statusClause}
          ORDER BY a.updated_at DESC`,
        params,
      );
      await client.query('COMMIT');
      return jsonResponse({ articles: res.rows });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleGetArticle(
  request: Request,
  env: PainelEnv,
  articleId: string,
): Promise<Response> {
  if (!UUID_PATTERN.test(articleId)) {
    return jsonResponse({ error: 'Identificador inválido.' }, 400);
  }
  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'viewer');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const artRes = await client.query(`SELECT * FROM editorial_articles WHERE id = $1 LIMIT 1`, [
        articleId,
      ]);
      const article = artRes.rows[0];
      if (!article) {
        await client.query('COMMIT');
        return jsonResponse({ error: 'Artigo não encontrado.' }, 404);
      }
      const revRes = await client.query(
        `SELECT * FROM editorial_revisions WHERE article_id = $1 ORDER BY revision_number DESC`,
        [articleId],
      );
      const schRes = await client.query(
        `SELECT * FROM editorial_schedules WHERE article_id = $1 ORDER BY created_at DESC`,
        [articleId],
      );
      await client.query('COMMIT');
      const currentRev = revRes.rows[0] as Record<string, unknown> | undefined;
      const seoDiagnostic = currentRev
        ? evaluateArticleSeo({
            productId: String(article.product_id),
            title: String(currentRev.title ?? ''),
            slug: String(article.slug ?? ''),
            seoDescription: String(currentRev.seo_description ?? ''),
            focusKeyword: String(currentRev.focus_keyword ?? ''),
            secondaryKeywords: sanitizeKeywords(currentRev.secondary_keywords),
            markdownBody: String(currentRev.markdown_body ?? ''),
            sources: Array.isArray(currentRev.sources)
              ? (currentRev.sources as EditorialSource[])
              : [],
            faqItems: sanitizeFaqItems(currentRev.faq_items),
            coverAlt: String(currentRev.cover_alt ?? ''),
            adPolicy: sanitizeAdPolicy(currentRev.ad_policy),
          })
        : null;
      return jsonResponse({
        article,
        revisions: revRes.rows,
        schedules: schRes.rows,
        seoDiagnostic,
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleCreateArticle(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;

  const body = await readJsonBody(request);
  if (!body) return jsonResponse({ error: 'Corpo JSON inválido.' }, 400);

  const productRaw = typeof body.productId === 'string' ? body.productId.trim() : 'tic';
  if (!VALID_PRODUCTS.has(productRaw)) {
    return jsonResponse({ error: 'Produto inválido.' }, 400);
  }
  const productId = productRaw as EditorialProductId;

  let title = '';
  let slug = '';
  let category = 'Geral';
  let seoDescription = '';
  let excerpt = '';
  let ctaHref = '/';
  let ctaLabel = 'Abrir ferramenta';
  let authorName = 'Redação Tic';
  let coverAlt = '';
  let coverRights = 'Ilustração original produzida para a satortenet.';
  let coverMediaSlug: string | null = null;
  let aiAssisted = false;
  let sources: readonly EditorialSource[] = [];
  let markdownBody = '';

  if (typeof body.importMarkdown === 'string' && body.importMarkdown.trim() !== '') {
    try {
      const parsed = parseMarkdownWithFrontmatter(body.importMarkdown);
      title = parsed.title;
      slug = parsed.slug;
      category = parsed.category;
      seoDescription = parsed.seoDescription;
      excerpt = parsed.excerpt;
      ctaHref = parsed.ctaHref;
      ctaLabel = parsed.ctaLabel;
      authorName = parsed.authorName;
      coverAlt = parsed.coverAlt;
      coverRights = parsed.coverRights;
      aiAssisted = parsed.aiAssisted;
      sources = parsed.sources;
      markdownBody = parsed.markdownBody;
    } catch (err) {
      return jsonResponse(
        {
          error: err instanceof EditorialError ? err.message : 'Markdown com frontmatter inválido.',
        },
        400,
      );
    }
  } else {
    title = typeof body.title === 'string' ? body.title.trim() : '';
    slug = normalizeSlug(typeof body.slug === 'string' && body.slug.trim() ? body.slug : title);
    category =
      typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'Geral';
    seoDescription = typeof body.seoDescription === 'string' ? body.seoDescription.trim() : '';
    excerpt = typeof body.excerpt === 'string' ? body.excerpt.trim() : seoDescription;
    ctaHref = typeof body.ctaHref === 'string' && body.ctaHref.trim() ? body.ctaHref.trim() : '/';
    ctaLabel =
      typeof body.ctaLabel === 'string' && body.ctaLabel.trim()
        ? body.ctaLabel.trim()
        : 'Abrir ferramenta';
    authorName =
      typeof body.authorName === 'string' && body.authorName.trim()
        ? body.authorName.trim()
        : 'Redação Tic';
    coverAlt = typeof body.coverAlt === 'string' ? body.coverAlt.trim() : '';
    coverRights =
      typeof body.coverRights === 'string' && body.coverRights.trim()
        ? body.coverRights.trim()
        : 'Ilustração original produzida para a satortenet.';
    coverMediaSlug =
      typeof body.coverMediaSlug === 'string' && body.coverMediaSlug.trim()
        ? body.coverMediaSlug.trim()
        : null;
    aiAssisted = body.aiAssisted === true;
    sources = parseSources(body.sources);
    markdownBody = typeof body.markdownBody === 'string' ? body.markdownBody.trim() : '';
  }

  if (title.length < 5 || slug.length < 3) {
    return jsonResponse({ error: 'Informe um título válido (mínimo 5 caracteres).' }, 400);
  }
  if (seoDescription.length < 10) {
    seoDescription = `${title}. Guia prático com exemplos verificáveis da satortenet.`;
  }

  const contentSha256 = await computeContentSha256(`${title}\n${seoDescription}\n${markdownBody}`);
  const focusKeyword =
    typeof body.focusKeyword === 'string' ? body.focusKeyword.trim().slice(0, 120) : '';
  const secondaryKeywords = sanitizeKeywords(body.secondaryKeywords);
  const faqItems = sanitizeFaqItems(body.faqItems);
  const adPolicy = sanitizeAdPolicy(body.adPolicy);
  const readingTimeMinutes = estimateReadingTimeMinutes(markdownBody || 'Rascunho inicial.');

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'editor');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const artRes = await client.query<{ id: string }>(
        `INSERT INTO editorial_articles (
           product_id, slug, category, cta_href, cta_label, status, created_by
         ) VALUES ($1, $2, $3, $4, $5, 'draft', $6)
         RETURNING id`,
        [productId, slug, category, ctaHref, ctaLabel, auth.admin.userId],
      );
      const articleId = artRes.rows[0]?.id;
      if (!articleId) throw new Error('Falha ao criar artigo.');

      const revRes = await client.query<{ id: string }>(
        `INSERT INTO editorial_revisions (
           article_id, revision_number, status, title, seo_description, excerpt, markdown_body,
           sources, author_name, ai_assisted, cover_media_slug, cover_alt, cover_rights,
           focus_keyword, secondary_keywords, faq_items, ad_policy, reading_time_minutes,
           content_sha256, created_by
         ) VALUES ($1, 1, 'draft', $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13::jsonb, $14::jsonb, $15, $16, $17, $18)
         RETURNING id`,
        [
          articleId,
          title,
          seoDescription,
          excerpt || seoDescription,
          markdownBody || 'Rascunho inicial.',
          JSON.stringify(sources),
          authorName,
          aiAssisted,
          coverMediaSlug,
          coverAlt,
          coverRights,
          focusKeyword,
          JSON.stringify(secondaryKeywords),
          JSON.stringify(faqItems),
          adPolicy,
          readingTimeMinutes,
          contentSha256,
          auth.admin.userId,
        ],
      );
      const revisionId = revRes.rows[0]?.id;
      await client.query(`UPDATE editorial_articles SET current_revision_id = $1 WHERE id = $2`, [
        revisionId,
        articleId,
      ]);
      await writeAudit(client, {
        productId,
        actorId: auth.admin.userId,
        action:
          typeof body.importMarkdown === 'string' ? 'import_markdown_draft' : 'create_article',
        targetType: 'article',
        targetId: articleId,
        outcome: 'allowed',
        metadata: { slug, aiAssisted },
      });
      await client.query('COMMIT');
      return jsonResponse({ articleId, revisionId, slug }, 201);
    } catch (err) {
      await client.query('ROLLBACK');
      const pgCode =
        typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
      if (pgCode === '23505') {
        return jsonResponse({ error: 'Já existe um artigo com este slug neste produto.' }, 409);
      }
      throw err;
    }
  });
}

async function handleSaveRevision(
  request: Request,
  env: PainelEnv,
  url: URL,
  articleId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(articleId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  const body = await readJsonBody(request);
  if (!body) return jsonResponse({ error: 'Corpo JSON inválido.' }, 400);

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const seoDescription = typeof body.seoDescription === 'string' ? body.seoDescription.trim() : '';
  const excerpt = typeof body.excerpt === 'string' ? body.excerpt.trim() : seoDescription;
  const markdownBody = typeof body.markdownBody === 'string' ? body.markdownBody : '';
  const sources = parseSources(body.sources);
  const authorName =
    typeof body.authorName === 'string' && body.authorName.trim()
      ? body.authorName.trim()
      : 'Redação Tic';
  const coverMediaSlug =
    typeof body.coverMediaSlug === 'string' && body.coverMediaSlug.trim()
      ? body.coverMediaSlug.trim()
      : null;
  const coverAlt = typeof body.coverAlt === 'string' ? body.coverAlt.trim() : '';
  const coverRights =
    typeof body.coverRights === 'string' && body.coverRights.trim()
      ? body.coverRights.trim()
      : 'Ilustração original produzida para a satortenet.';
  const aiAssisted = body.aiAssisted === true;
  const changeReason = typeof body.changeReason === 'string' ? body.changeReason.trim() : null;
  const focusKeyword =
    typeof body.focusKeyword === 'string' ? body.focusKeyword.trim().slice(0, 120) : '';
  const secondaryKeywords = sanitizeKeywords(body.secondaryKeywords);
  const faqItems = sanitizeFaqItems(body.faqItems);
  const adPolicy = sanitizeAdPolicy(body.adPolicy);
  const readingTimeMinutes = estimateReadingTimeMinutes(markdownBody);

  if (title.length < 5 || seoDescription.length < 10) {
    return jsonResponse({ error: 'Título ou descrição SEO muito curtos.' }, 400);
  }

  const contentSha256 = await computeContentSha256(`${title}\n${seoDescription}\n${markdownBody}`);

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'editor');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const artRes = await client.query<{
        id: string;
        product_id: string;
        current_revision_id: string | null;
      }>(`SELECT id, product_id, current_revision_id FROM editorial_articles WHERE id = $1`, [
        articleId,
      ]);
      const article = artRes.rows[0];
      if (!article) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Artigo não encontrado.' }, 404);
      }

      let currentRev: { id: string; status: string; revision_number: number } | undefined;
      if (article.current_revision_id) {
        const revRes = await client.query<{
          id: string;
          status: string;
          revision_number: number;
        }>(`SELECT id, status, revision_number FROM editorial_revisions WHERE id = $1`, [
          article.current_revision_id,
        ]);
        currentRev = revRes.rows[0];
      }

      let revisionId: string;
      let createdNew = false;

      if (currentRev && currentRev.status === 'draft') {
        await client.query(
          `UPDATE editorial_revisions
              SET title = $1, seo_description = $2, excerpt = $3, markdown_body = $4,
                  sources = $5::jsonb, author_name = $6, ai_assisted = $7,
                  cover_media_slug = $8, cover_alt = $9, cover_rights = $10,
                  change_reason = $11, content_sha256 = $12,
                  focus_keyword = $13, secondary_keywords = $14::jsonb,
                  faq_items = $15::jsonb, ad_policy = $16, reading_time_minutes = $17
            WHERE id = $18`,
          [
            title,
            seoDescription,
            excerpt,
            markdownBody,
            JSON.stringify(sources),
            authorName,
            aiAssisted,
            coverMediaSlug,
            coverAlt,
            coverRights,
            changeReason,
            contentSha256,
            focusKeyword,
            JSON.stringify(secondaryKeywords),
            JSON.stringify(faqItems),
            adPolicy,
            readingTimeMinutes,
            currentRev.id,
          ],
        );
        revisionId = currentRev.id;
      } else {
        const maxRes = await client.query<{ next_num: number }>(
          `SELECT COALESCE(MAX(revision_number), 0)::int + 1 AS next_num
             FROM editorial_revisions WHERE article_id = $1`,
          [articleId],
        );
        const nextNum = maxRes.rows[0]?.next_num ?? 1;
        const insRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_revisions (
             article_id, revision_number, status, title, seo_description, excerpt, markdown_body,
             sources, author_name, ai_assisted, cover_media_slug, cover_alt, cover_rights,
             change_reason, content_sha256, focus_keyword, secondary_keywords, faq_items,
             ad_policy, reading_time_minutes, created_by
           ) VALUES ($1, $2, 'draft', $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13, $14, $15, $16::jsonb, $17::jsonb, $18, $19, $20)
           RETURNING id`,
          [
            articleId,
            nextNum,
            title,
            seoDescription,
            excerpt,
            markdownBody,
            JSON.stringify(sources),
            authorName,
            aiAssisted,
            coverMediaSlug,
            coverAlt,
            coverRights,
            changeReason ?? 'Nova revisão após revisão/aprovação anterior',
            contentSha256,
            focusKeyword,
            JSON.stringify(secondaryKeywords),
            JSON.stringify(faqItems),
            adPolicy,
            readingTimeMinutes,
            auth.admin.userId,
          ],
        );
        revisionId = insRes.rows[0]?.id ?? '';
        createdNew = true;

        // Cancel pending schedules for superseded workflow
        await client.query(
          `UPDATE editorial_schedules
              SET status = 'canceled', last_error = 'Cancelado por nova revisão em rascunho.'
            WHERE article_id = $1 AND status = 'scheduled'`,
          [articleId],
        );
        await client.query(
          `UPDATE editorial_articles
              SET current_revision_id = $1, status = 'draft'
            WHERE id = $2`,
          [revisionId, articleId],
        );
      }

      await writeAudit(client, {
        productId: article.product_id,
        actorId: auth.admin.userId,
        action: createdNew ? 'create_new_revision' : 'update_draft_revision',
        targetType: 'revision',
        targetId: revisionId,
        outcome: 'allowed',
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true, revisionId, createdNew, contentSha256 });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleSubmitReview(
  request: Request,
  env: PainelEnv,
  url: URL,
  articleId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(articleId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'editor');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const artRes = await client.query<{
        product_id: string;
        current_revision_id: string | null;
      }>(`SELECT product_id, current_revision_id FROM editorial_articles WHERE id = $1`, [
        articleId,
      ]);
      const article = artRes.rows[0];
      if (!article || !article.current_revision_id) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Artigo ou revisão não encontrados.' }, 404);
      }

      const revRes = await client.query<{ status: string }>(
        `SELECT status FROM editorial_revisions WHERE id = $1`,
        [article.current_revision_id],
      );
      if (revRes.rows[0]?.status !== 'draft') {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Somente rascunhos podem ir para revisão.' }, 409);
      }

      await client.query(`UPDATE editorial_revisions SET status = 'review' WHERE id = $1`, [
        article.current_revision_id,
      ]);
      await client.query(`UPDATE editorial_articles SET status = 'review' WHERE id = $1`, [
        articleId,
      ]);
      await writeAudit(client, {
        productId: article.product_id,
        actorId: auth.admin.userId,
        action: 'submit_review',
        targetType: 'revision',
        targetId: article.current_revision_id,
        outcome: 'allowed',
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleApproveArticle(
  request: Request,
  env: PainelEnv,
  url: URL,
  articleId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(articleId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  const body = await readJsonBody(request);
  const checklist = parseChecklist(body?.checklist);

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const artRes = await client.query<{
        product_id: string;
        cta_href: string;
        current_revision_id: string | null;
      }>(`SELECT product_id, cta_href, current_revision_id FROM editorial_articles WHERE id = $1`, [
        articleId,
      ]);
      const article = artRes.rows[0];
      if (!article || !article.current_revision_id) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Artigo não encontrado.' }, 404);
      }

      const revRes = await client.query<{
        id: string;
        status: string;
        title: string;
        seo_description: string;
        markdown_body: string;
        sources: unknown;
        cover_alt: string;
      }>(
        `SELECT id, status, title, seo_description, markdown_body, sources, cover_alt
           FROM editorial_revisions WHERE id = $1`,
        [article.current_revision_id],
      );
      const rev = revRes.rows[0];
      if (!rev) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Revisão não encontrada.' }, 404);
      }
      if (rev.status === 'approved') {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Revisão aprovada é imutável.' }, 409);
      }

      const validation = validateReviewChecklist({
        title: rev.title,
        seoDescription: rev.seo_description,
        markdownBody: rev.markdown_body,
        sources: parseSources(rev.sources),
        coverAlt: rev.cover_alt,
        ctaHref: article.cta_href,
        checklist,
      });
      if (!validation.ok) {
        await client.query('ROLLBACK');
        return jsonResponse(
          { error: 'Checklist de revisão incompleto.', issues: validation.issues },
          400,
        );
      }

      // Mark previous approved revision as superseded (allowed by DB trigger)
      await client.query(
        `UPDATE editorial_revisions
            SET status = 'superseded'
          WHERE article_id = $1 AND status = 'approved' AND id <> $2`,
        [articleId, rev.id],
      );
      await client.query(
        `UPDATE editorial_revisions
            SET status = 'approved',
                checklist = $1::jsonb,
                approved_by = $2,
                approved_at = now(),
                reviewer_name = $3
          WHERE id = $4`,
        [JSON.stringify(checklist), auth.admin.userId, auth.admin.displayName, rev.id],
      );
      await client.query(`UPDATE editorial_articles SET status = 'approved' WHERE id = $1`, [
        articleId,
      ]);
      await writeAudit(client, {
        productId: article.product_id,
        actorId: auth.admin.userId,
        action: 'approve_revision',
        targetType: 'revision',
        targetId: rev.id,
        outcome: 'allowed',
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true, revisionId: rev.id });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleScheduleArticle(
  request: Request,
  env: PainelEnv,
  url: URL,
  articleId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(articleId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  const body = await readJsonBody(request);
  const localDateTime = typeof body?.localDateTime === 'string' ? body.localDateTime.trim() : '';
  const timeZone =
    typeof body?.timeZone === 'string' && body.timeZone.trim()
      ? body.timeZone.trim()
      : DEFAULT_EDITORIAL_TIMEZONE;

  let publishAtUtcIso: string;
  try {
    publishAtUtcIso = localDateTimeToUtcIso(localDateTime, timeZone);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof EditorialError ? err.message : 'Data inválida.' },
      400,
    );
  }

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const artRes = await client.query<{
        product_id: string;
        current_revision_id: string | null;
      }>(`SELECT product_id, current_revision_id FROM editorial_articles WHERE id = $1`, [
        articleId,
      ]);
      const article = artRes.rows[0];
      if (!article || !article.current_revision_id) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Artigo não encontrado.' }, 404);
      }

      const revRes = await client.query<{ id: string; status: string }>(
        `SELECT id, status FROM editorial_revisions WHERE id = $1`,
        [article.current_revision_id],
      );
      const rev = revRes.rows[0];
      if (!rev) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Revisão não encontrada.' }, 404);
      }

      try {
        assertCanScheduleRevision(
          rev.status as 'draft' | 'review' | 'approved' | 'superseded',
          publishAtUtcIso,
          new Date().toISOString(),
        );
      } catch (err) {
        await client.query('ROLLBACK');
        return jsonResponse(
          { error: err instanceof EditorialError ? err.message : 'Agendamento não permitido.' },
          409,
        );
      }

      const idempotencyKey = `${articleId}:${rev.id}:${publishAtUtcIso}`;
      const schRes = await client.query<{ id: string }>(
        `INSERT INTO editorial_schedules (
           article_id, revision_id, publish_at_utc, display_timezone, idempotency_key, status, created_by
         ) VALUES ($1, $2, $3, $4, $5, 'scheduled', $6)
         ON CONFLICT (idempotency_key) DO UPDATE SET status = editorial_schedules.status
         RETURNING id`,
        [articleId, rev.id, publishAtUtcIso, timeZone, idempotencyKey, auth.admin.userId],
      );
      await client.query(`UPDATE editorial_articles SET status = 'scheduled' WHERE id = $1`, [
        articleId,
      ]);
      await writeAudit(client, {
        productId: article.product_id,
        actorId: auth.admin.userId,
        action: 'schedule_publication',
        targetType: 'schedule',
        targetId: schRes.rows[0]?.id ?? null,
        outcome: 'allowed',
        metadata: { publishAtUtcIso, timeZone },
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true, scheduleId: schRes.rows[0]?.id, publishAtUtcIso }, 201);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handlePublishArticleNow(
  request: Request,
  env: PainelEnv,
  url: URL,
  articleId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(articleId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const artRes = await client.query<{
        id: string;
        current_revision_id: string | null;
      }>(`SELECT id, current_revision_id FROM editorial_articles WHERE id = $1 LIMIT 1`, [
        articleId,
      ]);
      const article = artRes.rows[0];
      if (!article || !article.current_revision_id) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Artigo ou revisão não encontrados.' }, 404);
      }

      const published = await publishApprovedRevisionInTx(client, {
        articleId: article.id,
        revisionId: article.current_revision_id,
        actorType: 'human_admin',
        actorId: auth.admin.userId,
      });

      await client.query(
        `UPDATE editorial_schedules
            SET status = 'canceled', last_error = 'Substituído por publicação imediata.'
          WHERE article_id = $1 AND status = 'scheduled'`,
        [article.id],
      );

      await client.query('COMMIT');
      return jsonResponse({
        ok: true,
        manifestId: published.manifestId,
        slug: published.slug,
        publishedAt: published.publishedAtIso,
      });
    } catch (err) {
      await client.query('ROLLBACK');
      const msg = err instanceof Error ? err.message : 'Falha ao publicar revisão.';
      if (msg.includes('Somente revisões aprovadas')) {
        return jsonResponse({ error: msg }, 409);
      }
      throw err;
    }
  });
}

function publicJsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

interface PublicCoverMedia {
  readonly coverAvif?: string;
  readonly coverWebp?: string;
  readonly cardAvif?: string;
  readonly cardWebp?: string;
}

async function resolveCoverMediaMap(
  client: Client,
  productId: string,
  slugs: readonly string[],
): Promise<Map<string, PublicCoverMedia>> {
  const unique = [...new Set(slugs.map((s) => s.trim()).filter((s) => s.length > 0))];
  const map = new Map<string, PublicCoverMedia>();
  if (unique.length === 0) return map;

  const mediaRes = await client.query<{
    slug: string;
    variant: string;
    format: string;
    r2_key: string;
  }>(
    `SELECT slug, variant, format, r2_key
       FROM media_assets
      WHERE product_id = $1 AND slug = ANY($2::text[])`,
    [productId, unique],
  );

  for (const row of mediaRes.rows) {
    const urlPath = `/media/${row.r2_key}`;
    const prev = map.get(row.slug) ?? {};
    if (row.variant === 'cover-1600' && row.format === 'avif') {
      map.set(row.slug, { ...prev, coverAvif: urlPath });
    } else if (row.variant === 'cover-1600' && row.format === 'webp') {
      map.set(row.slug, { ...prev, coverWebp: urlPath });
    } else if (row.variant === 'card-800' && row.format === 'avif') {
      map.set(row.slug, { ...prev, cardAvif: urlPath });
    } else if (row.variant === 'card-800' && row.format === 'webp') {
      map.set(row.slug, { ...prev, cardWebp: urlPath });
    }
  }
  return map;
}

async function handlePublicMediaProxy(
  request: Request,
  env: PainelEnv,
  url: URL,
): Promise<Response> {
  const encodedKey = url.pathname.slice('/api/v1/public/media/'.length);
  let key = '';
  try {
    key = decodeURIComponent(encodedKey);
  } catch {
    return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
  }
  if (!key || key.includes('..') || key.startsWith('/') || key.includes('\\')) {
    return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
  }
  const prefix = key.split('/')[0] ?? '';
  if (!VALID_PRODUCTS.has(prefix)) {
    return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
  }
  const obj = await env.MEDIA_BUCKET.get(key);
  if (!obj) {
    return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
  }
  return new Response(request.method === 'HEAD' ? null : obj.body, {
    status: 200,
    headers: {
      'Content-Type': obj.httpMetadata?.contentType ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function handlePublicListArticles(
  env: PainelEnv,
  url: URL,
  productIdRaw: string,
): Promise<Response> {
  const productId = productIdRaw.trim().toLowerCase();
  if (!VALID_PRODUCTS.has(productId)) {
    return publicJsonResponse({ error: 'Produto editorial inválido.' }, 400);
  }
  const category = (url.searchParams.get('category') ?? '').trim();
  const limitParam = Number.parseInt(url.searchParams.get('limit') ?? '24', 10);
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 60) : 24;

  return withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query<{
        id: string;
        slug: string;
        published_at: Date;
        manifest_json: Record<string, unknown>;
      }>(
        `WITH latest AS (
           SELECT DISTINCT ON (article_id)
                  id, article_id, slug, published_at, manifest_json
             FROM published_manifests
            WHERE product_id = $1 AND rolled_back_at IS NULL
            ORDER BY article_id, published_at DESC
         )
         SELECT id, slug, published_at, manifest_json
           FROM latest
          ORDER BY published_at DESC
          LIMIT $2`,
        [productId, limit * 2],
      );
      const coverSlugs = res.rows
        .map((r) =>
          typeof r.manifest_json?.coverMediaSlug === 'string' ? r.manifest_json.coverMediaSlug : '',
        )
        .filter((s) => s.length > 0);
      const coverMap = await resolveCoverMediaMap(client, productId, coverSlugs);
      await client.query('COMMIT');

      const items = res.rows
        .map((row) => {
          const m = row.manifest_json ?? {};
          const coverMediaSlug = typeof m.coverMediaSlug === 'string' ? m.coverMediaSlug : null;
          return {
            manifestId: row.id,
            slug: row.slug,
            title: String(m.title ?? ''),
            category: String(m.category ?? 'Geral'),
            seoDescription: String(m.seoDescription ?? ''),
            excerpt: String(m.excerpt ?? m.seoDescription ?? ''),
            authorName: String(m.authorName ?? 'Equipe Editorial'),
            reviewerName: typeof m.reviewerName === 'string' ? m.reviewerName : null,
            aiAssisted: Boolean(m.aiAssisted),
            coverMediaSlug,
            coverMedia: coverMediaSlug ? (coverMap.get(coverMediaSlug) ?? null) : null,
            coverAlt: String(m.coverAlt ?? ''),
            ctaHref: String(m.ctaHref ?? '/'),
            ctaLabel: String(m.ctaLabel ?? 'Conhecer o app'),
            adPolicy: String(m.adPolicy ?? 'adsense_standard'),
            readingTimeMinutes: typeof m.readingTimeMinutes === 'number' ? m.readingTimeMinutes : 5,
            publishedAt: row.published_at.toISOString(),
          };
        })
        .filter((item) => !category || item.category.toLowerCase() === category.toLowerCase());

      const categories = [
        ...new Set(res.rows.map((r) => String(r.manifest_json?.category ?? 'Geral'))),
      ].sort();

      return publicJsonResponse({
        productId,
        categories,
        articles: items.slice(0, limit),
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handlePublicGetArticle(
  env: PainelEnv,
  productIdRaw: string,
  slugRaw: string,
): Promise<Response> {
  const productId = productIdRaw.trim().toLowerCase();
  const slug = slugRaw.trim().toLowerCase();
  if (!VALID_PRODUCTS.has(productId) || slug.length < 2) {
    return publicJsonResponse({ error: 'Artigo inválido.' }, 400);
  }

  return withDbClient(env, async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query<{
        id: string;
        article_id: string;
        slug: string;
        published_at: Date;
        manifest_json: Record<string, unknown>;
      }>(
        `SELECT id, article_id, slug, published_at, manifest_json
           FROM published_manifests
          WHERE product_id = $1 AND slug = $2 AND rolled_back_at IS NULL
          ORDER BY published_at DESC
          LIMIT 1`,
        [productId, slug],
      );
      const row = res.rows[0];
      if (!row) {
        await client.query('COMMIT');
        return publicJsonResponse({ error: 'Artigo não encontrado.' }, 404);
      }

      const relRes = await client.query<{
        slug: string;
        published_at: Date;
        manifest_json: Record<string, unknown>;
      }>(
        `WITH latest AS (
           SELECT DISTINCT ON (article_id)
                  article_id, slug, published_at, manifest_json
             FROM published_manifests
            WHERE product_id = $1 AND rolled_back_at IS NULL AND article_id <> $2
            ORDER BY article_id, published_at DESC
         )
         SELECT slug, published_at, manifest_json
           FROM latest
          ORDER BY published_at DESC
          LIMIT 4`,
        [productId, row.article_id],
      );
      const coverSlugs = [
        typeof row.manifest_json?.coverMediaSlug === 'string'
          ? row.manifest_json.coverMediaSlug
          : '',
        ...relRes.rows.map((r) =>
          typeof r.manifest_json?.coverMediaSlug === 'string' ? r.manifest_json.coverMediaSlug : '',
        ),
      ].filter((s) => s.length > 0);
      const coverMap = await resolveCoverMediaMap(client, productId, coverSlugs);
      await client.query('COMMIT');

      const mainCoverSlug =
        typeof row.manifest_json?.coverMediaSlug === 'string'
          ? row.manifest_json.coverMediaSlug
          : null;

      return publicJsonResponse({
        manifestId: row.id,
        productId,
        slug: row.slug,
        publishedAt: row.published_at.toISOString(),
        article: row.manifest_json,
        coverMedia: mainCoverSlug ? (coverMap.get(mainCoverSlug) ?? null) : null,
        related: relRes.rows.map((r) => {
          const relCoverSlug =
            typeof r.manifest_json?.coverMediaSlug === 'string'
              ? r.manifest_json.coverMediaSlug
              : null;
          return {
            slug: r.slug,
            title: String(r.manifest_json?.title ?? ''),
            category: String(r.manifest_json?.category ?? 'Geral'),
            seoDescription: String(r.manifest_json?.seoDescription ?? ''),
            coverMediaSlug: relCoverSlug,
            coverMedia: relCoverSlug ? (coverMap.get(relCoverSlug) ?? null) : null,
            coverAlt: String(r.manifest_json?.coverAlt ?? ''),
            readingTimeMinutes:
              typeof r.manifest_json?.readingTimeMinutes === 'number'
                ? r.manifest_json.readingTimeMinutes
                : 5,
            publishedAt: r.published_at.toISOString(),
          };
        }),
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleCancelSchedule(
  request: Request,
  env: PainelEnv,
  url: URL,
  scheduleId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(scheduleId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query<{ article_id: string }>(
        `UPDATE editorial_schedules
            SET status = 'canceled', last_error = 'Cancelado manualmente no painel.'
          WHERE id = $1 AND status = 'scheduled'
          RETURNING article_id`,
        [scheduleId],
      );
      const row = res.rows[0];
      if (!row) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Agendamento não encontrado ou já em execução.' }, 404);
      }
      await client.query(`UPDATE editorial_articles SET status = 'approved' WHERE id = $1`, [
        row.article_id,
      ]);
      await writeAudit(client, {
        productId: 'painel',
        actorId: auth.admin.userId,
        action: 'cancel_schedule',
        targetType: 'schedule',
        targetId: scheduleId,
        outcome: 'allowed',
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleListMedia(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  const productParam = (url.searchParams.get('product') ?? 'tic').trim();
  const productId = VALID_PRODUCTS.has(productParam) ? productParam : 'tic';

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'viewer');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query(
        `SELECT id, product_id, slug, variant, format, r2_key, mime_type, width, height, bytes,
                alt_text, rights_note, created_at
           FROM media_assets
          WHERE product_id = $1
          ORDER BY created_at DESC`,
        [productId],
      );
      await client.query('COMMIT');
      return jsonResponse({ assets: res.rows });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleUploadMedia(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;

  const body = await readJsonBody(request, 4_000_000);
  if (!body) return jsonResponse({ error: 'Corpo JSON inválido.' }, 400);

  const productId = typeof body.productId === 'string' ? body.productId.trim() : 'tic';
  const slug = normalizeSlug(typeof body.slug === 'string' ? body.slug : '');
  const format = typeof body.format === 'string' ? body.format.trim().toLowerCase() : '';
  const variant = typeof body.variant === 'string' ? body.variant.trim() : 'cover-1600';
  const altText = typeof body.altText === 'string' ? body.altText.trim() : '';
  const rightsNote =
    typeof body.rightsNote === 'string' && body.rightsNote.trim()
      ? body.rightsNote.trim()
      : 'Imagem original enviada pelo painel satortenet.';
  const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';

  if (
    !VALID_PRODUCTS.has(productId) ||
    slug.length < 3 ||
    !VALID_MEDIA_FORMATS.has(format) ||
    !VALID_MEDIA_VARIANTS.has(variant) ||
    altText.length < 5 ||
    !dataBase64
  ) {
    return jsonResponse({ error: 'Dados de mídia inválidos.' }, 400);
  }

  let bytes: Uint8Array;
  try {
    bytes = base64ToUint8Array(dataBase64);
  } catch {
    return jsonResponse({ error: 'Arquivo codificado inválido.' }, 400);
  }
  const maxBytesForVariant =
    variant === 'cover-1600' ? MAX_COVER_MEDIA_BYTES : MAX_CARD_MEDIA_BYTES;
  if (bytes.byteLength === 0 || bytes.byteLength > maxBytesForVariant) {
    return jsonResponse(
      {
        error: `A variante ${variant} deve estar comprimida e ter no máximo ${Math.round(maxBytesForVariant / 1000)} KB.`,
      },
      400,
    );
  }
  if (!hasValidMediaMagicBytes(bytes, format as 'avif' | 'webp')) {
    return jsonResponse(
      { error: `O conteúdo binário enviado não corresponde ao formato ${format.toUpperCase()}.` },
      400,
    );
  }

  const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
  const sha256 = Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const shortHash = sha256.slice(0, 12);
  const r2Key = `${productId}/${slug}/${variant}-${shortHash}.${format}`;
  const mimeType = format === 'avif' ? 'image/avif' : 'image/webp';
  const width = variant === 'cover-1600' ? 1600 : 800;
  const height = variant === 'cover-1600' ? 900 : 450;

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'editor');
    if (auth.error) return auth.error;

    await env.MEDIA_BUCKET.put(r2Key, bytes, {
      httpMetadata: {
        contentType: mimeType,
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });

    await client.query('BEGIN');
    let previousR2Key: string | null = null;
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const prevRes = await client.query<{ r2_key: string }>(
        `SELECT r2_key FROM media_assets
          WHERE product_id = $1 AND slug = $2 AND variant = $3 AND format = $4
          LIMIT 1`,
        [productId, slug, variant, format],
      );
      previousR2Key = prevRes.rows[0]?.r2_key ?? null;

      const res = await client.query<{ id: string }>(
        `INSERT INTO media_assets (
           product_id, slug, variant, format, r2_key, mime_type, width, height, bytes, sha256,
           alt_text, rights_note
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (product_id, slug, variant, format)
         DO UPDATE SET r2_key = EXCLUDED.r2_key, bytes = EXCLUDED.bytes, sha256 = EXCLUDED.sha256,
                       alt_text = EXCLUDED.alt_text, rights_note = EXCLUDED.rights_note
         RETURNING id`,
        [
          productId,
          slug,
          variant,
          format,
          r2Key,
          mimeType,
          width,
          height,
          bytes.byteLength,
          sha256,
          altText,
          rightsNote,
        ],
      );
      await writeAudit(client, {
        productId,
        actorId: auth.admin.userId,
        action: 'upload_media',
        targetType: 'media_asset',
        targetId: res.rows[0]?.id ?? null,
        outcome: 'allowed',
        metadata: {
          r2Key,
          bytes: bytes.byteLength,
          replacedR2Key: previousR2Key && previousR2Key !== r2Key ? previousR2Key : null,
        },
      });
      await client.query('COMMIT');
      if (previousR2Key && previousR2Key !== r2Key) {
        await env.MEDIA_BUCKET.delete(previousR2Key).catch(() => {});
      }
      return jsonResponse({ ok: true, id: res.rows[0]?.id, r2Key, bytes: bytes.byteLength }, 201);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleMediaProxy(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'viewer');
    if (auth.error) return auth.error;

    const key = decodeURIComponent(url.pathname.slice('/media/'.length));
    if (!key || key.includes('..') || key.startsWith('/')) {
      return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
    }
    const obj = await env.MEDIA_BUCKET.get(key);
    if (!obj) {
      return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
    }
    return new Response(obj.body, {
      status: 200,
      headers: {
        'Content-Type': obj.httpMetadata?.contentType ?? 'application/octet-stream',
        ...SECURITY_HEADERS,
      },
    });
  });
}

async function handleListRatings(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  const productParam = (url.searchParams.get('product') ?? 'tic').trim();
  const productId = VALID_PRODUCTS.has(productParam) ? productParam : 'tic';

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'viewer');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query(
        `SELECT id, product_id, tool_id, value, comment, status, created_at
           FROM tool_ratings
          WHERE product_id = $1
          ORDER BY created_at DESC
          LIMIT 100`,
        [productId],
      );
      await client.query('COMMIT');
      return jsonResponse({ ratings: res.rows });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleModerateRating(
  request: Request,
  env: PainelEnv,
  url: URL,
  ratingId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(ratingId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  const body = await readJsonBody(request);
  const nextStatus = body?.status === 'removed_policy' ? 'removed_policy' : 'active';

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query<{ product_id: string }>(
        `UPDATE tool_ratings SET status = $1 WHERE id = $2 RETURNING product_id`,
        [nextStatus, ratingId],
      );
      const row = res.rows[0];
      if (!row) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Avaliação não encontrada.' }, 404);
      }
      await writeAudit(client, {
        productId: row.product_id,
        actorId: auth.admin.userId,
        action: 'moderate_rating',
        targetType: 'tool_rating',
        targetId: ratingId,
        outcome: 'allowed',
        metadata: { nextStatus },
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true, status: nextStatus });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleListMcpTokens(request: Request, env: PainelEnv): Promise<Response> {
  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query(
        `SELECT t.id, t.label, t.scopes, t.allowed_products, t.expires_at, t.revoked_at,
                t.last_used_at, t.created_at, c.name AS client_name
           FROM editorial_oauth_tokens t
           JOIN editorial_oauth_clients c ON c.id = t.client_id
          ORDER BY t.created_at DESC`,
      );
      await client.query('COMMIT');
      return jsonResponse({ tokens: res.rows });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleCreateMcpToken(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;

  const body = await readJsonBody(request);
  const label = typeof body?.label === 'string' ? body.label.trim() : '';
  const clientName =
    typeof body?.clientName === 'string' && body.clientName.trim()
      ? body.clientName.trim()
      : 'Cliente MCP';
  const rawScopes = Array.isArray(body?.scopes) ? body.scopes : [];
  const scopes = rawScopes.filter(
    (s): s is string =>
      typeof s === 'string' && (MCP_ALLOWED_SCOPES as readonly string[]).includes(s),
  );
  const rawProducts = Array.isArray(body?.allowedProducts) ? body.allowedProducts : ['tic'];
  const allowedProducts = rawProducts.filter(
    (p): p is string => typeof p === 'string' && VALID_PRODUCTS.has(p),
  );
  const ttlDays =
    typeof body?.ttlDays === 'number' &&
    Number.isInteger(body.ttlDays) &&
    body.ttlDays >= 1 &&
    body.ttlDays <= 365
      ? body.ttlDays
      : 30;

  if (label.length < 2 || scopes.length === 0 || allowedProducts.length === 0) {
    return jsonResponse({ error: 'Informe rótulo, escopos e produtos válidos.' }, 400);
  }

  const rawToken = `st_mcp_${generateOpaqueToken(32)}`;
  const tokenHash = await hashOpaqueToken(rawToken);
  const expiresAtIso = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000).toISOString();

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const cliRes = await client.query<{ id: string }>(
        `INSERT INTO editorial_oauth_clients (name, allowed_products, allowed_scopes, status, created_by)
         VALUES ($1, $2::text[], $3::text[], 'active', $4)
         RETURNING id`,
        [clientName, allowedProducts, scopes, auth.admin.userId],
      );
      const clientId = cliRes.rows[0]?.id;
      const tokRes = await client.query<{ id: string }>(
        `INSERT INTO editorial_oauth_tokens (
           client_id, label, token_hash, scopes, allowed_products, expires_at, created_by
         ) VALUES ($1, $2, $3, $4::text[], $5::text[], $6, $7)
         RETURNING id`,
        [clientId, label, tokenHash, scopes, allowedProducts, expiresAtIso, auth.admin.userId],
      );
      await writeAudit(client, {
        productId: 'painel',
        actorId: auth.admin.userId,
        action: 'create_mcp_token',
        targetType: 'oauth_token',
        targetId: tokRes.rows[0]?.id ?? null,
        outcome: 'allowed',
        metadata: { label, scopes, allowedProducts, ttlDays },
      });
      await client.query('COMMIT');
      return jsonResponse(
        {
          id: tokRes.rows[0]?.id,
          label,
          tokenOnce: rawToken,
          scopes,
          allowedProducts,
          expiresAt: expiresAtIso,
        },
        201,
      );
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleRevokeMcpToken(
  request: Request,
  env: PainelEnv,
  url: URL,
  tokenId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(tokenId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query(
        `UPDATE editorial_oauth_tokens SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL`,
        [tokenId],
      );
      if (res.rowCount === 0) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Token não encontrado ou já revogado.' }, 404);
      }
      await writeAudit(client, {
        productId: 'painel',
        actorId: auth.admin.userId,
        action: 'revoke_mcp_token',
        targetType: 'oauth_token',
        targetId: tokenId,
        outcome: 'allowed',
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleListAudit(request: Request, env: PainelEnv): Promise<Response> {
  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'viewer');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query(
        `SELECT id, product_id, actor_type, actor_id, action, target_type, target_id,
                outcome, metadata, created_at
           FROM editorial_audit_logs
          ORDER BY created_at DESC
          LIMIT 100`,
      );
      await client.query('COMMIT');
      return jsonResponse({ logs: res.rows });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleListUsers(request: Request, env: PainelEnv, url: URL): Promise<Response> {
  const queryText = (url.searchParams.get('q') ?? '').trim().toLowerCase();
  const statusFilter = (url.searchParams.get('status') ?? 'all').trim();
  const rawLimit = Number(url.searchParams.get('limit') ?? '50');
  const rawOffset = Number(url.searchParams.get('offset') ?? '0');
  const limit = Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 100 ? rawLimit : 50;
  const offset = Number.isInteger(rawOffset) && rawOffset >= 0 ? rawOffset : 0;

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'viewer');
    if (auth.error) return auth.error;

    const conditions: string[] = ['u.deleted_at IS NULL'];
    const params: unknown[] = [];

    if (queryText) {
      params.push(`%${queryText}%`);
      conditions.push(
        `(lower(u.email) LIKE $${params.length} OR lower(u.display_name) LIKE $${params.length})`,
      );
    }
    if (statusFilter === 'active') {
      conditions.push(`u.status = 'active'`);
    } else if (statusFilter === 'blocked') {
      conditions.push(`u.status = 'blocked'`);
    } else if (statusFilter === 'unverified') {
      conditions.push(`u.email_verified = false`);
    }

    const whereSql = conditions.join(' AND ');
    const summaryRes = await client.query<{
      total_users: number;
      verified_users: number;
      unverified_users: number;
      blocked_users: number;
      new_users_7d: number;
      new_users_30d: number;
      active_sessions_total: number;
    }>(
      `SELECT
         COUNT(*)::int AS total_users,
         COUNT(*) FILTER (WHERE email_verified = true)::int AS verified_users,
         COUNT(*) FILTER (WHERE email_verified = false)::int AS unverified_users,
         COUNT(*) FILTER (WHERE status = 'blocked')::int AS blocked_users,
         COUNT(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS new_users_7d,
         COUNT(*) FILTER (WHERE created_at > now() - interval '30 days')::int AS new_users_30d,
         (SELECT COUNT(*)::int FROM product_sessions WHERE revoked_at IS NULL AND expires_at > now()) AS active_sessions_total
       FROM users
       WHERE deleted_at IS NULL`,
    );

    const countRes = await client.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM users u WHERE ${whereSql}`,
      params,
    );
    const listParams = [...params, limit, offset];
    const usersRes = await client.query(
      `SELECT u.id, u.email, u.display_name, u.email_verified, u.status,
              u.blocked_at, u.blocked_reason, u.created_at, u.last_login_at,
              r.role AS admin_role,
              COALESCE((
                SELECT COUNT(*)::int FROM product_sessions s
                 WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > now()
              ), 0) AS active_sessions_count,
              COALESCE((
                SELECT array_agg(DISTINCT s.product_id) FROM product_sessions s
                 WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > now()
              ), ARRAY[]::text[]) AS active_products,
              COALESCE((
                SELECT COUNT(*)::int FROM personal_activities a
                 WHERE a.user_id = u.id AND a.deleted_at IS NULL
              ), 0) AS saved_activities_count,
              COALESCE((
                SELECT array_agg(DISTINCT e.product_id) FROM user_app_entitlements e
                 WHERE e.user_id = u.id
                   AND e.status = 'active'
                   AND (e.expires_at IS NULL OR e.expires_at > now())
              ), ARRAY[]::text[]) AS active_entitlements,
              COALESCE((
                SELECT jsonb_agg(
                  jsonb_build_object(
                    'product_id', e.product_id,
                    'status', e.status,
                    'provider', e.provider,
                    'expires_at', e.expires_at
                  )
                  ORDER BY e.product_id
                )
                  FROM user_app_entitlements e
                 WHERE e.user_id = u.id
              ), '[]'::jsonb) AS entitlements_detail
         FROM users u
         LEFT JOIN editorial_admin_roles r ON r.user_id = u.id AND r.status = 'active'
        WHERE ${whereSql}
        ORDER BY u.created_at DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      listParams,
    );

    const s = summaryRes.rows[0];
    return jsonResponse({
      summary: {
        totalUsers: s?.total_users ?? 0,
        verifiedUsers: s?.verified_users ?? 0,
        unverifiedUsers: s?.unverified_users ?? 0,
        blockedUsers: s?.blocked_users ?? 0,
        newUsers7d: s?.new_users_7d ?? 0,
        newUsers30d: s?.new_users_30d ?? 0,
        activeSessionsTotal: s?.active_sessions_total ?? 0,
      },
      total: countRes.rows[0]?.total ?? 0,
      limit,
      offset,
      users: usersRes.rows,
    });
  });
}

async function handleBlockUser(
  request: Request,
  env: PainelEnv,
  url: URL,
  targetUserId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(targetUserId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  const body = await readJsonBody(request);
  const reasonRaw = typeof body?.reason === 'string' ? body.reason.trim() : '';
  const reason = reasonRaw.slice(0, 500) || null;

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    if (auth.admin.userId === targetUserId) {
      return jsonResponse({ error: 'Você não pode bloquear sua própria conta.' }, 400);
    }

    await client.query('BEGIN');
    try {
      const targetRes = await client.query<{
        id: string;
        email: string;
        admin_role: string | null;
      }>(
        `SELECT u.id, u.email, r.role AS admin_role
           FROM users u
           LEFT JOIN editorial_admin_roles r ON r.user_id = u.id AND r.status = 'active'
          WHERE u.id = $1 AND u.deleted_at IS NULL
          LIMIT 1`,
        [targetUserId],
      );
      const target = targetRes.rows[0];
      if (!target) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Usuário não encontrado.' }, 404);
      }
      if (target.admin_role === 'owner') {
        await client.query('ROLLBACK');
        return jsonResponse(
          { error: 'Não é permitido bloquear outra conta com papel owner ativo.' },
          403,
        );
      }

      await client.query(
        `UPDATE users
            SET status = 'blocked', blocked_at = now(), blocked_reason = $2, blocked_by = $3, updated_at = now()
          WHERE id = $1`,
        [targetUserId, reason, auth.admin.userId],
      );
      const sessRes = await client.query(
        `UPDATE product_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
        [targetUserId],
      );
      await client.query(
        `UPDATE email_otp_tokens SET consumed_at = now() WHERE user_id = $1 AND consumed_at IS NULL`,
        [targetUserId],
      );
      await client.query(
        `UPDATE sso_authorization_codes SET consumed_at = now() WHERE user_id = $1 AND consumed_at IS NULL`,
        [targetUserId],
      );
      await client.query('SET LOCAL ROLE satortenet_app');
      await writeAudit(client, {
        productId: 'painel',
        actorId: auth.admin.userId,
        action: 'block_user',
        targetType: 'user',
        targetId: targetUserId,
        outcome: 'allowed',
        metadata: { reason, revokedSessions: sessRes.rowCount ?? 0 },
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true, status: 'blocked', revokedSessions: sessRes.rowCount ?? 0 });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleUnblockUser(
  request: Request,
  env: PainelEnv,
  url: URL,
  targetUserId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(targetUserId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      const res = await client.query<{ id: string }>(
        `UPDATE users
            SET status = 'active', blocked_at = NULL, blocked_reason = NULL, blocked_by = NULL, updated_at = now()
          WHERE id = $1 AND deleted_at IS NULL
          RETURNING id`,
        [targetUserId],
      );
      if (!res.rows[0]) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Usuário não encontrado.' }, 404);
      }
      await client.query('SET LOCAL ROLE satortenet_app');
      await writeAudit(client, {
        productId: 'painel',
        actorId: auth.admin.userId,
        action: 'unblock_user',
        targetType: 'user',
        targetId: targetUserId,
        outcome: 'allowed',
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true, status: 'active' });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleRevokeUserSessions(
  request: Request,
  env: PainelEnv,
  url: URL,
  targetUserId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(targetUserId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      const res = await client.query(
        `UPDATE product_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
        [targetUserId],
      );
      await client.query('SET LOCAL ROLE satortenet_app');
      await writeAudit(client, {
        productId: 'painel',
        actorId: auth.admin.userId,
        action: 'revoke_user_sessions',
        targetType: 'user',
        targetId: targetUserId,
        outcome: 'allowed',
        metadata: { revokedSessions: res.rowCount ?? 0 },
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true, revokedSessions: res.rowCount ?? 0 });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

const VALID_ENTITLEMENT_PRODUCTS = new Set<string>(ENTITLEMENT_PRODUCT_IDS);

async function handleGrantUserEntitlement(
  request: Request,
  env: PainelEnv,
  url: URL,
  targetUserId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(targetUserId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  const body = await readJsonBody(request);
  const productId =
    typeof body?.productId === 'string' ? body.productId.trim().toLowerCase() : 'myfitpenpal';
  if (!VALID_ENTITLEMENT_PRODUCTS.has(productId)) {
    return jsonResponse({ error: 'Produto inválido para licença.' }, 400);
  }
  const rawDays = body?.expiresInDays;
  let expiresAtIso: string | null = null;
  if (rawDays !== undefined && rawDays !== null) {
    const parsedDays = Number(rawDays);
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 3650) {
      return jsonResponse({ error: 'Validade em dias inválida (1 a 3650).' }, 400);
    }
    expiresAtIso = new Date(Date.now() + parsedDays * 86_400_000).toISOString();
  }

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      const userCheck = await client.query<{ id: string }>(
        `SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
        [targetUserId],
      );
      if (!userCheck.rows[0]) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Usuário não encontrado.' }, 404);
      }

      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [targetUserId]);
      await client.query(
        `INSERT INTO user_app_entitlements (
           user_id, product_id, provider, status, granted_at, expires_at,
           revoked_at, revoked_reason, granted_by_admin_id
         ) VALUES ($1, $2, 'manual', 'active', now(), $4::timestamptz, NULL, NULL, $3)
         ON CONFLICT (user_id, product_id) DO UPDATE SET
           provider = 'manual',
           status = 'active',
           granted_at = now(),
           expires_at = EXCLUDED.expires_at,
           revoked_at = NULL,
           revoked_reason = NULL,
           granted_by_admin_id = EXCLUDED.granted_by_admin_id,
           updated_at = now()`,
        [targetUserId, productId, auth.admin.userId, expiresAtIso],
      );
      await writeAudit(client, {
        productId: 'painel',
        actorId: auth.admin.userId,
        action: 'grant_entitlement',
        targetType: 'user_entitlement',
        targetId: `${targetUserId}:${productId}`,
        outcome: 'allowed',
        metadata: { productId, provider: 'manual', expiresAt: expiresAtIso },
      });
      await client.query('COMMIT');
      return jsonResponse({ ok: true, productId, status: 'active', expiresAt: expiresAtIso });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleRevokeUserEntitlement(
  request: Request,
  env: PainelEnv,
  url: URL,
  targetUserId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(targetUserId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  const body = await readJsonBody(request);
  const productId =
    typeof body?.productId === 'string' ? body.productId.trim().toLowerCase() : 'myfitpenpal';
  if (!VALID_ENTITLEMENT_PRODUCTS.has(productId)) {
    return jsonResponse({ error: 'Produto inválido para licença.' }, 400);
  }

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'owner');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [targetUserId]);
      await client.query(
        `UPDATE user_app_entitlements
            SET status = 'revoked', revoked_at = now(), revoked_reason = 'admin_revoked', updated_at = now()
          WHERE user_id = $1 AND product_id = $2`,
        [targetUserId, productId],
      );
      const sessRes = await client.query(
        `UPDATE product_sessions
            SET revoked_at = now()
          WHERE user_id = $1 AND product_id = $2 AND revoked_at IS NULL`,
        [targetUserId, productId],
      );
      await writeAudit(client, {
        productId: 'painel',
        actorId: auth.admin.userId,
        action: 'revoke_entitlement',
        targetType: 'user_entitlement',
        targetId: `${targetUserId}:${productId}`,
        outcome: 'allowed',
        metadata: { productId, revokedSessions: sessRes.rowCount ?? 0 },
      });
      await client.query('COMMIT');
      return jsonResponse({
        ok: true,
        productId,
        status: 'revoked',
        revokedSessions: sessRes.rowCount ?? 0,
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleDeleteMedia(
  request: Request,
  env: PainelEnv,
  url: URL,
  mediaId: string,
): Promise<Response> {
  const csrfError = assertCsrf(request, env, url);
  if (csrfError) return csrfError;
  if (!UUID_PATTERN.test(mediaId)) return jsonResponse({ error: 'ID inválido.' }, 400);

  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'editor');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query<{ id: string; product_id: string; r2_key: string }>(
        `DELETE FROM media_assets WHERE id = $1 RETURNING id, product_id, r2_key`,
        [mediaId],
      );
      const row = res.rows[0];
      if (!row) {
        await client.query('ROLLBACK');
        return jsonResponse({ error: 'Mídia não encontrada.' }, 404);
      }
      await writeAudit(client, {
        productId: row.product_id,
        actorId: auth.admin.userId,
        action: 'delete_media',
        targetType: 'media_asset',
        targetId: row.id,
        outcome: 'allowed',
        metadata: { r2Key: row.r2_key },
      });
      await client.query('COMMIT');
      await env.MEDIA_BUCKET.delete(row.r2_key).catch(() => {});
      return jsonResponse({ ok: true, id: row.id, r2Key: row.r2_key });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

async function handleListWebhooks(request: Request, env: PainelEnv): Promise<Response> {
  return withDbClient(env, async (client) => {
    const auth = await requireAdmin(client, request, env, 'viewer');
    if (auth.error) return auth.error;

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE satortenet_app');
      const res = await client.query(
        `SELECT id, provider, event_type, order_id, subscription_id, customer_email,
                signature_valid, outcome, processed_at
           FROM webhook_events
          ORDER BY processed_at DESC
          LIMIT 50`,
      );
      await client.query('COMMIT');
      return jsonResponse({ webhooks: res.rows });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  });
}

export default {
  async fetch(request: Request, env: PainelEnv): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const { method } = request;

    if (pathname === '/api/v1/health' && method === 'GET') {
      return handleHealth(env);
    }
    if (pathname === '/api/v1/admin/session' && method === 'GET') {
      return withDbClient(env, async (client) => {
        const admin = await authenticateAdmin(client, request, env);
        if (!admin)
          return jsonResponse({ authenticated: false, admin: null, authMode: env.AUTH_MODE });
        return jsonResponse({ authenticated: true, admin, authMode: env.AUTH_MODE });
      });
    }
    if (pathname === '/api/v1/admin/login' && method === 'POST') {
      return handleLogin(request, env, url);
    }
    if (pathname === '/api/v1/admin/logout' && method === 'POST') {
      return handleLogout(request, env, url);
    }
    if (pathname === '/api/v1/admin/overview' && method === 'GET') {
      return handleOverview(request, env, url);
    }
    if (pathname === '/api/v1/admin/articles' && method === 'GET') {
      return handleListArticles(request, env, url);
    }
    if (pathname === '/api/v1/admin/articles' && method === 'POST') {
      return handleCreateArticle(request, env, url);
    }

    const articleDetailMatch = /^\/api\/v1\/admin\/articles\/([^/]+)$/.exec(pathname);
    if (articleDetailMatch && method === 'GET') {
      return handleGetArticle(request, env, articleDetailMatch[1] ?? '');
    }
    const articleRevMatch = /^\/api\/v1\/admin\/articles\/([^/]+)\/revisions$/.exec(pathname);
    if (articleRevMatch && method === 'POST') {
      return handleSaveRevision(request, env, url, articleRevMatch[1] ?? '');
    }
    const submitReviewMatch = /^\/api\/v1\/admin\/articles\/([^/]+)\/submit-review$/.exec(pathname);
    if (submitReviewMatch && method === 'POST') {
      return handleSubmitReview(request, env, url, submitReviewMatch[1] ?? '');
    }
    const approveMatch = /^\/api\/v1\/admin\/articles\/([^/]+)\/approve$/.exec(pathname);
    if (approveMatch && method === 'POST') {
      return handleApproveArticle(request, env, url, approveMatch[1] ?? '');
    }
    const publishMatch = /^\/api\/v1\/admin\/articles\/([^/]+)\/publish$/.exec(pathname);
    if (publishMatch && method === 'POST') {
      return handlePublishArticleNow(request, env, url, publishMatch[1] ?? '');
    }
    const publicListMatch = /^\/api\/v1\/public\/editorial\/([^/]+)\/articles$/.exec(pathname);
    if (publicListMatch && method === 'GET') {
      return handlePublicListArticles(env, url, publicListMatch[1] ?? '');
    }
    const publicDetailMatch = /^\/api\/v1\/public\/editorial\/([^/]+)\/articles\/([^/]+)$/.exec(
      pathname,
    );
    if (publicDetailMatch && method === 'GET') {
      return handlePublicGetArticle(env, publicDetailMatch[1] ?? '', publicDetailMatch[2] ?? '');
    }
    if (pathname.startsWith('/api/v1/public/media/') && (method === 'GET' || method === 'HEAD')) {
      return handlePublicMediaProxy(request, env, url);
    }
    const scheduleMatch = /^\/api\/v1\/admin\/articles\/([^/]+)\/schedule$/.exec(pathname);
    if (scheduleMatch && method === 'POST') {
      return handleScheduleArticle(request, env, url, scheduleMatch[1] ?? '');
    }
    const cancelScheduleMatch = /^\/api\/v1\/admin\/schedules\/([^/]+)\/cancel$/.exec(pathname);
    if (cancelScheduleMatch && method === 'POST') {
      return handleCancelSchedule(request, env, url, cancelScheduleMatch[1] ?? '');
    }

    if (pathname === '/api/v1/admin/media' && method === 'GET') {
      return handleListMedia(request, env, url);
    }
    if (pathname === '/api/v1/admin/media' && method === 'POST') {
      return handleUploadMedia(request, env, url);
    }
    const deleteMediaMatch = /^\/api\/v1\/admin\/media\/([^/]+)$/.exec(pathname);
    if (deleteMediaMatch && method === 'DELETE') {
      return handleDeleteMedia(request, env, url, deleteMediaMatch[1] ?? '');
    }
    if (pathname.startsWith('/media/') && (method === 'GET' || method === 'HEAD')) {
      return handleMediaProxy(request, env, url);
    }

    if (pathname === '/api/v1/admin/ratings' && method === 'GET') {
      return handleListRatings(request, env, url);
    }
    const moderateRatingMatch = /^\/api\/v1\/admin\/ratings\/([^/]+)\/moderate$/.exec(pathname);
    if (moderateRatingMatch && method === 'POST') {
      return handleModerateRating(request, env, url, moderateRatingMatch[1] ?? '');
    }

    if (pathname === '/api/v1/admin/mcp-tokens' && method === 'GET') {
      return handleListMcpTokens(request, env);
    }
    if (pathname === '/api/v1/admin/mcp-tokens' && method === 'POST') {
      return handleCreateMcpToken(request, env, url);
    }
    const revokeTokenMatch = /^\/api\/v1\/admin\/mcp-tokens\/([^/]+)\/revoke$/.exec(pathname);
    if (revokeTokenMatch && method === 'POST') {
      return handleRevokeMcpToken(request, env, url, revokeTokenMatch[1] ?? '');
    }

    if (pathname === '/api/v1/admin/audit' && method === 'GET') {
      return handleListAudit(request, env);
    }
    if (pathname === '/api/v1/admin/users' && method === 'GET') {
      return handleListUsers(request, env, url);
    }
    const blockUserMatch = /^\/api\/v1\/admin\/users\/([^/]+)\/block$/.exec(pathname);
    if (blockUserMatch && method === 'POST') {
      return handleBlockUser(request, env, url, blockUserMatch[1] ?? '');
    }
    const unblockUserMatch = /^\/api\/v1\/admin\/users\/([^/]+)\/unblock$/.exec(pathname);
    if (unblockUserMatch && method === 'POST') {
      return handleUnblockUser(request, env, url, unblockUserMatch[1] ?? '');
    }
    const revokeSessionsMatch = /^\/api\/v1\/admin\/users\/([^/]+)\/revoke-sessions$/.exec(
      pathname,
    );
    if (revokeSessionsMatch && method === 'POST') {
      return handleRevokeUserSessions(request, env, url, revokeSessionsMatch[1] ?? '');
    }
    const grantEntMatch = /^\/api\/v1\/admin\/users\/([^/]+)\/entitlements\/grant$/.exec(pathname);
    if (grantEntMatch && method === 'POST') {
      return handleGrantUserEntitlement(request, env, url, grantEntMatch[1] ?? '');
    }
    const revokeEntMatch = /^\/api\/v1\/admin\/users\/([^/]+)\/entitlements\/revoke$/.exec(
      pathname,
    );
    if (revokeEntMatch && method === 'POST') {
      return handleRevokeUserEntitlement(request, env, url, revokeEntMatch[1] ?? '');
    }
    if (pathname === '/api/v1/admin/webhooks' && method === 'GET') {
      return handleListWebhooks(request, env);
    }
    if (pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Rota administrativa não encontrada.' }, 404);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetResponse);
  },

  async scheduled(
    _controller: ScheduledController,
    env: PainelEnv,
    ctx: ExecutionContext,
  ): Promise<void> {
    ctx.waitUntil(
      runScheduledPublisher(env).then((summary) => {
        console.log(JSON.stringify({ event: 'cron_publisher_done', ...summary }));
      }),
    );
    ctx.waitUntil(
      cleanupExpiredShares(env).then((summary) => {
        console.log(JSON.stringify({ event: 'cron_cleanup_shares_done', ...summary }));
      }),
    );
    ctx.waitUntil(
      cleanupAuthRateLimits(env).then((summary) => {
        console.log(JSON.stringify({ event: 'cron_cleanup_auth_rl_done', ...summary }));
      }),
    );
  },
} satisfies ExportedHandler<PainelEnv>;
