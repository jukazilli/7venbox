export interface AccountUser {
  readonly id: string;
  readonly email: string;
  readonly emailVerified: boolean;
  readonly displayName: string;
}

export interface IntegrationCatalogItem {
  readonly sourceProduct: string;
  readonly targetProduct: string;
  readonly scope: string;
  readonly purpose: string;
  readonly available: boolean;
}

export interface IntegrationGrantItem {
  readonly id: string;
  readonly source_product: string;
  readonly target_product: string;
  readonly scopes: readonly string[];
  readonly purpose: string;
  readonly granted_at: string;
}

export interface AccountEntitlementItem {
  readonly id: string;
  readonly product_id: string;
  readonly provider: 'kiwify' | 'manual';
  readonly external_order_id: string | null;
  readonly external_subscription_id: string | null;
  readonly status: 'active' | 'past_due' | 'revoked' | 'expired';
  readonly granted_at: string;
  readonly expires_at: string | null;
  readonly revoked_at: string | null;
  readonly revoked_reason: string | null;
}

export interface AccountDownloadItem {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly product_id: string;
  readonly granted_at: string;
  readonly downloadUrl: string;
}

export type ApiResult<T> =
  | { readonly ok: true; readonly status: number; readonly data: T }
  | {
      readonly ok: false;
      readonly status: number;
      readonly error: string;
      readonly code?: string;
      readonly email?: string;
    };

/**
 * Auto-probe /api/v1/* by default in production, staging, dev and E2E.
 * Only disable when PUBLIC_API_ENABLED is explicitly set to 'false'.
 */
export function isApiAutoProbeEnabled(): boolean {
  return import.meta.env.PUBLIC_API_ENABLED !== 'false';
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      ...init,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
    });
    const ct = response.headers.get('Content-Type') ?? '';
    if (!ct.includes('application/json')) {
      return {
        ok: false,
        status: response.status,
        error: 'Serviço indisponível neste ambiente.',
      };
    }
    const payload = (await response.json()) as Record<string, unknown>;
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error:
          typeof payload.error === 'string' && payload.error.trim()
            ? payload.error
            : 'Não foi possível concluir a operação.',
        ...(typeof payload.code === 'string' ? { code: payload.code } : {}),
        ...(typeof payload.email === 'string' ? { email: payload.email } : {}),
      };
    }
    return { ok: true, status: response.status, data: payload as T };
  } catch {
    return { ok: false, status: 0, error: 'Erro de conexão. Tente novamente.' };
  }
}

export function fetchSession() {
  return requestJson<{ authenticated: boolean; user: AccountUser | null }>('/api/v1/auth/session');
}

export function registerAccount(payload: {
  displayName: string;
  email: string;
  password: string;
  turnstileToken?: string;
}) {
  return requestJson<{ ok: boolean; requiresVerification: boolean; email: string }>(
    '/api/v1/auth/register',
    { method: 'POST', body: JSON.stringify(payload) },
  );
}

export function verifyEmailOtp(payload: { email: string; code: string }) {
  return requestJson<{ ok: boolean; user: AccountUser }>('/api/v1/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function resendOtp(payload: {
  email: string;
  purpose: 'verify_email' | 'reset_password';
  turnstileToken?: string;
}) {
  return requestJson<{ ok: boolean; message: string }>('/api/v1/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload: {
  email: string;
  password: string;
  turnstileToken?: string;
}) {
  return requestJson<{ user: AccountUser }>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function requestPasswordResetOtp(payload: { email: string; turnstileToken?: string }) {
  return requestJson<{ ok: boolean; message: string }>('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function resetPasswordWithOtp(payload: {
  email: string;
  code: string;
  newPassword: string;
}) {
  return requestJson<{ ok: boolean }>('/api/v1/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutAccount() {
  return requestJson<{ ok: boolean }>('/api/v1/auth/logout', { method: 'POST', body: '{}' });
}

export function logoutAllSessions() {
  return requestJson<{ ok: boolean }>('/api/v1/auth/logout-all', { method: 'POST', body: '{}' });
}

export function updateProfile(displayName: string) {
  return requestJson<{ user: AccountUser }>('/api/v1/account/profile', {
    method: 'PATCH',
    body: JSON.stringify({ displayName }),
  });
}

export function fetchIntegrations() {
  return requestJson<{
    catalog: readonly IntegrationCatalogItem[];
    grants: readonly IntegrationGrantItem[];
  }>('/api/v1/account/integrations');
}

export function fetchEntitlements() {
  return requestJson<{ entitlements: readonly AccountEntitlementItem[] }>(
    '/api/v1/account/entitlements',
  );
}

export function fetchDownloads() {
  return requestJson<{ downloads: readonly AccountDownloadItem[] }>('/api/v1/account/downloads');
}

export function grantIntegration(sourceProduct: string, targetProduct: string) {
  return requestJson<{ ok: boolean; id: string }>('/api/v1/account/integrations', {
    method: 'POST',
    body: JSON.stringify({ sourceProduct, targetProduct }),
  });
}

export function revokeIntegration(grantId: string) {
  return requestJson<{ ok: boolean }>(
    `/api/v1/account/integrations/${encodeURIComponent(grantId)}`,
    {
      method: 'DELETE',
    },
  );
}

export function authorizeSso(payload: {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state: string;
}) {
  return requestJson<{ redirectUrl: string }>('/api/v1/sso/authorize', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
