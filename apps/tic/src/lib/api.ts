import type { ToolExportSnapshot } from '@7venbox/tic-domain';

export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
}

export interface SessionResponse {
  readonly authenticated: boolean;
  readonly user: AuthUser | null;
}

export interface SavedActivityItem {
  readonly id: string;
  readonly tool_id: string;
  readonly rule_version: string;
  readonly title: string;
  readonly snapshot: Record<string, unknown>;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface RatingSummary {
  readonly toolId: string;
  readonly count: number;
  readonly average: number | null;
  readonly minPublicCount: number;
}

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
      error: 'Sem conexão com o servidor no momento. Seus cálculos locais continuam funcionando.',
    };
  }
}

export function fetchSession(): Promise<ApiResult<SessionResponse>> {
  return requestJson<SessionResponse>('/api/v1/auth/session', { method: 'GET' });
}

export function logoutUser(): Promise<ApiResult<{ readonly ok: boolean }>> {
  return requestJson<{ readonly ok: boolean }>('/api/v1/auth/logout', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function listActivities(): Promise<
  ApiResult<{ readonly activities: readonly SavedActivityItem[] }>
> {
  return requestJson<{ readonly activities: readonly SavedActivityItem[] }>('/api/v1/activities', {
    method: 'GET',
  });
}

export function createActivity(payload: {
  readonly toolId: string;
  readonly title: string;
  readonly ruleVersion: string;
  readonly snapshot: Record<string, unknown>;
}): Promise<
  ApiResult<{
    readonly activity: { readonly id: string; readonly title: string; readonly tool_id: string };
  }>
> {
  return requestJson('/api/v1/activities', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteActivity(id: string): Promise<ApiResult<{ readonly ok: boolean }>> {
  return requestJson<{ readonly ok: boolean }>(`/api/v1/activities/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function fetchRatingSummary(toolId: string): Promise<ApiResult<RatingSummary>> {
  return requestJson<RatingSummary>(`/api/v1/ratings?tool=${encodeURIComponent(toolId)}`, {
    method: 'GET',
  });
}

export function submitToolRating(payload: {
  readonly toolId: string;
  readonly value: number;
  readonly resultEventId: string;
  readonly comment?: string;
  readonly turnstileToken?: string;
}): Promise<ApiResult<{ readonly ok: boolean; readonly summary: RatingSummary }>> {
  return requestJson('/api/v1/ratings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface CreateShareResponse {
  readonly token: string;
  readonly url: string;
  readonly expiresAtIso: string;
}

export function createShareLink(
  snapshot: ToolExportSnapshot,
): Promise<ApiResult<CreateShareResponse>> {
  return requestJson<CreateShareResponse>('/api/v1/shares', {
    method: 'POST',
    body: JSON.stringify({
      toolId: snapshot.toolId ?? 'escalas',
      snapshot,
    }),
  });
}

export function revokeShareLink(token: string): Promise<ApiResult<{ readonly ok: boolean }>> {
  return requestJson<{ readonly ok: boolean }>(`/api/v1/shares/${encodeURIComponent(token)}`, {
    method: 'DELETE',
  });
}
