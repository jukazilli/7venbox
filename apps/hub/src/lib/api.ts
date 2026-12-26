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
 * Auto-probe /api/v1/* by default on real domains, Workers and wrangler dev (:8787).
 * Skips auto-probe on static `astro preview` (127.0.0.1/localhost without :8787)
 * unless PUBLIC_API_ENABLED is explicitly set to 'true'.
 */
export function isApiAutoProbeEnabled(): boolean {
  if (import.meta.env.PUBLIC_API_ENABLED === 'false') {
    return false;
  }
  if (import.meta.env.PUBLIC_API_ENABLED === 'true') {
    return true;
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if ((host === '127.0.0.1' || host === 'localhost') && window.location.port !== '8787') {
      return false;
    }
  }
  return true;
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

export function fetchRatingsSummary(): Promise<ApiResult<RatingsSummaryMap>> {
  return requestJson<RatingsSummaryMap>('/api/v1/ratings-summary', { method: 'GET' });
}
