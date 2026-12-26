export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
}

export interface SessionResponse {
  readonly authenticated: boolean;
  readonly user: AuthUser | null;
}

export interface ProductRatingSummary {
  readonly total: number;
  readonly media: number | null;
  readonly minPublicCount: number;
}

export type RatingsSummaryMap = Readonly<Record<string, ProductRatingSummary>>;

export type ApiResult<T> =
  | { readonly ok: true; readonly status: number; readonly data: T }
  | { readonly ok: false; readonly status: number; readonly error: string };

/**
 * Only auto-probe /api/v1/* on mount when running behind the Worker API.
 * Prevents spurious 404 console errors during static `astro preview` runs.
 */
export function isApiAutoProbeEnabled(): boolean {
  return import.meta.env.PUBLIC_API_ENABLED === 'true';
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

    const contentType = response.headers.get('Content-Type') ?? '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        status: response.status,
        error:
          response.status === 404
            ? 'Este recurso precisa da API ativa para responder.'
            : 'Resposta inesperada do servidor. Tente novamente.',
      };
    }

    const payload = (await response.json()) as Record<string, unknown>;
    if (!response.ok) {
      const message =
        typeof payload.error === 'string' && payload.error.trim() !== ''
          ? payload.error
          : 'Não foi possível concluir a solicitação.';
      return { ok: false, status: response.status, error: message };
    }

    return { ok: true, status: response.status, data: payload as T };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Sem conexão com o servidor no momento. Tente novamente em instantes.',
    };
  }
}

export function fetchSession(): Promise<ApiResult<SessionResponse>> {
  return requestJson<SessionResponse>('/api/v1/auth/session', { method: 'GET' });
}

export function loginUser(payload: {
  readonly email: string;
  readonly password: string;
  readonly turnstileToken?: string;
}): Promise<ApiResult<{ readonly user: AuthUser }>> {
  return requestJson<{ readonly user: AuthUser }>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerUser(payload: {
  readonly displayName: string;
  readonly email: string;
  readonly password: string;
  readonly turnstileToken?: string;
}): Promise<ApiResult<{ readonly user: AuthUser }>> {
  return requestJson<{ readonly user: AuthUser }>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutUser(): Promise<ApiResult<{ readonly ok: boolean }>> {
  return requestJson<{ readonly ok: boolean }>('/api/v1/auth/logout', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function fetchRatingsSummary(): Promise<ApiResult<RatingsSummaryMap>> {
  return requestJson<RatingsSummaryMap>('/api/v1/ratings-summary', { method: 'GET' });
}
