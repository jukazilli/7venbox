import { constantTimeEqual } from './security.ts';

export type KiwifyEntitlementAction = 'grant' | 'revoke' | 'ignore';
export type AppEntitlementStatus = 'active' | 'past_due' | 'revoked' | 'expired';

export interface KiwifyWebhookPayload {
  readonly eventType: string;
  readonly orderId: string;
  readonly orderStatus: string;
  readonly subscriptionId: string | null;
  readonly customerEmail: string;
  readonly customerName: string;
  readonly kiwifyProductId: string | null;
  readonly kiwifyProductName: string | null;
  readonly accessExpiresAtIso: string | null;
  readonly externalEventKey: string;
  readonly summary: Record<string, string | number | boolean | null>;
}

export interface KiwifyEventDecision {
  readonly action: KiwifyEntitlementAction;
  readonly nextStatus: AppEntitlementStatus | null;
}

export interface WelcomeEmailContent {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

const SHA1_HEX_PATTERN = /^[0-9a-f]{40}$/i;

function bytesToLowerHex(bytes: Uint8Array): string {
  let out = '';
  for (const b of bytes) {
    out += b.toString(16).padStart(2, '0');
  }
  return out;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function normalizeOptionalDateIso(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) {
    return null;
  }
  return new Date(ms).toISOString();
}

/**
 * Verifies Kiwify's `?signature=<hmac-sha1-hex>` against the exact raw request body bytes.
 * Fails closed when secret or signature are missing/malformed.
 */
export async function verifyKiwifySignature(
  rawBody: Uint8Array | string,
  signatureHex: string | null,
  secret: string,
): Promise<boolean> {
  const cleanSecret = secret.trim();
  const cleanSig = (signatureHex ?? '').trim().toLowerCase();
  if (!cleanSecret || !SHA1_HEX_PATTERN.test(cleanSig)) {
    return false;
  }

  const bodyBytes =
    typeof rawBody === 'string'
      ? new TextEncoder().encode(rawBody)
      : new Uint8Array(rawBody.buffer, rawBody.byteOffset, rawBody.byteLength);

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(cleanSecret),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new Uint8Array(bodyBytes));
  const computedHex = bytesToLowerHex(new Uint8Array(sigBuf));
  return constantTimeEqual(computedHex, cleanSig);
}

/**
 * Maps Kiwify `webhook_event_type` values to entitlement actions.
 */
export function mapKiwifyEventToEntitlementAction(eventType: string): KiwifyEventDecision {
  const normalized = eventType.trim().toLowerCase();
  if (
    normalized === 'order_approved' ||
    normalized === 'compra_aprovada' ||
    normalized === 'subscription_renewed'
  ) {
    return { action: 'grant', nextStatus: 'active' };
  }
  if (
    normalized === 'order_refunded' ||
    normalized === 'compra_reembolsada' ||
    normalized === 'chargeback' ||
    normalized === 'subscription_canceled'
  ) {
    return { action: 'revoke', nextStatus: 'revoked' };
  }
  if (normalized === 'subscription_late') {
    return { action: 'revoke', nextStatus: 'past_due' };
  }
  return { action: 'ignore', nextStatus: null };
}

/**
 * Parses a Kiwify webhook JSON body safely and builds a deterministic idempotency key.
 */
export async function parseKiwifyWebhookPayload(
  rawBody: string,
): Promise<KiwifyWebhookPayload | null> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return null;
  }
  const obj = parsed as Record<string, unknown>;
  const customer =
    typeof obj.Customer === 'object' && obj.Customer !== null && !Array.isArray(obj.Customer)
      ? (obj.Customer as Record<string, unknown>)
      : {};
  const product =
    typeof obj.Product === 'object' && obj.Product !== null && !Array.isArray(obj.Product)
      ? (obj.Product as Record<string, unknown>)
      : {};
  const subscription =
    typeof obj.Subscription === 'object' &&
    obj.Subscription !== null &&
    !Array.isArray(obj.Subscription)
      ? (obj.Subscription as Record<string, unknown>)
      : {};
  const customerAccess =
    typeof subscription.customer_access === 'object' &&
    subscription.customer_access !== null &&
    !Array.isArray(subscription.customer_access)
      ? (subscription.customer_access as Record<string, unknown>)
      : typeof obj.customer_access === 'object' &&
          obj.customer_access !== null &&
          !Array.isArray(obj.customer_access)
        ? (obj.customer_access as Record<string, unknown>)
        : {};

  const eventType =
    typeof obj.webhook_event_type === 'string' ? obj.webhook_event_type.trim().toLowerCase() : '';
  const orderId = typeof obj.order_id === 'string' ? obj.order_id.trim() : '';
  const orderStatus =
    typeof obj.order_status === 'string' ? obj.order_status.trim().toLowerCase() : '';
  const subscriptionIdRaw =
    typeof subscription.id === 'string'
      ? subscription.id.trim()
      : typeof obj.subscription_id === 'string'
        ? obj.subscription_id.trim()
        : '';
  const subscriptionId = subscriptionIdRaw || null;
  const customerEmail =
    typeof customer.email === 'string' ? customer.email.trim().toLowerCase() : '';
  const customerNameRaw =
    typeof customer.full_name === 'string' && customer.full_name.trim()
      ? customer.full_name.trim()
      : typeof customer.name === 'string' && customer.name.trim()
        ? customer.name.trim()
        : customerEmail.split('@')[0] || 'Cliente';
  const customerName = customerNameRaw.slice(0, 120);
  const kiwifyProductId =
    typeof product.product_id === 'string' && product.product_id.trim()
      ? product.product_id.trim()
      : null;
  const kiwifyProductName =
    typeof product.product_name === 'string' && product.product_name.trim()
      ? product.product_name.trim()
      : null;
  const accessExpiresAtIso =
    normalizeOptionalDateIso(customerAccess.access_until) ??
    normalizeOptionalDateIso(subscription.next_payment);

  let externalEventKey: string;
  if (orderId) {
    externalEventKey = `${eventType || 'unknown'}:${orderId}:${subscriptionId || 'single'}:${accessExpiresAtIso || 'na'}`;
  } else {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawBody));
    externalEventKey = `${eventType || 'unknown'}:sha256:${bytesToLowerHex(new Uint8Array(digest)).slice(0, 24)}`;
  }

  return {
    eventType,
    orderId,
    orderStatus,
    subscriptionId,
    customerEmail,
    customerName,
    kiwifyProductId,
    kiwifyProductName,
    accessExpiresAtIso,
    externalEventKey,
    summary: {
      eventType: eventType || null,
      orderId: orderId || null,
      orderStatus: orderStatus || null,
      subscriptionId,
      kiwifyProductId,
      kiwifyProductName,
      accessExpiresAtIso,
    },
  };
}

/**
 * Builds the transactional welcome/access email sent via Resend after an approved Kiwify purchase.
 */
export function buildPurchaseWelcomeEmailContent(params: {
  readonly displayName: string;
  readonly productName: string;
  readonly email: string;
  readonly isNewAccount: boolean;
  readonly accountUrl: string;
  readonly appUrl: string;
}): WelcomeEmailContent {
  const safeName = escapeHtml(params.displayName.trim() || 'Olá');
  const safeProduct = escapeHtml(params.productName.trim() || 'MyFitPenPal');
  const setupUrl = `${params.accountUrl.replace(/\/+$/, '')}/recuperar-senha?email=${encodeURIComponent(params.email.trim().toLowerCase())}`;
  const ctaUrl = params.isNewAccount ? setupUrl : params.appUrl;
  const safeCtaUrl = escapeHtml(ctaUrl);
  const ctaLabel = params.isNewAccount ? 'Definir senha e acessar agora' : `Abrir ${safeProduct}`;
  const subject = params.isNewAccount
    ? `Seu acesso ao ${params.productName} foi liberado`
    : `Licença do ${params.productName} ativa na sua conta satortenet`;

  const intro = params.isNewAccount
    ? `Sua compra do <strong>${safeProduct}</strong> foi confirmada. Criamos sua conta satortenet com o e-mail <strong>${escapeHtml(params.email)}</strong>. Para entrar com segurança, clique no botão abaixo e defina sua senha usando o código de 6 dígitos enviado para este e-mail.`
    : `Sua compra do <strong>${safeProduct}</strong> foi confirmada e o acesso já está liberado na sua conta satortenet (<strong>${escapeHtml(params.email)}</strong>).`;

  const textIntro = params.isNewAccount
    ? `Sua compra do ${params.productName} foi confirmada. Para definir sua senha com código de 6 dígitos e acessar, abra: ${ctaUrl}`
    : `Sua compra do ${params.productName} foi confirmada e o acesso já está liberado em: ${ctaUrl}`;

  const html = `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;padding:24px;background:#f8f9fa;font-family:system-ui,-apple-system,sans-serif;color:#111318;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:28px;">
      <p style="margin:0 0 16px;font-weight:700;font-size:18px;color:#111318;">satortenet <span style="color:#176b58;font-weight:600;">account</span></p>
      <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;">Acesso liberado, ${safeName}!</h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#374151;">${intro}</p>
      <p style="margin:0 0 20px;">
        <a href="${safeCtaUrl}" style="display:inline-block;padding:12px 20px;background:#176b58;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px;">${ctaLabel}</a>
      </p>
      <p style="margin:0;font-size:13px;color:#6b7280;">Guarde este e-mail para referência. Você também pode gerenciar suas licenças em ${escapeHtml(params.accountUrl)}.</p>
    </div>
  </body>
</html>`;

  const text = `Acesso liberado, ${params.displayName}!\n\n${textIntro}\n\nGerencie suas licenças em: ${params.accountUrl}`;
  return { subject, html, text };
}

export type KiwifyOfferMapping =
  | {
      readonly kind: 'app';
      readonly productId: string;
      readonly durationDays: number | null;
    }
  | {
      readonly kind: 'digital_pdf';
      readonly productId: string;
      readonly digitalSlug: string;
    };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_ANNUAL_DAYS = 365;

/**
 * Safely parses `KIWIFY_PRODUCT_MAP` JSON mapping Kiwify `product_id` keys to
 * Satortenet app licenses (with optional `durationDays`) or private PDF add-ons.
 * Malformed entries are ignored so a typo never crashes webhook handling.
 */
export function parseKiwifyProductMap(
  rawJson: string | undefined,
): Readonly<Record<string, KiwifyOfferMapping>> {
  if (!rawJson || !rawJson.trim()) {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {};
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {};
  }
  const out: Record<string, KiwifyOfferMapping> = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    const cleanKey = key.trim();
    if (!cleanKey || typeof value !== 'object' || value === null || Array.isArray(value)) {
      continue;
    }
    const obj = value as Record<string, unknown>;
    const productId = typeof obj.productId === 'string' ? obj.productId.trim().toLowerCase() : '';
    if (!productId) continue;
    if (obj.kind === 'digital_pdf') {
      const slug = typeof obj.digitalSlug === 'string' ? obj.digitalSlug.trim().toLowerCase() : '';
      if (!slug || !SLUG_PATTERN.test(slug)) continue;
      out[cleanKey] = { kind: 'digital_pdf', productId, digitalSlug: slug };
      continue;
    }
    if (obj.kind === 'app') {
      let durationDays: number | null = DEFAULT_ANNUAL_DAYS;
      if (obj.durationDays === null) {
        durationDays = null;
      } else if (
        typeof obj.durationDays === 'number' &&
        Number.isInteger(obj.durationDays) &&
        obj.durationDays >= 1 &&
        obj.durationDays <= 3650
      ) {
        durationDays = obj.durationDays;
      }
      out[cleanKey] = { kind: 'app', productId, durationDays };
    }
  }
  return out;
}

/**
 * Resolves a Kiwify `product_id` into an app entitlement or PDF add-on.
 * Preserves backward compatibility with `KIWIFY_MYFITPENPAL_PRODUCT_IDS` CSV
 * and defaults single-product launches to a 365-day MyFitPenPal license.
 */
export function resolveKiwifyOffer(
  kiwifyProductId: string | null,
  map: Readonly<Record<string, KiwifyOfferMapping>>,
  legacyMfpIdsCsv?: string,
): KiwifyOfferMapping | null {
  const cleanId = kiwifyProductId?.trim() ?? '';
  if (cleanId && map[cleanId]) {
    return map[cleanId];
  }
  const hasMap = Object.keys(map).length > 0;
  const legacyIds = (legacyMfpIdsCsv ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');

  if (legacyIds.length > 0) {
    if (cleanId && legacyIds.includes(cleanId)) {
      return { kind: 'app', productId: 'myfitpenpal', durationDays: DEFAULT_ANNUAL_DAYS };
    }
    return null;
  }
  if (!hasMap) {
    return { kind: 'app', productId: 'myfitpenpal', durationDays: DEFAULT_ANNUAL_DAYS };
  }
  return null;
}

/**
 * Computes the next entitlement expiration ISO timestamp.
 * Prefers explicit webhook expiration if valid; otherwise extends from
 * `MAX(existingExpiresAt, now)` by `durationDays` (default 365 days for annual access).
 */
export function computeEntitlementExpiryIso(params: {
  readonly nowIso: string;
  readonly webhookExpiresAtIso: string | null;
  readonly existingExpiresAtIso: string | null;
  readonly durationDays: number | null;
}): string | null {
  if (params.webhookExpiresAtIso) {
    const ms = Date.parse(params.webhookExpiresAtIso);
    if (!Number.isNaN(ms)) {
      return new Date(ms).toISOString();
    }
  }
  if (params.durationDays === null) {
    return null;
  }
  const nowMs = Date.parse(params.nowIso);
  const baseNowMs = Number.isNaN(nowMs) ? Date.now() : nowMs;
  const existingMs = params.existingExpiresAtIso ? Date.parse(params.existingExpiresAtIso) : NaN;
  const startMs = !Number.isNaN(existingMs) && existingMs > baseNowMs ? existingMs : baseNowMs;
  return new Date(startMs + params.durationDays * 86_400_000).toISOString();
}
