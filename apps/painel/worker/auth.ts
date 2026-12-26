import type { Client } from 'pg';
import {
  HOST_ONLY_SESSION_COOKIE_NAME,
  evaluateSessionState,
  hashOpaqueToken,
  type ProductId,
  type ProductSession,
} from '@7venbox/auth-core';
import type { AdminRole } from '@7venbox/editorial-core';

export interface PainelEnv {
  readonly ASSETS: Fetcher;
  readonly MEDIA_BUCKET: R2Bucket;
  readonly HYPERDRIVE: Hyperdrive;
  readonly PRODUCT_ID: ProductId;
  readonly AUTH_MODE: string;
  readonly ALLOWED_ORIGINS: string;
  readonly ACCESS_TEAM_DOMAIN?: string;
  readonly ACCESS_AUD?: string;
  readonly GITHUB_DISPATCH_TOKEN?: string;
  readonly GITHUB_REPO?: string;
  readonly TURNSTILE_SECRET_KEY?: string;
  readonly TURNSTILE_HOSTNAMES?: string;
}

export interface AuthenticatedAdmin {
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: AdminRole;
  readonly authMethod: 'cloudflare_access' | 'owner_session';
}

const ROLE_WEIGHT: Readonly<Record<AdminRole, number>> = {
  viewer: 1,
  editor: 2,
  owner: 3,
};

export function hasRequiredAdminRole(actual: AdminRole, minimum: AdminRole): boolean {
  return ROLE_WEIGHT[actual] >= ROLE_WEIGHT[minimum];
}

export function readCookie(request: Request, name: string): string | null {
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

function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

interface JwkKey extends JsonWebKey {
  readonly kid?: string;
}

interface JwksPayload {
  readonly keys?: readonly JwkKey[];
}

interface AccessJwtPayload {
  readonly email?: unknown;
  readonly aud?: unknown;
  readonly exp?: unknown;
  readonly nbf?: unknown;
}

/**
 * Cryptographically verifies a Cloudflare Access RS256 JWT assertion against the team's JWKS.
 */
export async function verifyCloudflareAccessJwt(
  jwt: string,
  teamDomain: string,
  expectedAud: string,
): Promise<{ readonly email: string } | null> {
  const segments = jwt.split('.');
  if (segments.length !== 3) {
    return null;
  }
  const [headerSeg, payloadSeg, sigSeg] = segments;
  if (!headerSeg || !payloadSeg || !sigSeg) {
    return null;
  }

  let header: { alg?: string; kid?: string };
  let payload: AccessJwtPayload;
  try {
    header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(headerSeg))) as {
      alg?: string;
      kid?: string;
    };
    payload = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(payloadSeg)),
    ) as AccessJwtPayload;
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return null;
  }
  if (typeof payload.nbf === 'number' && payload.nbf > nowSec) {
    return null;
  }

  const audMatches =
    payload.aud === expectedAud ||
    (Array.isArray(payload.aud) && payload.aud.includes(expectedAud));
  if (!audMatches) {
    return null;
  }

  if (typeof payload.email !== 'string' || !payload.email.includes('@')) {
    return null;
  }

  try {
    const jwksResp = await fetch(`https://${teamDomain}/cdn-cgi/access/certs`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!jwksResp.ok) {
      return null;
    }
    const jwks = (await jwksResp.json()) as JwksPayload;
    const jwk = jwks.keys?.find((key) => key.kid === header.kid);
    if (!jwk) {
      return null;
    }

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const signingData = new TextEncoder().encode(`${headerSeg}.${payloadSeg}`);
    const signature = base64UrlToBytes(sigSeg);
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      signature,
      signingData,
    );
    if (!valid) {
      return null;
    }

    return { email: payload.email.trim().toLowerCase() };
  } catch {
    return null;
  }
}

/**
 * Fail-closed admin authentication supporting:
 * 1) `cloudflare_access` (production Zero Trust JWT + editorial_admin_roles allowlist)
 * 2) `owner_session` (staging PBKDF2 host-only cookie session + editorial_admin_roles allowlist)
 */
export async function authenticateAdmin(
  client: Client,
  request: Request,
  env: PainelEnv,
): Promise<AuthenticatedAdmin | null> {
  if (env.AUTH_MODE === 'cloudflare_access') {
    const teamDomain = env.ACCESS_TEAM_DOMAIN?.trim() ?? '';
    const expectedAud = env.ACCESS_AUD?.trim() ?? '';
    const jwt = request.headers.get('Cf-Access-Jwt-Assertion')?.trim() ?? '';
    if (!teamDomain || !expectedAud || !jwt) {
      return null;
    }
    const verified = await verifyCloudflareAccessJwt(jwt, teamDomain, expectedAud);
    if (!verified) {
      return null;
    }
    const roleRes = await client.query<{
      user_id: string;
      email: string;
      role: AdminRole;
      display_name: string;
    }>(
      `SELECT r.user_id, r.email, r.role, u.display_name
         FROM editorial_admin_roles r
         JOIN users u ON u.id = r.user_id
        WHERE lower(r.email) = $1 AND r.status = 'active' AND u.deleted_at IS NULL AND u.status = 'active'
        LIMIT 1`,
      [verified.email],
    );
    const row = roleRes.rows[0];
    if (!row) {
      return null;
    }
    return {
      userId: row.user_id,
      email: row.email,
      displayName: row.display_name,
      role: row.role,
      authMethod: 'cloudflare_access',
    };
  }

  if (env.AUTH_MODE === 'owner_session') {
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
      role: AdminRole;
    }>(
      `SELECT s.id, s.user_id, s.product_id, s.token_hash, s.issued_at, s.expires_at, s.revoked_at,
              u.email, u.display_name, r.role
         FROM product_sessions s
         JOIN users u ON u.id = s.user_id
         JOIN editorial_admin_roles r ON r.user_id = u.id
        WHERE s.token_hash = $1
          AND r.status = 'active'
          AND u.deleted_at IS NULL
          AND u.status = 'active'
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
    if (evaluateSessionState(session, 'painel', new Date().toISOString()) !== 'authenticated') {
      return null;
    }
    return {
      userId: row.user_id,
      email: row.email,
      displayName: row.display_name,
      role: row.role,
      authMethod: 'owner_session',
    };
  }

  return null;
}
