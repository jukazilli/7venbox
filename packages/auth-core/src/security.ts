export type AuthDomainErrorCode =
  | 'INVALID_RETURN_TO'
  | 'INVALID_CSRF_ORIGIN'
  | 'INVALID_COOKIE_VALUE'
  | 'INVALID_COOKIE_TTL'
  | 'INVALID_PKCE_INPUT'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'INVITE_INVALID';

export class AuthDomainError extends Error {
  public readonly code: AuthDomainErrorCode;

  public constructor(code: AuthDomainErrorCode, message: string) {
    super(message);
    this.name = 'AuthDomainError';
    this.code = code;
  }
}

export const HOST_ONLY_SESSION_COOKIE_NAME = '__Host-satortenet_session';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

async function sha256Base64Url(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return toBase64Url(new Uint8Array(digest));
}

/**
 * Constant-time string comparison using byte-level XOR (UTF-8 encoded)
 * without early exit when lengths match.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  if (bytesA.byteLength !== bytesB.byteLength) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < bytesA.byteLength; i += 1) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Extracts a named cookie value from a raw Cookie HTTP header.
 */
export function readCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader || !name) {
    return null;
  }
  const prefix = `${name}=`;
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length);
    }
  }
  return null;
}

/**
 * Parses a comma-separated origin allowlist and guarantees fallbackOrigin is present.
 */
export function parseAllowedOrigins(
  configuredRaw: string | undefined,
  fallbackOrigin: string,
): readonly string[] {
  const configured = (configuredRaw ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');
  return configured.includes(fallbackOrigin) ? configured : [...configured, fallbackOrigin];
}

/**
 * Validates `return_to` strictly against relative internal paths or an exact origin allowlist.
 * Prevents open redirects, protocol-relative URLs (`//evil.com`), backslashes and credentials.
 */
export function validateReturnTo(
  candidate: string,
  allowedOrigins: readonly string[],
  fallbackPath = '/',
): string {
  const trimmed = candidate.trim();
  if (trimmed === '') {
    return fallbackPath;
  }

  // Reject control characters and backslashes used in redirect confusion attacks.
  if (/[\r\n\t\\]/.test(trimmed) || trimmed.startsWith('//')) {
    return fallbackPath;
  }

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return fallbackPath;
    }
    if (parsed.username !== '' || parsed.password !== '') {
      return fallbackPath;
    }
    if (!allowedOrigins.includes(parsed.origin)) {
      return fallbackPath;
    }
    return `${parsed.origin}${parsed.pathname}${parsed.search}`;
  } catch {
    return fallbackPath;
  }
}

/**
 * Builds a strict RFC 6265bis `__Host-` session cookie.
 * Guarantees host-only isolation (no `Domain` attribute), `Path=/`, `Secure`, `HttpOnly` and `SameSite=Lax`.
 */
export function buildHostOnlySessionCookie(
  opaqueToken: string,
  maxAgeSeconds: number,
  name = HOST_ONLY_SESSION_COOKIE_NAME,
): string {
  if (!name.startsWith('__Host-')) {
    throw new AuthDomainError(
      'INVALID_COOKIE_VALUE',
      'O cookie de sessão deve usar prefixo __Host-.',
    );
  }
  if (!/^[A-Za-z0-9._~-]{32,}$/.test(opaqueToken)) {
    throw new AuthDomainError(
      'INVALID_COOKIE_VALUE',
      'Token opaco inválido para cookie de sessão.',
    );
  }
  if (!Number.isInteger(maxAgeSeconds) || maxAgeSeconds < 0 || maxAgeSeconds > 60 * 60 * 24 * 30) {
    throw new AuthDomainError('INVALID_COOKIE_TTL', 'TTL do cookie fora do intervalo seguro.');
  }

  return `${name}=${opaqueToken}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`;
}

/**
 * Builds a clearing Set-Cookie header for host-only session logout.
 */
export function buildClearHostOnlySessionCookie(name = HOST_ONLY_SESSION_COOKIE_NAME): string {
  if (!name.startsWith('__Host-')) {
    throw new AuthDomainError(
      'INVALID_COOKIE_VALUE',
      'O cookie de sessão deve usar prefixo __Host-.',
    );
  }
  return `${name}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

/**
 * Generates an opaque cryptographically random token encoded in base64url.
 */
export function generateOpaqueToken(byteLength = 32): string {
  if (!Number.isInteger(byteLength) || byteLength < 16 || byteLength > 128) {
    throw new AuthDomainError('INVALID_PKCE_INPUT', 'Tamanho de token inválido.');
  }
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

/**
 * Hashes an opaque session or invite token with SHA-256 (base64url) before database storage.
 */
export async function hashOpaqueToken(opaqueToken: string): Promise<string> {
  if (opaqueToken.trim().length < 16) {
    throw new AuthDomainError('INVALID_PKCE_INPUT', 'Token curto demais para hash seguro.');
  }
  return sha256Base64Url(opaqueToken);
}

export interface PkcePair {
  readonly codeVerifier: string;
  readonly codeChallenge: string;
  readonly codeChallengeMethod: 'S256';
}

/**
 * Generates a PKCE S256 verifier/challenge pair using Web Crypto API.
 */
export async function createPkcePair(): Promise<PkcePair> {
  const codeVerifier = generateOpaqueToken(32);
  const codeChallenge = await sha256Base64Url(codeVerifier);
  return {
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: 'S256',
  };
}

/**
 * Verifies a PKCE S256 verifier against its stored challenge in constant time.
 */
export async function verifyPkceChallenge(
  codeVerifier: string,
  expectedChallenge: string,
): Promise<boolean> {
  if (codeVerifier.length < 43 || codeVerifier.length > 128 || expectedChallenge.length < 43) {
    return false;
  }
  const derived = await sha256Base64Url(codeVerifier);
  return constantTimeEqual(derived, expectedChallenge);
}

/**
 * Validates Origin and optional Sec-Fetch-Site headers for state-changing cookie requests.
 */
export function validateCsrfOrigin(
  requestOrigin: string | null,
  allowedOrigins: readonly string[],
  secFetchSite?: string | null,
): boolean {
  if (
    secFetchSite &&
    secFetchSite !== 'same-origin' &&
    secFetchSite !== 'same-site' &&
    secFetchSite !== 'none'
  ) {
    return false;
  }
  if (!requestOrigin) {
    return false;
  }
  return allowedOrigins.includes(requestOrigin);
}

const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_SALT_BYTES = 16;
const PBKDF2_KEY_BITS = 256;

function fromBase64Url(encoded: string): Uint8Array {
  const padded = encoded.replaceAll('-', '+').replaceAll('_', '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Hashes a user password using native Web Crypto PBKDF2-SHA256 (compatible with Cloudflare Workers).
 * Format: `pbkdf2_sha256$<iterations>$<salt_b64url>$<derived_b64url>`.
 */
export async function hashPassword(password: string): Promise<string> {
  if (password.length < 8 || password.length > 256) {
    throw new AuthDomainError('INVALID_PKCE_INPUT', 'A senha deve ter entre 8 e 256 caracteres.');
  }
  const salt = new Uint8Array(PBKDF2_SALT_BYTES);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations: PBKDF2_ITERATIONS,
    },
    keyMaterial,
    PBKDF2_KEY_BITS,
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(new Uint8Array(derived))}`;
}

/**
 * Verifies a password against a PBKDF2-SHA256 hash using constant-time comparison.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') {
    return false;
  }
  const iterations = Number(parts[1]);
  const saltB64 = parts[2] ?? '';
  const expectedB64 = parts[3] ?? '';
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 600_000) {
    return false;
  }
  try {
    const salt = fromBase64Url(saltB64);
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    const saltBuffer = new Uint8Array(salt);
    const derived = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt: saltBuffer,
        iterations,
      },
      keyMaterial,
      PBKDF2_KEY_BITS,
    );
    return constantTimeEqual(toBase64Url(new Uint8Array(derived)), expectedB64);
  } catch {
    return false;
  }
}
