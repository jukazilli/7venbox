import { hashOpaqueToken, verifyPassword } from './security.ts';

export type TurnstileAction = 'login' | 'register' | 'admin_login';
export type AuthRateLimitKind = 'login' | 'admin_login' | 'register';

export const AUTH_RATE_LIMITS = {
  login: {
    shortWindowMinutes: 15,
    longWindowMinutes: 60,
    maxShortPair: 5,
    maxShortIp: 20,
    maxLongEmail: 25,
    retryAfterSeconds: 900,
  },
  admin_login: {
    shortWindowMinutes: 15,
    longWindowMinutes: 60,
    maxShortIp: 5,
    maxLongEmail: 10,
    retryAfterSeconds: 900,
  },
  register: {
    shortWindowMinutes: 60,
    longWindowHours: 24,
    maxShortIp: 3,
    maxLongIp: 10,
    retryAfterSeconds: 3600,
  },
} as const;

// Valid PBKDF2-SHA256 (100,000 iterations, 16-byte salt, 32-byte hash) used solely
// to equalize login latency when an e-mail is not registered (anti-enumeration).
const DUMMY_PBKDF2_HASH =
  'pbkdf2_sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

const WEAK_PASSWORDS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password123',
  'qwerty123',
  'senha123',
  'admin123',
  'satortenet',
  'satortenet123',
  'abcdefgh',
  '11111111',
  '00000000',
]);

/**
 * Extracts the client IP from standard Cloudflare / reverse-proxy headers.
 */
export function extractClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP')?.trim();
  if (cfIp) {
    return cfIp;
  }
  const forwarded = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
  if (forwarded) {
    return forwarded;
  }
  return 'unknown';
}

/**
 * Computes a domain-separated SHA-256 base64url hash for rate-limit keys.
 * Ensures raw IPs and e-mail addresses are never persisted in `auth_rate_limits`.
 */
export async function hashRateLimitKey(scope: string, value: string): Promise<string> {
  const normalized = value.trim().toLowerCase();
  const composite = `satortenet:rl:${scope}|${normalized}`;
  return hashOpaqueToken(composite);
}

/**
 * Runs a constant-work PBKDF2-SHA256 verification against a dummy hash when an account
 * does not exist, preventing timing-based e-mail enumeration on login endpoints.
 */
export async function verifyDummyPassword(password: string): Promise<void> {
  await verifyPassword(password || 'placeholder-password', DUMMY_PBKDF2_HASH);
}

/**
 * Rejects trivial/commonly leaked passwords, single-character repeats, or values equal
 * to the user's e-mail address or its local-part.
 */
export function isWeakPassword(password: string, email?: string): boolean {
  const lower = password.toLowerCase();
  if (WEAK_PASSWORDS.has(lower)) {
    return true;
  }
  if (/^(.)\1+$/.test(password)) {
    return true;
  }
  if (email) {
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== '' && lower === normalizedEmail) {
      return true;
    }
    const localPart = normalizedEmail.split('@')[0] ?? '';
    if (localPart.length >= 4 && lower === localPart) {
      return true;
    }
  }
  return false;
}

export interface AuthRateLimitCounts {
  readonly recentShortIp: number;
  readonly recentShortPair?: number;
  readonly recentLongEmail?: number;
  readonly recentLongIp?: number;
}

export function evaluateAuthRateLimit(
  kind: AuthRateLimitKind,
  counts: AuthRateLimitCounts,
): { readonly blocked: boolean; readonly retryAfterSeconds: number } {
  if (kind === 'login') {
    const cfg = AUTH_RATE_LIMITS.login;
    const blocked =
      (counts.recentShortPair ?? 0) >= cfg.maxShortPair ||
      counts.recentShortIp >= cfg.maxShortIp ||
      (counts.recentLongEmail ?? 0) >= cfg.maxLongEmail;
    return { blocked, retryAfterSeconds: cfg.retryAfterSeconds };
  }

  if (kind === 'admin_login') {
    const cfg = AUTH_RATE_LIMITS.admin_login;
    const blocked =
      counts.recentShortIp >= cfg.maxShortIp || (counts.recentLongEmail ?? 0) >= cfg.maxLongEmail;
    return { blocked, retryAfterSeconds: cfg.retryAfterSeconds };
  }

  const cfg = AUTH_RATE_LIMITS.register;
  const blocked =
    counts.recentShortIp >= cfg.maxShortIp || (counts.recentLongIp ?? 0) >= cfg.maxLongIp;
  return { blocked, retryAfterSeconds: cfg.retryAfterSeconds };
}

function isLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === 'localhost' || lower === '127.0.0.1';
}

/**
 * Resolves the expected frontend hostnames for Turnstile verification.
 * Non-local deployments explicitly drop `localhost` and `127.0.0.1` even if accidentally configured.
 */
export function parseTurnstileHostnames(
  configured: string | undefined,
  fallbackHostname: string,
): Set<string> {
  const fallback = fallbackHostname.trim().toLowerCase();
  const allowLocal = isLocalHostname(fallback);
  const rawList = (configured ?? '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item !== '');

  const out = new Set<string>();
  for (const host of rawList.length > 0 ? rawList : [fallback]) {
    if (!allowLocal && isLocalHostname(host)) {
      continue;
    }
    if (host !== '') {
      out.add(host);
    }
  }
  return out;
}

export interface VerifyTurnstileParams {
  readonly secret: string;
  readonly token: unknown;
  readonly clientIp: string;
  readonly expectedAction: TurnstileAction;
  readonly expectedHostnames: ReadonlySet<string>;
  readonly fetchImpl?: typeof fetch;
}

export interface VerifyTurnstileResult {
  readonly ok: boolean;
  readonly errorCodes?: readonly string[];
}

/**
 * Canonical fail-closed server-side Cloudflare Turnstile `siteverify` validation.
 * Enforces `success === true`, exact `action`, and allowlisted frontend `hostname`.
 */
export async function verifyTurnstileToken({
  secret,
  token,
  clientIp,
  expectedAction,
  expectedHostnames,
  fetchImpl = fetch,
}: VerifyTurnstileParams): Promise<VerifyTurnstileResult> {
  if (
    typeof secret !== 'string' ||
    secret.trim() === '' ||
    typeof token !== 'string' ||
    token.length === 0 ||
    token.length > 2048 ||
    expectedHostnames.size === 0
  ) {
    return { ok: false, errorCodes: ['invalid-input-client'] };
  }

  let result: Record<string, unknown>;
  try {
    const body = new URLSearchParams({
      secret: secret.trim(),
      response: token,
      remoteip: clientIp,
    });
    const response = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body,
    });
    if (!response.ok) {
      return { ok: false, errorCodes: [`http-${response.status}`] };
    }
    const parsed: unknown = await response.json();
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ok: false, errorCodes: ['invalid-json'] };
    }
    result = parsed as Record<string, unknown>;
  } catch {
    return { ok: false, errorCodes: ['siteverify-unreachable'] };
  }

  const errorCodes = Array.isArray(result['error-codes'])
    ? result['error-codes'].filter((c): c is string => typeof c === 'string')
    : undefined;

  const hostname = typeof result.hostname === 'string' ? result.hostname.toLowerCase() : '';
  const action = typeof result.action === 'string' ? result.action : '';

  if (result.success !== true || action !== expectedAction || !expectedHostnames.has(hostname)) {
    return {
      ok: false,
      ...(errorCodes ? { errorCodes } : { errorCodes: ['verification-mismatch'] }),
    };
  }

  return { ok: true };
}
