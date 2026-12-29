import type { Client } from 'pg';
import {
  buildClearHostOnlySessionCookie,
  buildHostOnlySessionCookie,
  constantTimeEqual,
  generateOpaqueToken,
  hashOpaqueToken,
  readCookieValue,
  verifyDummyPassword,
  verifyPassword,
  verifyPkceChallenge,
} from '@7venbox/auth-core';
import {
  BLOG_EDITORIAL_PROFILES,
  MCP_ALLOWED_SCOPES,
  type McpScope,
} from '@7venbox/editorial-core';

export const OAUTH_CSRF_COOKIE_NAME = '__Host-mcp_oauth_csrf';
export const OAUTH_CODE_TTL_SECONDS = 300; // 5 minutes
export const OAUTH_ACCESS_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const LIVE_BLOG_PRODUCTS = ['tic', 'myfitpenpal', 'rekfy', 'likify'] as const;

const ALLOWED_OAUTH_HOSTS = new Set<string>([
  'chatgpt.com',
  'chat.openai.com',
  'platform.openai.com',
  'claude.ai',
  'insomnia.rest',
  'mcp.satortenet.com',
]);

const SCOPE_LABELS: Readonly<Record<McpScope, string>> = {
  'editorial:read': 'Ler diretrizes, pautas, artigos, agenda e diagnósticos de SEO',
  'draft:write': 'Criar e atualizar rascunhos (nunca publica diretamente)',
  'draft:submit': 'Enviar rascunhos para fila de revisão humana',
  'schedule:write': 'Agendar, reagendar ou cancelar revisões já aprovadas por humano',
};

const OAUTH_HTML_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'",
};

export function buildOAuthConsentHeaders(redirectUri: string): Readonly<Record<string, string>> {
  const formActionSources = new Set<string>([
    "'self'",
    'https://chatgpt.com',
    'https://chat.openai.com',
    'https://*.openai.com',
    'https://claude.ai',
    'https://*.claude.ai',
  ]);
  try {
    const origin = new URL(redirectUri).origin;
    if (origin && origin !== 'null') {
      formActionSources.add(origin);
    }
  } catch {
    // Fallback to static allowlist if redirectUri cannot be parsed
  }
  return {
    ...OAUTH_HTML_SECURITY_HEADERS,
    'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; form-action ${Array.from(formActionSources).join(' ')}; frame-ancestors 'none'; base-uri 'self'`,
  };
}

const OAUTH_JSON_HEADERS: Readonly<Record<string, string>> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  Pragma: 'no-cache',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
};

function oauthJson(
  payload: unknown,
  status = 200,
  extraHeaders: Readonly<Record<string, string>> = {},
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...OAUTH_JSON_HEADERS, ...extraHeaders },
  });
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function isAllowedOAuthRedirectUri(rawUri: string): boolean {
  const trimmed = rawUri.trim();
  if (!trimmed || trimmed.length > 512 || /[\r\n\t\\]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.username !== '' || parsed.password !== '' || parsed.hash !== '') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (parsed.protocol === 'http:') {
      return hostname === 'localhost' || hostname === '127.0.0.1';
    }
    if (parsed.protocol !== 'https:') {
      return false;
    }
    if (ALLOWED_OAUTH_HOSTS.has(hostname)) {
      return true;
    }
    if (hostname.endsWith('.openai.com') || hostname.endsWith('.claude.ai')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function buildProtectedResourceMetadata(origin: string, resourceUrl: string) {
  return {
    resource: resourceUrl,
    authorization_servers: [origin],
    scopes_supported: [...MCP_ALLOWED_SCOPES],
    bearer_methods_supported: ['header'],
  };
}

export function buildAuthorizationServerMetadata(origin: string) {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/oauth/token`,
    registration_endpoint: `${origin}/oauth/register`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: [...MCP_ALLOWED_SCOPES],
  };
}

export function parseRequestedScopes(rawScope: string | null): readonly McpScope[] {
  if (!rawScope || rawScope.trim() === '') {
    return [...MCP_ALLOWED_SCOPES];
  }
  const allowedSet = new Set<string>(MCP_ALLOWED_SCOPES);
  const parsed = rawScope
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter((s): s is McpScope => allowedSet.has(s));
  return parsed.length > 0 ? Array.from(new Set(parsed)) : [...MCP_ALLOWED_SCOPES];
}

interface OAuthClientRow {
  readonly id: string;
  readonly name: string;
  readonly oauth_client_id: string | null;
  readonly redirect_uris: string[];
  readonly allowed_products: string[];
  readonly allowed_scopes: string[];
  readonly status: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function findActiveClient(client: Client, clientId: string): Promise<OAuthClientRow | null> {
  const res = UUID_PATTERN.test(clientId)
    ? await client.query<OAuthClientRow>(
        `SELECT id, name, oauth_client_id, redirect_uris, allowed_products, allowed_scopes, status
           FROM editorial_oauth_clients
          WHERE (oauth_client_id = $1 OR id = $2::uuid) AND status = 'active'
          LIMIT 1`,
        [clientId, clientId],
      )
    : await client.query<OAuthClientRow>(
        `SELECT id, name, oauth_client_id, redirect_uris, allowed_products, allowed_scopes, status
           FROM editorial_oauth_clients
          WHERE oauth_client_id = $1 AND status = 'active'
          LIMIT 1`,
        [clientId],
      );
  return res.rows[0] ?? null;
}

async function withAppTx<T>(client: Client, fn: () => Promise<T>): Promise<T> {
  await client.query('BEGIN');
  try {
    await client.query('SET LOCAL ROLE satortenet_app');
    const result = await fn();
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

export async function handleOAuthRegister(request: Request, client: Client): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return oauthJson(
        { error: 'invalid_client_metadata', error_description: 'JSON inválido.' },
        400,
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return oauthJson(
      { error: 'invalid_client_metadata', error_description: 'JSON inválido.' },
      400,
    );
  }

  const rawName = typeof body.client_name === 'string' ? body.client_name.trim() : 'Cliente MCP';
  const clientName = rawName.length >= 2 ? rawName.slice(0, 120) : 'Cliente MCP';
  const rawRedirectUris = body.redirect_uris;

  if (
    !Array.isArray(rawRedirectUris) ||
    rawRedirectUris.length === 0 ||
    rawRedirectUris.length > 5
  ) {
    return oauthJson(
      {
        error: 'invalid_redirect_uri',
        error_description: 'Informe de 1 a 5 redirect_uris válidos.',
      },
      400,
    );
  }

  const redirectUris: string[] = [];
  for (const item of rawRedirectUris) {
    if (typeof item !== 'string' || !isAllowedOAuthRedirectUri(item)) {
      return oauthJson(
        {
          error: 'invalid_redirect_uri',
          error_description: `redirect_uri não autorizado: ${String(item).slice(0, 120)}`,
        },
        400,
      );
    }
    redirectUris.push(item.trim());
  }

  const oauthClientId = `mcp_${generateOpaqueToken(16)}`;
  const allowedProducts = [...LIVE_BLOG_PRODUCTS];
  const allowedScopes = [...MCP_ALLOWED_SCOPES];

  await withAppTx(client, async () => {
    await client.query(
      `INSERT INTO editorial_oauth_clients (
         name, oauth_client_id, redirect_uris, is_dynamic,
         allowed_products, allowed_scopes, status, created_by
       ) VALUES ($1, $2, $3::text[], true, $4::text[], $5::text[], 'active', 'oauth:dcr')`,
      [clientName, oauthClientId, redirectUris, allowedProducts, allowedScopes],
    );
  });

  return oauthJson(
    {
      client_id: oauthClientId,
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ['authorization_code'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: allowedScopes.join(' '),
    },
    201,
  );
}

interface ConsentRenderParams {
  readonly clientName: string;
  readonly clientId: string;
  readonly redirectUri: string;
  readonly state: string;
  readonly codeChallenge: string;
  readonly codeChallengeMethod: string;
  readonly csrfToken: string;
  readonly allowedProducts: readonly string[];
  readonly selectedProducts: readonly string[];
  readonly allowedScopes: readonly string[];
  readonly selectedScopes: readonly string[];
  readonly errorMessage?: string;
}

function renderOAuthConsentHtml(params: ConsentRenderParams): string {
  const productChecks = params.allowedProducts
    .map((pid) => {
      const profile = BLOG_EDITORIAL_PROFILES[pid as keyof typeof BLOG_EDITORIAL_PROFILES];
      const title = profile ? profile.blogName : pid;
      const url = profile ? profile.blogUrl : '';
      const checked = params.selectedProducts.includes(pid) ? ' checked' : '';
      return `<label class="opt">
        <input type="checkbox" name="products" value="${escapeHtml(pid)}"${checked} />
        <span><strong>${escapeHtml(title)}</strong>${url ? `<small>${escapeHtml(url)}</small>` : ''}</span>
      </label>`;
    })
    .join('\n');

  const scopeChecks = params.allowedScopes
    .filter((s): s is McpScope => s in SCOPE_LABELS)
    .map((scope) => {
      const checked = params.selectedScopes.includes(scope) ? ' checked' : '';
      return `<label class="opt">
        <input type="checkbox" name="scopes" value="${escapeHtml(scope)}"${checked} />
        <span><strong>${escapeHtml(scope)}</strong><small>${escapeHtml(SCOPE_LABELS[scope])}</small></span>
      </label>`;
    })
    .join('\n');

  const errorBanner = params.errorMessage
    ? `<div class="err" role="alert">${escapeHtml(params.errorMessage)}</div>`
    : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Autorizar MCP Editorial · Satortenet</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f6f8f7;
      color: #111827;
      display: grid;
      place-items: center;
      padding: 20px;
    }
    .card {
      width: 100%;
      max-width: 480px;
      background: #ffffff;
      border: 1px solid #dfe5e2;
      border-radius: 16px;
      padding: 28px;
      box-shadow: 0 8px 30px rgba(17, 24, 39, 0.06);
    }
    .brand {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #176b58;
      margin-bottom: 10px;
    }
    h1 { font-size: 21px; line-height: 1.25; margin: 0 0 8px; }
    .sub { font-size: 14px; color: #4b5563; line-height: 1.5; margin: 0 0 18px; }
    .note {
      background: #eef6f3;
      border: 1px solid #c7e2d8;
      color: #134e40;
      border-radius: 10px;
      padding: 12px 14px;
      font-size: 13px;
      line-height: 1.45;
      margin-bottom: 18px;
    }
    .err {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 13px;
      margin-bottom: 16px;
    }
    fieldset {
      border: 0;
      padding: 0;
      margin: 0 0 16px;
    }
    legend {
      font-size: 13px;
      font-weight: 600;
      color: #1f2937;
      margin-bottom: 8px;
    }
    .field { margin-bottom: 12px; }
    .field label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 5px;
      color: #1f2937;
    }
    .field input {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 14px;
    }
    .opt {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      padding: 8px 10px;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      margin-bottom: 8px;
      cursor: pointer;
    }
    .opt input { margin-top: 3px; }
    .opt span { display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
    .opt small { color: #6b7280; font-size: 12px; }
    button {
      width: 100%;
      border: 0;
      border-radius: 10px;
      background: #176b58;
      color: #ffffff;
      font-size: 15px;
      font-weight: 600;
      padding: 12px 16px;
      cursor: pointer;
    }
    button:active { background: #125647; }
    .meta {
      margin-top: 14px;
      font-size: 12px;
      color: #6b7280;
      text-align: center;
      line-height: 1.4;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="brand">satortenet · mcp editorial</div>
    <h1>Autorizar ${escapeHtml(params.clientName)}</h1>
    <p class="sub">Entre com sua conta administrativa (Owner ou Editor) do Painel Satortenet para conceder acesso escopado ao servidor MCP Editorial.</p>
    <div class="note">
      A IA poderá apenas ler diretrizes, criar rascunhos, diagnosticar SEO e agendar revisões já aprovadas. A aprovação e publicação final continuam exclusivas de humanos no Painel.
    </div>
    ${errorBanner}
    <form method="POST" action="/oauth/authorize">
      <input type="hidden" name="client_id" value="${escapeHtml(params.clientId)}" />
      <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirectUri)}" />
      <input type="hidden" name="state" value="${escapeHtml(params.state)}" />
      <input type="hidden" name="code_challenge" value="${escapeHtml(params.codeChallenge)}" />
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.codeChallengeMethod)}" />
      <input type="hidden" name="csrf_token" value="${escapeHtml(params.csrfToken)}" />

      <div class="field">
        <label for="oauth-email">E-mail administrativo</label>
        <input id="oauth-email" name="email" type="email" required autocomplete="username" />
      </div>
      <div class="field">
        <label for="oauth-password">Senha</label>
        <input id="oauth-password" name="password" type="password" required autocomplete="current-password" />
      </div>

      <fieldset>
        <legend>Blogs autorizados</legend>
        ${productChecks}
      </fieldset>

      <fieldset>
        <legend>Permissões (escopos)</legend>
        ${scopeChecks}
      </fieldset>

      <button type="submit">Autorizar conexão MCP</button>
    </form>
    <p class="meta">Destino após autorizar: ${escapeHtml(new URL(params.redirectUri).origin)}</p>
  </main>
</body>
</html>`;
}

function renderOAuthErrorHtml(message: string): string {
  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Erro OAuth · Satortenet</title>
<style>body{font-family:sans-serif;background:#f6f8f7;color:#111827;display:grid;place-items:center;min-height:100vh;padding:20px;margin:0}main{max-width:440px;background:#fff;border:1px solid #dfe5e2;border-radius:14px;padding:24px}h1{font-size:19px;margin:0 0 10px}p{font-size:14px;color:#4b5563;line-height:1.5;margin:0}</style></head>
<body><main><h1>Solicitação OAuth inválida</h1><p>${escapeHtml(message)}</p></main></body></html>`;
}

export async function handleOAuthAuthorizeGet(
  _request: Request,
  client: Client,
  url: URL,
): Promise<Response> {
  const responseType = url.searchParams.get('response_type') ?? '';
  const clientId = (url.searchParams.get('client_id') ?? '').trim();
  const redirectUri = (url.searchParams.get('redirect_uri') ?? '').trim();
  const state = (url.searchParams.get('state') ?? '').trim();
  const codeChallenge = (url.searchParams.get('code_challenge') ?? '').trim();
  const codeChallengeMethod = (url.searchParams.get('code_challenge_method') ?? '').trim();
  const requestedScopes = parseRequestedScopes(url.searchParams.get('scope'));

  if (responseType !== 'code') {
    return new Response(renderOAuthErrorHtml('response_type deve ser "code".'), {
      status: 400,
      headers: OAUTH_HTML_SECURITY_HEADERS,
    });
  }
  if (!clientId || !redirectUri || !isAllowedOAuthRedirectUri(redirectUri)) {
    return new Response(renderOAuthErrorHtml('client_id ou redirect_uri inválido.'), {
      status: 400,
      headers: OAUTH_HTML_SECURITY_HEADERS,
    });
  }
  if (codeChallengeMethod !== 'S256' || codeChallenge.length < 43 || codeChallenge.length > 128) {
    return new Response(renderOAuthErrorHtml('PKCE S256 obrigatório (code_challenge inválido).'), {
      status: 400,
      headers: OAUTH_HTML_SECURITY_HEADERS,
    });
  }

  const oauthClient = await withAppTx(client, () => findActiveClient(client, clientId));
  if (!oauthClient || !oauthClient.redirect_uris.includes(redirectUri)) {
    return new Response(
      renderOAuthErrorHtml(
        'Cliente MCP não encontrado ou redirect_uri não corresponde ao registro.',
      ),
      { status: 400, headers: OAUTH_HTML_SECURITY_HEADERS },
    );
  }

  const csrfToken = generateOpaqueToken(24);
  const html = renderOAuthConsentHtml({
    clientName: oauthClient.name,
    clientId,
    redirectUri,
    state,
    codeChallenge,
    codeChallengeMethod,
    csrfToken,
    allowedProducts: oauthClient.allowed_products,
    selectedProducts: oauthClient.allowed_products,
    allowedScopes: oauthClient.allowed_scopes,
    selectedScopes: requestedScopes.filter((s) => oauthClient.allowed_scopes.includes(s)),
  });

  return new Response(html, {
    status: 200,
    headers: {
      ...buildOAuthConsentHeaders(redirectUri),
      'Set-Cookie': buildHostOnlySessionCookie(csrfToken, 600, OAUTH_CSRF_COOKIE_NAME),
    },
  });
}

export async function handleOAuthAuthorizePost(
  request: Request,
  client: Client,
): Promise<Response> {
  const form = await request.formData();
  const clientId = String(form.get('client_id') ?? '').trim();
  const redirectUri = String(form.get('redirect_uri') ?? '').trim();
  const state = String(form.get('state') ?? '').trim();
  const codeChallenge = String(form.get('code_challenge') ?? '').trim();
  const codeChallengeMethod = String(form.get('code_challenge_method') ?? '').trim();
  const csrfToken = String(form.get('csrf_token') ?? '').trim();
  const email = String(form.get('email') ?? '')
    .trim()
    .toLowerCase();
  const password = String(form.get('password') ?? '');
  const selectedProductsRaw = form.getAll('products').map((v) => String(v).trim());
  const selectedScopesRaw = form.getAll('scopes').map((v) => String(v).trim());

  const csrfCookie = readCookieValue(request.headers.get('Cookie'), OAUTH_CSRF_COOKIE_NAME) ?? '';
  if (!csrfToken || !csrfCookie || !constantTimeEqual(csrfToken, csrfCookie)) {
    return new Response(
      renderOAuthErrorHtml('Sessão de autorização expirada (CSRF). Reabra o fluxo de conexão.'),
      { status: 403, headers: OAUTH_HTML_SECURITY_HEADERS },
    );
  }

  if (
    !clientId ||
    !redirectUri ||
    !isAllowedOAuthRedirectUri(redirectUri) ||
    codeChallengeMethod !== 'S256' ||
    codeChallenge.length < 43 ||
    codeChallenge.length > 128
  ) {
    return new Response(renderOAuthErrorHtml('Parâmetros OAuth/PKCE inválidos.'), {
      status: 400,
      headers: OAUTH_HTML_SECURITY_HEADERS,
    });
  }

  const authResult = await withAppTx(client, async () => {
    const oauthClient = await findActiveClient(client, clientId);
    if (!oauthClient || !oauthClient.redirect_uris.includes(redirectUri)) {
      return { status: 'invalid_client' as const };
    }

    await client.query('RESET ROLE');

    const userRes = await client.query<{
      id: string;
      email: string;
      password_hash: string;
      role: string;
    }>(
      `SELECT u.id, u.email, c.password_hash, r.role
         FROM users u
         JOIN user_credentials c ON c.user_id = u.id
         JOIN editorial_admin_roles r ON r.user_id = u.id
        WHERE lower(u.email) = lower($1)
          AND r.status = 'active'
          AND u.deleted_at IS NULL
          AND u.status = 'active'
          AND r.role IN ('owner', 'editor')
        LIMIT 1`,
      [email],
    );
    const adminUser = userRes.rows[0];
    let passwordOk = false;
    if (adminUser) {
      passwordOk = await verifyPassword(password, adminUser.password_hash);
    } else {
      await verifyDummyPassword(password);
    }

    await client.query('SET LOCAL ROLE satortenet_app');

    if (!adminUser || !passwordOk) {
      return { status: 'invalid_credentials' as const, oauthClient };
    }

    const products = selectedProductsRaw.filter((p) => oauthClient.allowed_products.includes(p));
    const scopes = selectedScopesRaw.filter((s) => oauthClient.allowed_scopes.includes(s));

    if (products.length === 0 || scopes.length === 0) {
      return { status: 'missing_selection' as const, oauthClient };
    }

    const rawCode = generateOpaqueToken(32);
    const codeHash = await hashOpaqueToken(rawCode);
    const expiresAtIso = new Date(Date.now() + OAUTH_CODE_TTL_SECONDS * 1000).toISOString();

    await client.query(
      `INSERT INTO editorial_oauth_codes (
         code_hash, client_id, redirect_uri, code_challenge, code_challenge_method,
         scopes, allowed_products, user_email, expires_at
       ) VALUES ($1, $2, $3, $4, 'S256', $5::text[], $6::text[], $7, $8::timestamptz)`,
      [
        codeHash,
        oauthClient.id,
        redirectUri,
        codeChallenge,
        scopes,
        products,
        adminUser.email,
        expiresAtIso,
      ],
    );

    await client.query(
      `INSERT INTO editorial_audit_logs (
         product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
       ) VALUES ('painel', 'human_admin', $1, 'mcp_oauth_authorize', 'oauth_client', $2, 'allowed', $3::jsonb)`,
      [
        adminUser.email,
        oauthClient.id,
        JSON.stringify({ clientName: oauthClient.name, products, scopes }),
      ],
    );

    return { status: 'ok' as const, rawCode };
  });

  if (authResult.status === 'invalid_client') {
    return new Response(
      renderOAuthErrorHtml('Cliente OAuth não encontrado ou redirect_uri inválido.'),
      {
        status: 400,
        headers: OAUTH_HTML_SECURITY_HEADERS,
      },
    );
  }

  if (authResult.status === 'invalid_credentials' || authResult.status === 'missing_selection') {
    const newCsrf = generateOpaqueToken(24);
    const errMsg =
      authResult.status === 'missing_selection'
        ? 'Selecione pelo menos um blog e uma permissão.'
        : 'Credenciais inválidas ou conta sem permissão administrativa (Owner/Editor).';
    const html = renderOAuthConsentHtml({
      clientName: authResult.oauthClient.name,
      clientId,
      redirectUri,
      state,
      codeChallenge,
      codeChallengeMethod,
      csrfToken: newCsrf,
      allowedProducts: authResult.oauthClient.allowed_products,
      selectedProducts:
        selectedProductsRaw.length > 0
          ? selectedProductsRaw
          : authResult.oauthClient.allowed_products,
      allowedScopes: authResult.oauthClient.allowed_scopes,
      selectedScopes:
        selectedScopesRaw.length > 0 ? selectedScopesRaw : authResult.oauthClient.allowed_scopes,
      errorMessage: errMsg,
    });
    return new Response(html, {
      status: authResult.status === 'missing_selection' ? 400 : 401,
      headers: {
        ...buildOAuthConsentHeaders(redirectUri),
        'Set-Cookie': buildHostOnlySessionCookie(newCsrf, 600, OAUTH_CSRF_COOKIE_NAME),
      },
    });
  }

  const dest = new URL(redirectUri);
  dest.searchParams.set('code', authResult.rawCode);
  if (state) {
    dest.searchParams.set('state', state);
  }
  return new Response(null, {
    status: 302,
    headers: {
      Location: dest.toString(),
      'Cache-Control': 'no-store',
      'Set-Cookie': buildClearHostOnlySessionCookie(OAUTH_CSRF_COOKIE_NAME),
    },
  });
}

async function parseTokenRequestBody(request: Request): Promise<Record<string, string>> {
  const contentType = request.headers.get('Content-Type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      const parsed = (await request.json()) as Record<string, unknown>;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string') out[k] = v.trim();
      }
      return out;
    } catch {
      return {};
    }
  }
  const text = await request.text();
  const params = new URLSearchParams(text);
  const out: Record<string, string> = {};
  for (const [k, v] of params.entries()) {
    out[k] = v.trim();
  }
  return out;
}

export async function handleOAuthToken(request: Request, client: Client): Promise<Response> {
  const body = await parseTokenRequestBody(request);
  const grantType = body.grant_type ?? '';
  const code = body.code ?? '';
  const codeVerifier = body.code_verifier ?? '';
  const clientId = body.client_id ?? '';
  const redirectUri = body.redirect_uri ?? '';

  if (grantType !== 'authorization_code') {
    return oauthJson({ error: 'unsupported_grant_type' }, 400);
  }
  if (!code || code.length < 32 || !codeVerifier || !clientId || !redirectUri) {
    return oauthJson(
      { error: 'invalid_request', error_description: 'Parâmetros de token ausentes.' },
      400,
    );
  }

  const codeHash = await hashOpaqueToken(code);

  const result = await withAppTx(client, async () => {
    // Atomically consume the single-use authorization code
    const consumedRes = await client.query<{
      client_id: string;
      oauth_client_id: string | null;
      client_name: string;
      redirect_uri: string;
      code_challenge: string;
      scopes: string[];
      allowed_products: string[];
      user_email: string;
    }>(
      `UPDATE editorial_oauth_codes c
          SET consumed_at = now()
         FROM editorial_oauth_clients cl
        WHERE c.client_id = cl.id
          AND c.code_hash = $1
          AND c.consumed_at IS NULL
          AND c.expires_at > now()
          AND cl.status = 'active'
        RETURNING c.client_id, cl.oauth_client_id, cl.name AS client_name,
                  c.redirect_uri, c.code_challenge, c.scopes, c.allowed_products, c.user_email`,
      [codeHash],
    );
    const row = consumedRes.rows[0];
    if (!row) {
      return {
        ok: false as const,
        error: 'Código de autorização inválido, expirado ou já utilizado.',
      };
    }

    const clientMatches =
      (row.oauth_client_id !== null && constantTimeEqual(row.oauth_client_id, clientId)) ||
      constantTimeEqual(row.client_id, clientId);
    const redirectMatches = constantTimeEqual(row.redirect_uri, redirectUri);
    const pkceOk = await verifyPkceChallenge(codeVerifier, row.code_challenge);

    if (!clientMatches || !redirectMatches || !pkceOk) {
      // Keep the code consumed to prevent brute-force replay attempts
      await client.query(
        `INSERT INTO editorial_audit_logs (
           product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
         ) VALUES ('painel', 'mcp_client', $1, 'mcp_oauth_token_denied', 'oauth_client', $2, 'denied', $3::jsonb)`,
        [
          row.client_name,
          row.client_id,
          JSON.stringify({ clientMatches, redirectMatches, pkceOk }),
        ],
      );
      return { ok: false as const, error: 'Falha na validação PKCE ou do cliente OAuth.' };
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = await hashOpaqueToken(rawToken);
    const expiresAtIso = new Date(Date.now() + OAUTH_ACCESS_TOKEN_TTL_SECONDS * 1000).toISOString();

    await client.query(
      `INSERT INTO editorial_oauth_tokens (
         client_id, label, token_hash, scopes, allowed_products, expires_at, created_by
       ) VALUES ($1, $2, $3, $4::text[], $5::text[], $6::timestamptz, $7)`,
      [
        row.client_id,
        `OAuth PKCE (${row.client_name})`.slice(0, 120),
        tokenHash,
        row.scopes,
        row.allowed_products,
        expiresAtIso,
        row.user_email,
      ],
    );

    await client.query(
      `INSERT INTO editorial_audit_logs (
         product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
       ) VALUES ('painel', 'mcp_client', $1, 'mcp_oauth_token_issued', 'oauth_client', $2, 'allowed', $3::jsonb)`,
      [
        row.client_name,
        row.client_id,
        JSON.stringify({
          userEmail: row.user_email,
          scopes: row.scopes,
          products: row.allowed_products,
        }),
      ],
    );

    return { ok: true as const, rawToken, scopes: row.scopes };
  });

  if (!result.ok) {
    return oauthJson({ error: 'invalid_grant', error_description: result.error }, 400);
  }

  return oauthJson({
    access_token: result.rawToken,
    token_type: 'Bearer',
    expires_in: OAUTH_ACCESS_TOKEN_TTL_SECONDS,
    scope: result.scopes.join(' '),
  });
}
