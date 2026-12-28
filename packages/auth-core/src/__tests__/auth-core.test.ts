import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AuthDomainError,
  EDITORIAL_PRODUCT_IDS,
  HUB_VISIBLE_PRODUCTS,
  PANEL_VISIBLE_PRODUCTS,
  PRODUCT_REGISTRY,
  assertPersonalActivityOwner,
  getProductById,
  buildClearHostOnlySessionCookie,
  buildHostOnlySessionCookie,
  buildOtpEmailContent,
  buildPurchaseWelcomeEmailContent,
  canConsumeInvite,
  canPerformOrgAction,
  computeEntitlementExpiryIso,
  constantTimeEqual,
  createPkcePair,
  evaluateAuthRateLimit,
  evaluateOtpSendRateLimit,
  evaluateSessionState,
  generateNumericOtpCode,
  generateOpaqueToken,
  hashOpaqueToken,
  hashOtpCode,
  hashPassword,
  hashRateLimitKey,
  isWeakPassword,
  mapKiwifyEventToEntitlementAction,
  parseKiwifyProductMap,
  resolveKiwifyOffer,
  parseAllowedOrigins,
  parseKiwifyWebhookPayload,
  parseTurnstileHostnames,
  readCookieValue,
  sendResendEmail,
  validateCsrfOrigin,
  validateReturnTo,
  verifyDummyPassword,
  verifyKiwifySignature,
  verifyPassword,
  verifyPkceChallenge,
  verifyTurnstileToken,
  type InviteRecord,
  type ProductSession,
  type TenantMembership,
} from '../index.ts';

describe('auth-core security, sessions, RBAC and Neon RLS DDL (ADR-002)', () => {
  const allowedOrigins = ['https://tic.satortenet.com', 'https://conta.satortenet.com'];

  it('creates and verifies PKCE S256 pairs and hashes opaque tokens', async () => {
    const pair = await createPkcePair();
    expect(pair.codeChallengeMethod).toBe('S256');
    expect(await verifyPkceChallenge(pair.codeVerifier, pair.codeChallenge)).toBe(true);
    expect(await verifyPkceChallenge('x'.repeat(43), pair.codeChallenge)).toBe(false);

    const token = generateOpaqueToken(32);
    const hash = await hashOpaqueToken(token);
    expect(hash.length).toBeGreaterThanOrEqual(43);
    expect(hash).not.toBe(token);
  });

  it('prevents open redirects in return_to validation', () => {
    expect(validateReturnTo('/minhas-atividades', allowedOrigins)).toBe('/minhas-atividades');
    expect(
      validateReturnTo('https://tic.satortenet.com/planejador-de-prazos', allowedOrigins),
    ).toBe('https://tic.satortenet.com/planejador-de-prazos');
    expect(validateReturnTo('https://evil.example/phish', allowedOrigins)).toBe('/');
    expect(validateReturnTo('//evil.example/phish', allowedOrigins)).toBe('/');
    expect(validateReturnTo('javascript:alert(1)', allowedOrigins)).toBe('/');
    expect(validateReturnTo('https://tic.satortenet.com\\@evil.example', allowedOrigins)).toBe('/');
  });

  it('builds strict __Host- host-only cookies without Domain attribute', () => {
    const token = generateOpaqueToken(32);
    const cookie = buildHostOnlySessionCookie(token, 3600);
    expect(cookie).toContain('__Host-satortenet_session=');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).not.toMatch(/Domain=/i);

    const clearCookie = buildClearHostOnlySessionCookie();
    expect(clearCookie).toContain('Max-Age=0');
    expect(clearCookie).not.toMatch(/Domain=/i);

    expect(() => buildHostOnlySessionCookie('short', 3600)).toThrow(AuthDomainError);
    expect(() => buildHostOnlySessionCookie(token, 3600, 'satortenet_session')).toThrow(
      AuthDomainError,
    );
  });

  it('validates CSRF origins and Sec-Fetch-Site headers', () => {
    expect(validateCsrfOrigin('https://tic.satortenet.com', allowedOrigins, 'same-origin')).toBe(
      true,
    );
    expect(validateCsrfOrigin('https://evil.example', allowedOrigins, 'same-origin')).toBe(false);
    expect(validateCsrfOrigin('https://tic.satortenet.com', allowedOrigins, 'cross-site')).toBe(
      false,
    );
    expect(validateCsrfOrigin(null, allowedOrigins, 'same-origin')).toBe(false);
  });

  it('evaluates session audience, revocation and expiration strictly', () => {
    const base: ProductSession = {
      id: 'sess-1',
      userId: 'user-1',
      productId: 'tic',
      tokenHash: 'h'.repeat(43),
      issuedAtIso: '2026-12-24T12:00:00Z',
      expiresAtIso: '2026-12-24T14:00:00Z',
      revokedAtIso: null,
    };

    expect(evaluateSessionState(null, 'tic', '2026-12-24T13:00:00Z')).toBe('anonymous');
    expect(evaluateSessionState(base, 'tic', '2026-12-24T13:00:00Z')).toBe('authenticated');
    expect(evaluateSessionState(base, 'festi', '2026-12-24T13:00:00Z')).toBe('wrong_audience');
    expect(evaluateSessionState(base, 'painel', '2026-12-24T13:00:00Z')).toBe('wrong_audience');
    expect(evaluateSessionState(base, 'tic', '2026-12-24T15:00:00Z')).toBe('expired');
    expect(
      evaluateSessionState(
        { ...base, revokedAtIso: '2026-12-24T12:30:00Z' },
        'tic',
        '2026-12-24T13:00:00Z',
      ),
    ).toBe('revoked');
  });

  it('enforces cross-tenant RBAC and personal activity ownership', () => {
    const owner: TenantMembership = {
      orgId: 'org-a',
      userId: 'u1',
      role: 'owner',
      status: 'active',
    };
    const admin: TenantMembership = {
      orgId: 'org-a',
      userId: 'u2',
      role: 'admin',
      status: 'active',
    };
    const member: TenantMembership = {
      orgId: 'org-a',
      userId: 'u3',
      role: 'member',
      status: 'active',
    };
    const revokedAdmin: TenantMembership = { ...admin, status: 'revoked' };

    expect(canPerformOrgAction(owner, 'org-a', 'org:manage_billing')).toBe(true);
    expect(canPerformOrgAction(owner, 'org-b', 'org:manage_billing')).toBe(false);
    expect(canPerformOrgAction(admin, 'org-a', 'org:publish_schedule')).toBe(true);
    expect(canPerformOrgAction(admin, 'org-a', 'org:manage_billing')).toBe(false);
    expect(canPerformOrgAction(admin, 'org-a', 'org:transfer_ownership')).toBe(false);
    expect(canPerformOrgAction(member, 'org-a', 'org:read_published_schedule')).toBe(true);
    expect(canPerformOrgAction(member, 'org-a', 'org:read_draft_schedule')).toBe(false);
    expect(canPerformOrgAction(revokedAdmin, 'org-a', 'org:publish_schedule')).toBe(false);

    expect(() => assertPersonalActivityOwner('u1', 'u1')).not.toThrow();
    expect(() => assertPersonalActivityOwner('u1', 'u2')).toThrow(AuthDomainError);
  });

  it('validates single-use organization invites with verified email', () => {
    const invite: InviteRecord = {
      id: 'inv-1',
      orgId: 'org-a',
      email: 'Pessoa@Exemplo.invalid',
      role: 'member',
      tokenHash: 't'.repeat(43),
      status: 'pending',
      expiresAtIso: '2026-12-31T00:00:00Z',
      invitedByUserId: 'u1',
    };

    expect(
      canConsumeInvite(invite, 'pessoa@exemplo.invalid', true, '2026-12-25T00:00:00Z'),
    ).toEqual({
      allowed: true,
      reason: null,
    });
    expect(
      canConsumeInvite(invite, 'pessoa@exemplo.invalid', false, '2026-12-25T00:00:00Z').allowed,
    ).toBe(false);
    expect(
      canConsumeInvite(invite, 'outra@exemplo.invalid', true, '2026-12-25T00:00:00Z').allowed,
    ).toBe(false);
    expect(
      canConsumeInvite(invite, 'pessoa@exemplo.invalid', true, '2027-01-02T00:00:00Z').allowed,
    ).toBe(false);
    expect(
      canConsumeInvite(
        { ...invite, status: 'revoked' },
        'pessoa@exemplo.invalid',
        true,
        '2026-12-25T00:00:00Z',
      ).allowed,
    ).toBe(false);
  });

  it('ships Neon PostgreSQL DDL with FORCE ROW LEVEL SECURITY and no Supabase references', () => {
    const sqlPath = path.resolve(
      process.cwd(),
      'packages/auth-core/sql/001_identity_session_tenancy.sql',
    );
    const sql = fs.readFileSync(sqlPath, 'utf8');
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('FORCE ROW LEVEL SECURITY');
    expect(sql).toContain("current_setting('app.current_user_id', true)");
    expect(sql).toContain("current_setting('app.current_org_id', true)");
    expect(sql).toContain('UNIQUE (product_id, tool_id, actor_key)');
    const sqlWithoutComments = sql
      .split(/\r?\n/)
      .filter((line) => !line.trimStart().startsWith('--'))
      .join('\n');
    expect(sqlWithoutComments.toLowerCase()).not.toContain('supabase');
  });

  it('hashes and verifies passwords via Web Crypto PBKDF2-SHA256', async () => {
    const hash = await hashPassword('SenhaForte123!');
    expect(hash.startsWith('pbkdf2_sha256$100000$')).toBe(true);
    expect(await verifyPassword('SenhaForte123!', hash)).toBe(true);
    expect(await verifyPassword('SenhaErrada999!', hash)).toBe(false);
    expect(await verifyPassword('SenhaForte123!', 'invalid-hash')).toBe(false);
    await expect(hashPassword('curta')).rejects.toThrow(AuthDomainError);
  });

  it('enforces weak-password checks and constant-work dummy verification', async () => {
    expect(isWeakPassword('12345678')).toBe(true);
    expect(isWeakPassword('Senha123')).toBe(true);
    expect(isWeakPassword('aaaaaaaaaa')).toBe(true);
    expect(isWeakPassword('juliano@exemplo.com', 'juliano@exemplo.com')).toBe(true);
    expect(isWeakPassword('juliano', 'juliano@exemplo.com')).toBe(true);
    expect(isWeakPassword('Forte!2026#Sat', 'juliano@exemplo.com')).toBe(false);
    await expect(verifyDummyPassword('qualquer-senha')).resolves.toBeUndefined();
    const ipHash = await hashRateLimitKey('login-ip', '203.0.113.10');
    expect(ipHash.length).toBeGreaterThanOrEqual(43);
  });

  it('evaluates auth rate limits for login, admin_login and register', () => {
    expect(evaluateAuthRateLimit('login', { recentShortIp: 4, recentShortPair: 4 }).blocked).toBe(
      false,
    );
    expect(evaluateAuthRateLimit('login', { recentShortIp: 4, recentShortPair: 5 }).blocked).toBe(
      true,
    );
    expect(evaluateAuthRateLimit('login', { recentShortIp: 20, recentShortPair: 0 }).blocked).toBe(
      true,
    );
    expect(evaluateAuthRateLimit('login', { recentShortIp: 0, recentLongEmail: 25 }).blocked).toBe(
      true,
    );
    expect(evaluateAuthRateLimit('admin_login', { recentShortIp: 5 }).blocked).toBe(true);
    expect(
      evaluateAuthRateLimit('admin_login', { recentShortIp: 1, recentLongEmail: 10 }).blocked,
    ).toBe(true);
    expect(evaluateAuthRateLimit('register', { recentShortIp: 2, recentLongIp: 9 }).blocked).toBe(
      false,
    );
    expect(evaluateAuthRateLimit('register', { recentShortIp: 3, recentLongIp: 3 }).blocked).toBe(
      true,
    );
    expect(evaluateAuthRateLimit('register', { recentShortIp: 1, recentLongIp: 10 }).blocked).toBe(
      true,
    );
  });

  it('filters localhost from production Turnstile hostname allowlists', () => {
    const prod = parseTurnstileHostnames(
      'tic.satortenet.com,localhost,127.0.0.1',
      'tic.satortenet.com',
    );
    expect([...prod]).toEqual(['tic.satortenet.com']);

    const local = parseTurnstileHostnames(undefined, 'localhost');
    expect([...local]).toEqual(['localhost']);
  });

  it('verifies Turnstile tokens fail-closed against action, hostname and network failures', async () => {
    const hosts = new Set(['tic.satortenet.com']);
    const okFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          success: true,
          action: 'login',
          hostname: 'tic.satortenet.com',
        }),
        { status: 200 },
      );

    expect(
      (
        await verifyTurnstileToken({
          secret: 'secret',
          token: 'valid-token',
          clientIp: '203.0.113.10',
          expectedAction: 'login',
          expectedHostnames: hosts,
          fetchImpl: okFetch,
        })
      ).ok,
    ).toBe(true);

    expect(
      (
        await verifyTurnstileToken({
          secret: 'secret',
          token: 'valid-token',
          clientIp: '203.0.113.10',
          expectedAction: 'register',
          expectedHostnames: hosts,
          fetchImpl: okFetch,
        })
      ).ok,
    ).toBe(false);

    expect(
      (
        await verifyTurnstileToken({
          secret: 'secret',
          token: 'valid-token',
          clientIp: '203.0.113.10',
          expectedAction: 'login',
          expectedHostnames: new Set(['evil.example']),
          fetchImpl: okFetch,
        })
      ).ok,
    ).toBe(false);

    expect(
      (
        await verifyTurnstileToken({
          secret: 'secret',
          token: '',
          clientIp: '203.0.113.10',
          expectedAction: 'login',
          expectedHostnames: hosts,
          fetchImpl: okFetch,
        })
      ).ok,
    ).toBe(false);

    expect(
      (
        await verifyTurnstileToken({
          secret: 'secret',
          token: 'a'.repeat(2049),
          clientIp: '203.0.113.10',
          expectedAction: 'login',
          expectedHostnames: hosts,
          fetchImpl: okFetch,
        })
      ).ok,
    ).toBe(false);

    const errFetch: typeof fetch = async () => new Response('boom', { status: 500 });
    expect(
      (
        await verifyTurnstileToken({
          secret: 'secret',
          token: 'valid-token',
          clientIp: '203.0.113.10',
          expectedAction: 'login',
          expectedHostnames: hosts,
          fetchImpl: errFetch,
        })
      ).ok,
    ).toBe(false);

    const throwFetch: typeof fetch = async () => {
      throw new Error('network down');
    };
    expect(
      (
        await verifyTurnstileToken({
          secret: 'secret',
          token: 'valid-token',
          clientIp: '203.0.113.10',
          expectedAction: 'login',
          expectedHostnames: hosts,
          fetchImpl: throwFetch,
        })
      ).ok,
    ).toBe(false);
  });

  it('generates 6-digit OTPs, hashes by purpose/email, limits resends and calls Resend fail-closed', async () => {
    const code = generateNumericOtpCode();
    expect(code).toMatch(/^\d{6}$/);

    const hVerify = await hashOtpCode('verify_email', 'User@Example.com', code);
    const hReset = await hashOtpCode('reset_password', 'user@example.com', code);
    const hOtherEmail = await hashOtpCode('verify_email', 'other@example.com', code);
    expect(hVerify.length).toBeGreaterThanOrEqual(43);
    expect(hVerify).not.toBe(hReset);
    expect(hVerify).not.toBe(hOtherEmail);

    expect(
      evaluateOtpSendRateLimit({ recentCooldownEmail: 1, recentHourEmail: 1, recentHourIp: 1 }),
    ).toEqual({ blocked: true, retryAfterSeconds: 60, reason: 'cooldown' });
    expect(
      evaluateOtpSendRateLimit({ recentCooldownEmail: 0, recentHourEmail: 3, recentHourIp: 3 }),
    ).toEqual({ blocked: true, retryAfterSeconds: 3600, reason: 'email_hour' });
    expect(
      evaluateOtpSendRateLimit({ recentCooldownEmail: 0, recentHourEmail: 1, recentHourIp: 5 }),
    ).toEqual({ blocked: true, retryAfterSeconds: 3600, reason: 'ip_hour' });
    expect(
      evaluateOtpSendRateLimit({ recentCooldownEmail: 0, recentHourEmail: 2, recentHourIp: 4 })
        .blocked,
    ).toBe(false);

    const emailContent = buildOtpEmailContent({
      purpose: 'reset_password',
      code: '123456',
      displayName: 'Juliano <script>',
    });
    expect(emailContent.subject).toContain('123456');
    expect(emailContent.html).toContain('&lt;script&gt;');
    expect(emailContent.html).not.toContain('<script>');
    expect(emailContent.text).toContain('123456');

    // Missing API key fails closed
    expect(
      (
        await sendResendEmail({
          apiKey: '',
          from: 'Satortenet <nao-responda@satortenet.com>',
          to: 'user@example.com',
          ...emailContent,
        })
      ).ok,
    ).toBe(false);

    // Mock 200 success
    const okSend = await sendResendEmail({
      apiKey: 're_test_key',
      from: 'Satortenet <nao-responda@satortenet.com>',
      to: 'user@example.com',
      ...emailContent,
      fetchImpl: async () => new Response(JSON.stringify({ id: 'email_123' }), { status: 200 }),
    });
    expect(okSend).toEqual({ ok: true, status: 200, id: 'email_123' });

    // Mock 500 failure
    const errSend = await sendResendEmail({
      apiKey: 're_test_key',
      from: 'Satortenet <nao-responda@satortenet.com>',
      to: 'user@example.com',
      ...emailContent,
      fetchImpl: async () => new Response('err', { status: 500 }),
    });
    expect(errSend.ok).toBe(false);
  });

  it('provides constantTimeEqual, readCookieValue and parseAllowedOrigins helpers', () => {
    expect(constantTimeEqual('abc123', 'abc123')).toBe(true);
    expect(constantTimeEqual('abc123', 'abc124')).toBe(false);
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);
    expect(constantTimeEqual('ação', 'ação')).toBe(true);
    expect(constantTimeEqual('ação', 'acao')).toBe(false);

    expect(
      readCookieValue(
        'foo=bar; __Host-satortenet_session=tok123; a=b',
        '__Host-satortenet_session',
      ),
    ).toBe('tok123');
    expect(readCookieValue('foo=bar', '__Host-satortenet_session')).toBeNull();
    expect(readCookieValue(null, '__Host-satortenet_session')).toBeNull();

    expect(
      parseAllowedOrigins('https://a.example, https://b.example', 'https://c.example'),
    ).toEqual(['https://a.example', 'https://b.example', 'https://c.example']);
    expect(parseAllowedOrigins('https://a.example', 'https://a.example')).toEqual([
      'https://a.example',
    ]);
    expect(parseAllowedOrigins(undefined, 'https://a.example')).toEqual(['https://a.example']);
  });

  it('verifies Kiwify HMAC-SHA1 raw body signatures, maps events and builds safe welcome emails', async () => {
    const secret = 'kiwify_test_secret_123';
    const rawBody = JSON.stringify({
      order_id: 'ord_001',
      order_status: 'paid',
      webhook_event_type: 'order_approved',
      Customer: { full_name: 'Ana <img src=x>', email: 'ANA@EXEMPLO.COM' },
      Product: { product_id: 'prod_mfp', product_name: 'MyFitPenPal' },
      Subscription: { id: 'sub_001', next_payment: '2027-01-26T12:00:00.000Z' },
    });

    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-1' },
      false,
      ['sign'],
    );
    const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
    const sigHex = Array.from(new Uint8Array(sigBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    expect(await verifyKiwifySignature(rawBody, sigHex, secret)).toBe(true);
    expect(await verifyKiwifySignature(new TextEncoder().encode(rawBody), sigHex, secret)).toBe(
      true,
    );
    expect(await verifyKiwifySignature(`${rawBody} `, sigHex, secret)).toBe(false);
    expect(await verifyKiwifySignature(rawBody, 'bad', secret)).toBe(false);
    expect(await verifyKiwifySignature(rawBody, sigHex, '')).toBe(false);

    const parsed = await parseKiwifyWebhookPayload(rawBody);
    expect(parsed).not.toBeNull();
    expect(parsed?.eventType).toBe('order_approved');
    expect(parsed?.customerEmail).toBe('ana@exemplo.com');
    expect(parsed?.orderId).toBe('ord_001');
    expect(parsed?.subscriptionId).toBe('sub_001');
    expect(parsed?.kiwifyProductId).toBe('prod_mfp');
    expect(parsed?.externalEventKey).toBe(
      'order_approved:ord_001:sub_001:2027-01-26T12:00:00.000Z',
    );
    expect(await parseKiwifyWebhookPayload('{invalid')).toBeNull();

    expect(mapKiwifyEventToEntitlementAction('order_approved')).toEqual({
      action: 'grant',
      nextStatus: 'active',
    });
    expect(mapKiwifyEventToEntitlementAction('compra_aprovada')).toEqual({
      action: 'grant',
      nextStatus: 'active',
    });
    expect(mapKiwifyEventToEntitlementAction('subscription_renewed')).toEqual({
      action: 'grant',
      nextStatus: 'active',
    });
    expect(mapKiwifyEventToEntitlementAction('order_refunded')).toEqual({
      action: 'revoke',
      nextStatus: 'revoked',
    });
    expect(mapKiwifyEventToEntitlementAction('chargeback')).toEqual({
      action: 'revoke',
      nextStatus: 'revoked',
    });
    expect(mapKiwifyEventToEntitlementAction('subscription_canceled')).toEqual({
      action: 'revoke',
      nextStatus: 'revoked',
    });
    expect(mapKiwifyEventToEntitlementAction('subscription_late')).toEqual({
      action: 'revoke',
      nextStatus: 'past_due',
    });
    expect(mapKiwifyEventToEntitlementAction('pix_generated')).toEqual({
      action: 'ignore',
      nextStatus: null,
    });

    const welcomeNew = buildPurchaseWelcomeEmailContent({
      displayName: 'Ana <script>',
      productName: 'MyFitPenPal',
      email: 'ana@exemplo.com',
      isNewAccount: true,
      accountUrl: 'https://account.satortenet.com',
      appUrl: 'https://myfitpenpal.satortenet.com',
    });
    expect(welcomeNew.html).toContain('&lt;script&gt;');
    expect(welcomeNew.html).not.toContain('<script>');
    expect(welcomeNew.html).toContain('/recuperar-senha?email=ana%40exemplo.com');

    const welcomeExisting = buildPurchaseWelcomeEmailContent({
      displayName: 'Ana',
      productName: 'MyFitPenPal',
      email: 'ana@exemplo.com',
      isNewAccount: false,
      accountUrl: 'https://account.satortenet.com',
      appUrl: 'https://myfitpenpal.satortenet.com',
    });
    expect(welcomeExisting.html).toContain('https://myfitpenpal.satortenet.com');
  });
});

describe('Central PRODUCT_REGISTRY propagation', () => {
  it('exposes myfitpenpal across Hub, Panel, Editorial and Entitlements with 365-day default', () => {
    const mfp = getProductById('myfitpenpal');
    expect(mfp).toBeDefined();
    expect(mfp?.status).toBe('active');
    expect(mfp?.accessModel).toBe('paid_license');
    expect(mfp?.defaultLicenseDays).toBe(365);
    expect(mfp?.supportsEntitlement).toBe(true);
    expect(EDITORIAL_PRODUCT_IDS).toContain('myfitpenpal');
    expect(HUB_VISIBLE_PRODUCTS.map((p) => p.id)).toContain('myfitpenpal');
    expect(PANEL_VISIBLE_PRODUCTS.map((p) => p.id)).toContain('myfitpenpal');
    expect(new Set(PRODUCT_REGISTRY.map((p) => p.id)).size).toBe(PRODUCT_REGISTRY.length);

    const rekfy = getProductById('rekfy');
    expect(rekfy).toBeDefined();
    expect(rekfy?.status).toBe('active');
    expect(rekfy?.showInHub).toBe(true);
    expect(EDITORIAL_PRODUCT_IDS).toContain('rekfy');
    expect(HUB_VISIBLE_PRODUCTS.map((p) => p.id)).toContain('rekfy');
    expect(PANEL_VISIBLE_PRODUCTS.map((p) => p.id)).toContain('rekfy');

    const festi = getProductById('festi');
    expect(festi).toBeDefined();
    expect(festi?.status).toBe('active');
    expect(festi?.defaultUrl).toBe('https://festi.satortenet.com');
    expect(festi?.showInHub).toBe(true);
    expect(festi?.showInAccount).toBe(true);
    expect(EDITORIAL_PRODUCT_IDS).toContain('festi');
    expect(HUB_VISIBLE_PRODUCTS.map((p) => p.id)).toContain('festi');
    expect(PANEL_VISIBLE_PRODUCTS.map((p) => p.id)).toContain('festi');

    const likify = getProductById('likify');
    expect(likify).toBeDefined();
    expect(likify?.status).toBe('coming_soon');
    expect(likify?.defaultUrl).toBe('https://likify.satortenet.com');
    expect(likify?.showInHub).toBe(false);
    expect(likify?.showInAccount).toBe(false);
    expect(likify?.showInPanel).toBe(true);
    expect(EDITORIAL_PRODUCT_IDS).toContain('likify');
    expect(HUB_VISIBLE_PRODUCTS.map((p) => p.id)).not.toContain('likify');
    expect(PANEL_VISIBLE_PRODUCTS.map((p) => p.id)).toContain('likify');

    const linkaLegacy = getProductById('linka');
    expect(linkaLegacy).toBeDefined();
    expect(linkaLegacy?.showInHub).toBe(false);
    expect(linkaLegacy?.showInAccount).toBe(false);
    expect(linkaLegacy?.showInPanel).toBe(false);
    expect(linkaLegacy?.supportsMcp).toBe(false);
    expect(EDITORIAL_PRODUCT_IDS).not.toContain('linka');
  });

  it('keeps latest product constraint migration (017) synced with PRODUCT_REGISTRY products', () => {
    const migPath = path.resolve(
      import.meta.dirname,
      '../../../db/migrations/017_add_likify_product.sql',
    );
    const sql = fs.readFileSync(migPath, 'utf8');
    for (const id of EDITORIAL_PRODUCT_IDS) {
      expect(sql).toContain(`''${id}''`);
    }
    expect(sql).toContain("''likify''");
    expect(sql).toContain("''linka''");
    expect(sql).toContain('sso_authorization_codes');
    expect(sql).toContain('editorial_articles');
    expect(sql).toContain('media_assets');
    expect(sql).toContain('editorial_audit_logs');
  });
});

describe('Kiwify multi-offer map and 365-day annual expiry', () => {
  it('parses valid app and digital_pdf mappings while ignoring malformed entries', () => {
    const map = parseKiwifyProductMap(
      JSON.stringify({
        prod_app: { kind: 'app', productId: 'myfitpenpal', durationDays: 365 },
        prod_lifetime: { kind: 'app', productId: 'myfitpenpal', durationDays: null },
        prod_pdf: {
          kind: 'digital_pdf',
          productId: 'myfitpenpal',
          digitalSlug: '10-cafes-da-manha',
        },
        bad_slug: { kind: 'digital_pdf', productId: 'myfitpenpal', digitalSlug: '../bad' },
        bad_kind: { kind: 'unknown', productId: 'myfitpenpal' },
      }),
    );

    expect(Object.keys(map)).toEqual(['prod_app', 'prod_lifetime', 'prod_pdf']);
    expect(resolveKiwifyOffer('prod_app', map)).toEqual({
      kind: 'app',
      productId: 'myfitpenpal',
      durationDays: 365,
    });
    expect(resolveKiwifyOffer('prod_pdf', map)).toEqual({
      kind: 'digital_pdf',
      productId: 'myfitpenpal',
      digitalSlug: '10-cafes-da-manha',
    });
    expect(resolveKiwifyOffer('unmapped', map)).toBeNull();
    // Single-product fallback defaults to 365-day MyFitPenPal access
    expect(resolveKiwifyOffer('any', {}, '')).toEqual({
      kind: 'app',
      productId: 'myfitpenpal',
      durationDays: 365,
    });
  });

  it('computes 365-day expiry from now or extends remaining active license fairly', () => {
    const nowIso = '2026-12-26T00:00:00.000Z';
    expect(
      computeEntitlementExpiryIso({
        nowIso,
        webhookExpiresAtIso: null,
        existingExpiresAtIso: null,
        durationDays: 365,
      }),
    ).toBe('2027-12-26T00:00:00.000Z');

    // Existing license still active until 2027-06-01 extends by 365 days from that date
    expect(
      computeEntitlementExpiryIso({
        nowIso,
        webhookExpiresAtIso: null,
        existingExpiresAtIso: '2027-06-01T00:00:00.000Z',
        durationDays: 365,
      }),
    ).toBe('2028-05-31T00:00:00.000Z');

    // Explicit webhook date wins
    expect(
      computeEntitlementExpiryIso({
        nowIso,
        webhookExpiresAtIso: '2028-01-15T12:00:00.000Z',
        existingExpiresAtIso: null,
        durationDays: 365,
      }),
    ).toBe('2028-01-15T12:00:00.000Z');
  });
});
