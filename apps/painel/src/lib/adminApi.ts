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

export interface EcosystemMetrics {
  readonly totalUsers: number;
  readonly verifiedUsers: number;
  readonly unverifiedUsers: number;
  readonly blockedUsers: number;
  readonly newUsers7d: number;
  readonly newUsers30d: number;
  readonly activeSessionsTotal: number;
  readonly activeSessionsByProduct: Readonly<Record<string, number>>;
  readonly savedActivitiesTotal: number;
  readonly savedActivitiesByTool: Readonly<Record<string, number>>;
  readonly activeSharedResults: number;
}

export interface EntitlementStats {
  readonly active: number;
  readonly expired: number;
  readonly revoked: number;
  readonly kiwifyActive: number;
  readonly manualActive: number;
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
  readonly entitlementStats?: EntitlementStats;
  readonly ecosystemMetrics?: EcosystemMetrics;
  readonly externalAnalytics: {
    readonly searchConsole: string | null;
    readonly bingWebmaster: string | null;
    readonly cloudflareWebAnalytics: string | null;
    readonly adSense: string | null;
  };
}

export interface AdminUserEntitlementDetail {
  readonly product_id: string;
  readonly status: 'active' | 'past_due' | 'revoked' | 'expired';
  readonly provider: 'kiwify' | 'manual';
  readonly expires_at: string | null;
}

export interface AdminUserRecord {
  readonly id: string;
  readonly email: string;
  readonly display_name: string;
  readonly email_verified: boolean;
  readonly status: 'active' | 'blocked';
  readonly blocked_at: string | null;
  readonly blocked_reason: string | null;
  readonly created_at: string;
  readonly last_login_at: string | null;
  readonly admin_role: AdminRole | null;
  readonly active_sessions_count: number;
  readonly active_products: readonly string[];
  readonly saved_activities_count: number;
  readonly active_entitlements?: readonly string[];
  readonly entitlements_detail?: readonly AdminUserEntitlementDetail[];
}

export interface WebhookEventItem {
  readonly id: string;
  readonly provider: string;
  readonly event_type: string;
  readonly order_id: string | null;
  readonly subscription_id: string | null;
  readonly customer_email: string | null;
  readonly signature_valid: boolean;
  readonly outcome: string;
  readonly processed_at: string;
}

export interface UsersListResponse {
  readonly summary: {
    readonly totalUsers: number;
    readonly verifiedUsers: number;
    readonly unverifiedUsers: number;
    readonly blockedUsers: number;
    readonly newUsers7d: number;
    readonly newUsers30d: number;
    readonly activeSessionsTotal: number;
  };
  readonly total: number;
  readonly limit: number;
  readonly offset: number;
  readonly users: readonly AdminUserRecord[];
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
  readonly focus_keyword?: string;
  readonly secondary_keywords?: readonly string[];
  readonly faq_items?: readonly { readonly question: string; readonly answer: string }[];
  readonly ad_policy?: 'adsense_standard' | 'house_cta_only' | 'no_ads';
  readonly reading_time_minutes?: number;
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
  readonly seoDiagnostic?: {
    readonly score: number;
    readonly wordCount: number;
    readonly readingTimeMinutes: number;
    readonly checks: readonly {
      readonly id: string;
      readonly label: string;
      readonly passed: boolean;
      readonly detail: string;
    }[];
    readonly warnings: readonly string[];
  } | null;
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

export function publishArticleNow(articleId: string) {
  return callAdmin<{ ok: boolean; manifestId: string; slug: string; publishedAt: string }>(
    `/api/v1/admin/articles/${encodeURIComponent(articleId)}/publish`,
    { method: 'POST', body: JSON.stringify({}) },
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

export function deleteMediaAsset(mediaId: string) {
  return callAdmin<{ ok: boolean; id: string; r2Key: string }>(
    `/api/v1/admin/media/${encodeURIComponent(mediaId)}`,
    { method: 'DELETE' },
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

export function fetchAdminUsers(params: {
  readonly q?: string;
  readonly status?: string;
  readonly limit?: number;
  readonly offset?: number;
}) {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.status && params.status !== 'all') qs.set('status', params.status);
  if (typeof params.limit === 'number') qs.set('limit', String(params.limit));
  if (typeof params.offset === 'number') qs.set('offset', String(params.offset));
  return callAdmin<UsersListResponse>(`/api/v1/admin/users?${qs.toString()}`);
}

export function blockAdminUser(userId: string, reason?: string) {
  return callAdmin<{ ok: boolean; status: string; revokedSessions: number }>(
    `/api/v1/admin/users/${encodeURIComponent(userId)}/block`,
    { method: 'POST', body: JSON.stringify({ ...(reason ? { reason } : {}) }) },
  );
}

export function unblockAdminUser(userId: string) {
  return callAdmin<{ ok: boolean; status: string }>(
    `/api/v1/admin/users/${encodeURIComponent(userId)}/unblock`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export function revokeAdminUserSessions(userId: string) {
  return callAdmin<{ ok: boolean; revokedSessions: number }>(
    `/api/v1/admin/users/${encodeURIComponent(userId)}/revoke-sessions`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export function grantAdminEntitlement(
  userId: string,
  productId = 'myfitpenpal',
  expiresInDays: number | null = 365,
) {
  return callAdmin<{ ok: boolean; productId: string; status: string; expiresAt: string | null }>(
    `/api/v1/admin/users/${encodeURIComponent(userId)}/entitlements/grant`,
    { method: 'POST', body: JSON.stringify({ productId, expiresInDays }) },
  );
}

export function revokeAdminEntitlement(userId: string, productId = 'myfitpenpal') {
  return callAdmin<{ ok: boolean; productId: string; status: string; revokedSessions: number }>(
    `/api/v1/admin/users/${encodeURIComponent(userId)}/entitlements/revoke`,
    { method: 'POST', body: JSON.stringify({ productId }) },
  );
}

export function fetchAdminWebhooks() {
  return callAdmin<{ webhooks: readonly WebhookEventItem[] }>('/api/v1/admin/webhooks');
}
