import type {
  AdminRole,
  EditorialProductId,
  EditorialSource,
  ReviewChecklist,
} from '@7venbox/editorial-core';

export interface AdminUser {
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: AdminRole;
  readonly authMethod?: string;
}

export interface OverviewData {
  readonly productId: string;
  readonly articles: {
    readonly total: number;
    readonly byStatus: Readonly<Record<string, number>>;
  };
  readonly scheduledCount: number;
  readonly activeRatingsCount: number;
  readonly mediaAssetsCount: number;
  readonly externalAnalytics: {
    readonly searchConsole: string | null;
    readonly bingWebmaster: string | null;
    readonly cloudflareWebAnalytics: string | null;
    readonly adSense: string | null;
  };
}

export interface ArticleListItem {
  readonly id: string;
  readonly product_id: EditorialProductId;
  readonly slug: string;
  readonly category: string;
  readonly cta_href: string;
  readonly cta_label: string;
  readonly status: string;
  readonly revision_number: number | null;
  readonly title: string | null;
  readonly revision_status: string | null;
  readonly ai_assisted: boolean | null;
  readonly next_publish_at_utc: string | null;
  readonly updated_at: string;
}

export interface ArticleRevision {
  readonly id: string;
  readonly revision_number: number;
  readonly status: string;
  readonly title: string;
  readonly seo_description: string;
  readonly excerpt: string;
  readonly markdown_body: string;
  readonly sources: readonly EditorialSource[];
  readonly author_name: string;
  readonly reviewer_name: string | null;
  readonly ai_assisted: boolean;
  readonly cover_media_slug: string | null;
  readonly cover_alt: string;
  readonly cover_rights: string;
  readonly content_sha256: string;
  readonly approved_at: string | null;
  readonly created_at: string;
}

export interface ArticleSchedule {
  readonly id: string;
  readonly revision_id: string;
  readonly publish_at_utc: string;
  readonly display_timezone: string;
  readonly status: string;
  readonly last_error: string | null;
}

export interface ArticleDetail {
  readonly article: {
    readonly id: string;
    readonly product_id: EditorialProductId;
    readonly slug: string;
    readonly category: string;
    readonly cta_href: string;
    readonly cta_label: string;
    readonly status: string;
    readonly current_revision_id: string | null;
  };
  readonly revisions: readonly ArticleRevision[];
  readonly schedules: readonly ArticleSchedule[];
}

export interface MediaAssetItem {
  readonly id: string;
  readonly product_id: string;
  readonly slug: string;
  readonly variant: string;
  readonly format: string;
  readonly r2_key: string;
  readonly mime_type: string;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly alt_text: string;
  readonly rights_note: string;
}

export interface RatingItem {
  readonly id: string;
  readonly product_id: string;
  readonly tool_id: string;
  readonly value: number;
  readonly comment: string | null;
  readonly status: string;
  readonly created_at: string;
}

export interface McpTokenItem {
  readonly id: string;
  readonly label: string;
  readonly client_name: string;
  readonly scopes: readonly string[];
  readonly allowed_products: readonly string[];
  readonly expires_at: string;
  readonly revoked_at: string | null;
  readonly last_used_at: string | null;
  readonly created_at: string;
}

export interface AuditLogItem {
  readonly id: string;
  readonly product_id: string;
  readonly actor_type: string;
  readonly actor_id: string;
  readonly action: string;
  readonly target_type: string;
  readonly target_id: string | null;
  readonly outcome: string;
  readonly created_at: string;
}

export type AdminApiResult<T> =
  | { readonly ok: true; readonly status: number; readonly data: T }
  | {
      readonly ok: false;
      readonly status: number;
      readonly error: string;
      readonly issues?: readonly string[];
    };

async function callAdmin<T>(url: string, init?: RequestInit): Promise<AdminApiResult<T>> {
  try {
    const resp = await fetch(url, {
      ...init,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
    });
    const ct = resp.headers.get('Content-Type') ?? '';
    if (!ct.includes('application/json')) {
      return {
        ok: false,
        status: resp.status,
        error: 'API administrativa indisponível neste ambiente.',
      };
    }
    const payload = (await resp.json()) as Record<string, unknown>;
    if (!resp.ok) {
      const error =
        typeof payload.error === 'string' && payload.error.trim()
          ? payload.error
          : 'Não foi possível concluir a operação.';
      const issues = Array.isArray(payload.issues)
        ? payload.issues.filter((i): i is string => typeof i === 'string')
        : undefined;
      return { ok: false, status: resp.status, error, ...(issues ? { issues } : {}) };
    }
    return { ok: true, status: resp.status, data: payload as T };
  } catch {
    return { ok: false, status: 0, error: 'Erro de conexão com o servidor.' };
  }
}

export function fetchAdminSession() {
  return callAdmin<{ authenticated: boolean; admin: AdminUser | null; authMode: string }>(
    '/api/v1/admin/session',
  );
}

export function adminLogin(email: string, password: string, turnstileToken?: string) {
  return callAdmin<{ admin: AdminUser }>('/api/v1/admin/login', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      ...(turnstileToken ? { turnstileToken } : {}),
    }),
  });
}

export function adminLogout() {
  return callAdmin<{ ok: boolean }>('/api/v1/admin/logout', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function fetchOverview(productId: EditorialProductId) {
  return callAdmin<OverviewData>(`/api/v1/admin/overview?product=${productId}`);
}

export function fetchArticles(productId: EditorialProductId, status = 'all') {
  return callAdmin<{ articles: readonly ArticleListItem[] }>(
    `/api/v1/admin/articles?product=${productId}&status=${encodeURIComponent(status)}`,
  );
}

export function fetchArticleDetail(articleId: string) {
  return callAdmin<ArticleDetail>(`/api/v1/admin/articles/${encodeURIComponent(articleId)}`);
}

export function createOrImportArticle(payload: Record<string, unknown>) {
  return callAdmin<{ articleId: string; revisionId: string; slug: string }>(
    '/api/v1/admin/articles',
    { method: 'POST', body: JSON.stringify(payload) },
  );
}

export function saveArticleRevision(articleId: string, payload: Record<string, unknown>) {
  return callAdmin<{ ok: boolean; revisionId: string; createdNew: boolean }>(
    `/api/v1/admin/articles/${encodeURIComponent(articleId)}/revisions`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
}

export function submitArticleReview(articleId: string) {
  return callAdmin<{ ok: boolean }>(
    `/api/v1/admin/articles/${encodeURIComponent(articleId)}/submit-review`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export function approveArticle(articleId: string, checklist: ReviewChecklist) {
  return callAdmin<{ ok: boolean; revisionId: string }>(
    `/api/v1/admin/articles/${encodeURIComponent(articleId)}/approve`,
    { method: 'POST', body: JSON.stringify({ checklist }) },
  );
}

export function scheduleArticle(articleId: string, localDateTime: string, timeZone: string) {
  return callAdmin<{ ok: boolean; scheduleId: string; publishAtUtcIso: string }>(
    `/api/v1/admin/articles/${encodeURIComponent(articleId)}/schedule`,
    { method: 'POST', body: JSON.stringify({ localDateTime, timeZone }) },
  );
}

export function cancelSchedule(scheduleId: string) {
  return callAdmin<{ ok: boolean }>(
    `/api/v1/admin/schedules/${encodeURIComponent(scheduleId)}/cancel`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export function fetchMediaAssets(productId: EditorialProductId) {
  return callAdmin<{ assets: readonly MediaAssetItem[] }>(
    `/api/v1/admin/media?product=${productId}`,
  );
}

export function uploadMediaAsset(payload: Record<string, unknown>) {
  return callAdmin<{ ok: boolean; id: string; r2Key: string; bytes: number }>(
    '/api/v1/admin/media',
    { method: 'POST', body: JSON.stringify(payload) },
  );
}

export function fetchRatings(productId: EditorialProductId) {
  return callAdmin<{ ratings: readonly RatingItem[] }>(
    `/api/v1/admin/ratings?product=${productId}`,
  );
}

export function moderateRating(ratingId: string, status: 'active' | 'removed_policy') {
  return callAdmin<{ ok: boolean; status: string }>(
    `/api/v1/admin/ratings/${encodeURIComponent(ratingId)}/moderate`,
    { method: 'POST', body: JSON.stringify({ status }) },
  );
}

export function fetchMcpTokens() {
  return callAdmin<{ tokens: readonly McpTokenItem[] }>('/api/v1/admin/mcp-tokens');
}

export function createMcpToken(payload: Record<string, unknown>) {
  return callAdmin<{
    id: string;
    label: string;
    tokenOnce: string;
    scopes: readonly string[];
    allowedProducts: readonly string[];
    expiresAt: string;
  }>('/api/v1/admin/mcp-tokens', { method: 'POST', body: JSON.stringify(payload) });
}

export function revokeMcpToken(tokenId: string) {
  return callAdmin<{ ok: boolean }>(
    `/api/v1/admin/mcp-tokens/${encodeURIComponent(tokenId)}/revoke`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export function fetchAuditLogs() {
  return callAdmin<{ logs: readonly AuditLogItem[] }>('/api/v1/admin/audit');
}
