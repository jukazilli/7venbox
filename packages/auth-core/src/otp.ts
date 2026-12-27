import { hashOpaqueToken } from './security.ts';

export type OtpPurpose = 'verify_email' | 'reset_password';

export const OTP_TTL_SECONDS = 600; // 10 minutes
export const OTP_COOLDOWN_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_MAX_PER_HOUR_EMAIL = 3;
export const OTP_MAX_PER_HOUR_IP = 5;

/**
 * Generates a cryptographically uniform 6-digit numeric OTP code using rejection sampling
 * (zero modulo bias) via Web Crypto API.
 */
export function generateNumericOtpCode(): string {
  const limit = 4_294_000_000; // largest multiple of 1_000_000 below 2^32
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    const value = buf[0] ?? 0;
    if (value < limit) {
      return String(value % 1_000_000).padStart(6, '0');
    }
  }
}

/**
 * Computes a domain-separated SHA-256 base64url hash for a 6-digit OTP bound to purpose + e-mail.
 */
export async function hashOtpCode(
  purpose: OtpPurpose,
  email: string,
  code: string,
): Promise<string> {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedCode = code.trim();
  return hashOpaqueToken(`satortenet:otp:${purpose}|${normalizedEmail}|${normalizedCode}`);
}

export interface OtpSendRateLimitCounts {
  readonly recentCooldownEmail: number;
  readonly recentHourEmail: number;
  readonly recentHourIp: number;
}

export interface OtpSendRateLimitResult {
  readonly blocked: boolean;
  readonly retryAfterSeconds: number;
  readonly reason: 'cooldown' | 'email_hour' | 'ip_hour' | null;
}

export function evaluateOtpSendRateLimit(counts: OtpSendRateLimitCounts): OtpSendRateLimitResult {
  if (counts.recentCooldownEmail >= 1) {
    return { blocked: true, retryAfterSeconds: OTP_COOLDOWN_SECONDS, reason: 'cooldown' };
  }
  if (counts.recentHourEmail >= OTP_MAX_PER_HOUR_EMAIL) {
    return { blocked: true, retryAfterSeconds: 3600, reason: 'email_hour' };
  }
  if (counts.recentHourIp >= OTP_MAX_PER_HOUR_IP) {
    return { blocked: true, retryAfterSeconds: 3600, reason: 'ip_hour' };
  }
  return { blocked: false, retryAfterSeconds: 0, reason: null };
}

function escapeEmailHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export interface OtpEmailContent {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

export function buildOtpEmailContent(params: {
  readonly purpose: OtpPurpose;
  readonly code: string;
  readonly displayName: string;
  readonly expiresMinutes?: number;
}): OtpEmailContent {
  const expiresMinutes = params.expiresMinutes ?? Math.floor(OTP_TTL_SECONDS / 60);
  const safeName = params.displayName.trim() || 'tudo bem';
  const isReset = params.purpose === 'reset_password';

  const subject = isReset
    ? `${params.code} é o seu código para redefinir a senha | satortenet`
    : `${params.code} é o seu código de verificação | satortenet`;

  const heading = isReset ? 'Redefinição de senha' : 'Confirme seu e-mail';
  const intro = isReset
    ? `Recebemos um pedido para redefinir a senha da sua conta satortenet.`
    : `Use o código abaixo para confirmar seu e-mail e ativar o acesso aos aplicativos satortenet.`;
  const ignoreNote = isReset
    ? 'Se você não pediu essa redefinição, ignore este e-mail com segurança. Sua senha atual continua valendo.'
    : 'Se você não criou uma conta na satortenet, basta ignorar esta mensagem.';

  const text = [
    `Olá, ${safeName}.`,
    '',
    intro,
    '',
    `Código: ${params.code}`,
    '',
    `Esse código vale por ${expiresMinutes} minutos e pode ser usado apenas uma vez.`,
    '',
    ignoreNote,
    '',
    'satortenet · account.satortenet.com',
  ].join('\n');

  const html = `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:24px;background:#f7f8f7;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111318;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:32px;">
    <p style="margin:0 0 20px;font-size:18px;font-weight:700;letter-spacing:-0.03em;">satortenet<span style="color:#176b58;">.</span></p>
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;">${heading}</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#3f3f46;">Olá, ${escapeEmailHtml(safeName)}.</p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#3f3f46;">${intro}</p>
    <div style="margin:0 0 20px;padding:18px 24px;background:#e9f2ee;border-radius:12px;text-align:center;">
      <span style="font-size:32px;font-weight:700;letter-spacing:0.24em;color:#176b58;font-variant-numeric:tabular-nums;">${escapeEmailHtml(params.code)}</span>
    </div>
    <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#52525b;">Esse código vale por ${expiresMinutes} minutos e pode ser usado apenas uma vez.</p>
    <p style="margin:0 0 20px;font-size:13px;line-height:1.5;color:#52525b;">${ignoreNote}</p>
    <p style="margin:0;padding-top:16px;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;">satortenet · account.satortenet.com</p>
  </div>
</body>
</html>`;

  return { subject, html, text };
}

export interface SendResendEmailParams {
  readonly apiKey: string;
  readonly from: string;
  readonly to: string;
  readonly replyTo?: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly fetchImpl?: typeof fetch;
}

export interface SendResendEmailResult {
  readonly ok: boolean;
  readonly id?: string;
  readonly status?: number;
  readonly error?: string;
}

/**
 * Sends a transactional email through Resend REST API (Workers-compatible, zero SDK overhead).
 * Fails closed without logging secrets or OTP contents.
 */
export async function sendResendEmail({
  apiKey,
  from,
  to,
  replyTo,
  subject,
  html,
  text,
  fetchImpl = fetch,
}: SendResendEmailParams): Promise<SendResendEmailResult> {
  const key = apiKey.trim();
  if (!key) {
    return { ok: false, error: 'RESEND_API_KEY não configurada.' };
  }
  try {
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from,
        to: [to],
        ...(replyTo && replyTo.trim() ? { reply_to: replyTo.trim() } : {}),
        subject,
        html,
        text,
      }),
    });
    if (!response.ok) {
      return { ok: false, status: response.status, error: `resend_http_${response.status}` };
    }
    const payload = (await response.json()) as { id?: unknown };
    return {
      ok: true,
      status: response.status,
      ...(typeof payload.id === 'string' ? { id: payload.id } : {}),
    };
  } catch {
    return { ok: false, error: 'resend_network_error' };
  }
}
