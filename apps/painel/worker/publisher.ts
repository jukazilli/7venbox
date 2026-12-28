import { Client } from 'pg';
import type { PainelEnv } from './auth.ts';

export interface DueScheduleCandidate {
  readonly id: string;
  readonly article_id: string;
  readonly revision_id: string;
  readonly product_id: string;
  readonly slug: string;
  readonly content_sha256: string;
  readonly idempotency_key: string;
  readonly publish_at_utc: Date;
}

export interface PublishRevisionResult {
  readonly manifestId: string;
  readonly articleId: string;
  readonly revisionId: string;
  readonly productId: string;
  readonly slug: string;
  readonly publishedAtIso: string;
}

export function isScheduleDue(publishAtUtcIso: string, nowIso: string): boolean {
  const publishMs = Date.parse(publishAtUtcIso);
  const nowMs = Date.parse(nowIso);
  if (Number.isNaN(publishMs) || Number.isNaN(nowMs)) {
    return false;
  }
  return publishMs <= nowMs;
}

export function buildDispatchPayload(item: DueScheduleCandidate) {
  return {
    event_type: 'editorial_publish',
    client_payload: {
      schedule_id: item.id,
      article_id: item.article_id,
      revision_id: item.revision_id,
      product_id: item.product_id,
      slug: item.slug,
      content_sha256: item.content_sha256,
      idempotency_key: item.idempotency_key,
    },
  };
}

/**
 * Publishes an already-approved editorial revision directly into `published_manifests`,
 * making it immediately visible to public blog Workers via Service Binding.
 * Must be executed inside an active transaction running as `satortenet_app` or in its own TX.
 */
export async function publishApprovedRevisionInTx(
  client: Client,
  params: {
    readonly articleId: string;
    readonly revisionId: string;
    readonly actorType: 'human_admin' | 'cron_publisher';
    readonly actorId: string;
    readonly scheduleId?: string | null;
  },
): Promise<PublishRevisionResult> {
  const rowRes = await client.query<{
    article_id: string;
    product_id: string;
    slug: string;
    category: string;
    cta_href: string;
    cta_label: string;
    revision_id: string;
    revision_number: number;
    revision_status: string;
    title: string;
    seo_description: string;
    excerpt: string;
    markdown_body: string;
    sources: unknown;
    author_name: string;
    reviewer_name: string | null;
    ai_assisted: boolean;
    cover_media_slug: string | null;
    cover_alt: string;
    cover_rights: string;
    focus_keyword: string;
    secondary_keywords: unknown;
    faq_items: unknown;
    ad_policy: string;
    reading_time_minutes: number;
    content_sha256: string;
    approved_at: Date | null;
  }>(
    `SELECT a.id AS article_id, a.product_id, a.slug, a.category, a.cta_href, a.cta_label,
            r.id AS revision_id, r.revision_number, r.status AS revision_status,
            r.title, r.seo_description, r.excerpt, r.markdown_body, r.sources,
            r.author_name, r.reviewer_name, r.ai_assisted,
            r.cover_media_slug, r.cover_alt, r.cover_rights,
            r.focus_keyword, r.secondary_keywords, r.faq_items,
            r.ad_policy, r.reading_time_minutes, r.content_sha256, r.approved_at
       FROM editorial_articles a
       JOIN editorial_revisions r ON r.id = $2 AND r.article_id = a.id
      WHERE a.id = $1
      LIMIT 1`,
    [params.articleId, params.revisionId],
  );

  const row = rowRes.rows[0];
  if (!row) {
    throw new Error('Artigo ou revisão não encontrado para publicação.');
  }
  if (row.revision_status !== 'approved') {
    throw new Error('Somente revisões aprovadas por humano podem ser publicadas.');
  }

  const publishedAtIso = new Date().toISOString();
  const manifestJson = {
    productId: row.product_id,
    articleId: row.article_id,
    revisionId: row.revision_id,
    revisionNumber: row.revision_number,
    slug: row.slug,
    category: row.category,
    ctaHref: row.cta_href,
    ctaLabel: row.cta_label,
    title: row.title,
    seoDescription: row.seo_description,
    excerpt: row.excerpt,
    markdownBody: row.markdown_body,
    sources: Array.isArray(row.sources) ? row.sources : [],
    authorName: row.author_name,
    reviewerName: row.reviewer_name,
    aiAssisted: row.ai_assisted,
    coverMediaSlug: row.cover_media_slug,
    coverAlt: row.cover_alt,
    coverRights: row.cover_rights,
    focusKeyword: row.focus_keyword,
    secondaryKeywords: Array.isArray(row.secondary_keywords) ? row.secondary_keywords : [],
    faqItems: Array.isArray(row.faq_items) ? row.faq_items : [],
    adPolicy: row.ad_policy,
    readingTimeMinutes: row.reading_time_minutes,
    contentSha256: row.content_sha256,
    approvedAt: row.approved_at ? row.approved_at.toISOString() : null,
    publishedAt: publishedAtIso,
  };

  const manifestRes = await client.query<{ id: string }>(
    `INSERT INTO published_manifests (
       product_id, article_id, revision_id, slug, content_sha256, manifest_json,
       verified_http_status, published_at
     ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, 200, $7::timestamptz)
     RETURNING id`,
    [
      row.product_id,
      row.article_id,
      row.revision_id,
      row.slug,
      row.content_sha256,
      JSON.stringify(manifestJson),
      publishedAtIso,
    ],
  );
  const manifestId = manifestRes.rows[0]?.id ?? '';

  await client.query(
    `UPDATE editorial_articles
        SET status = 'published',
            published_revision_id = $2
      WHERE id = $1`,
    [row.article_id, row.revision_id],
  );

  if (params.scheduleId) {
    await client.query(
      `UPDATE editorial_schedules
          SET status = 'published',
              published_at_utc = $2::timestamptz,
              lease_until = NULL,
              last_error = NULL
        WHERE id = $1`,
      [params.scheduleId, publishedAtIso],
    );
  }

  await client.query(
    `INSERT INTO editorial_audit_logs (
       product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
     ) VALUES ($1, $2, $3, 'publish_manifest', 'manifest', $4, 'allowed', $5::jsonb)`,
    [
      row.product_id,
      params.actorType,
      params.actorId,
      manifestId,
      JSON.stringify({
        articleId: row.article_id,
        revisionId: row.revision_id,
        slug: row.slug,
        scheduleId: params.scheduleId ?? null,
      }),
    ],
  );

  return {
    manifestId,
    articleId: row.article_id,
    revisionId: row.revision_id,
    productId: row.product_id,
    slug: row.slug,
    publishedAtIso,
  };
}

/**
 * Executed by the Cloudflare Cron Trigger (`* / 15 * * * *`).
 * Uses transactional FOR UPDATE SKIP LOCKED claiming and publishes approved due revisions
 * directly to `published_manifests` so edge blogs pick them up automatically (zero GitHub rebuild needed).
 */
export async function runScheduledPublisher(env: PainelEnv): Promise<{
  readonly claimed: number;
  readonly published: number;
  readonly failed: number;
}> {
  const client = new Client({ connectionString: env.HYPERDRIVE.connectionString });
  await client.connect();

  let claimedItems: DueScheduleCandidate[] = [];
  let published = 0;
  let failed = 0;

  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE satortenet_app');
    const claimRes = await client.query<DueScheduleCandidate>(
      `WITH due AS (
         SELECT s.id
           FROM editorial_schedules s
           JOIN editorial_revisions r ON r.id = s.revision_id
          WHERE s.status = 'scheduled'
            AND s.publish_at_utc <= now()
            AND r.status = 'approved'
          ORDER BY s.publish_at_utc ASC
          LIMIT 10
          FOR UPDATE OF s SKIP LOCKED
       )
       UPDATE editorial_schedules s
          SET status = 'claimed',
              lease_until = now() + interval '10 minutes',
              attempt_count = s.attempt_count + 1
         FROM due, editorial_articles a, editorial_revisions r
        WHERE s.id = due.id
          AND a.id = s.article_id
          AND r.id = s.revision_id
        RETURNING s.id, s.article_id, s.revision_id, a.product_id, a.slug,
                  r.content_sha256, s.idempotency_key, s.publish_at_utc`,
    );
    claimedItems = claimRes.rows;
    await client.query('COMMIT');

    for (const item of claimedItems) {
      await client.query('BEGIN');
      try {
        await client.query('SET LOCAL ROLE satortenet_app');
        await publishApprovedRevisionInTx(client, {
          articleId: item.article_id,
          revisionId: item.revision_id,
          actorType: 'cron_publisher',
          actorId: 'cron-15m',
          scheduleId: item.id,
        });
        await client.query('COMMIT');
        published += 1;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        const msg = err instanceof Error ? err.message.slice(0, 240) : 'Falha ao publicar revisão.';
        await markScheduleFailed(client, item, msg);
        failed += 1;
      }
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end();
  }

  return { claimed: claimedItems.length, published, failed };
}

/**
 * Purges expired shared WhatsApp links and revoked links older than 24h.
 */
export async function cleanupExpiredShares(env: PainelEnv): Promise<{ readonly deleted: number }> {
  const client = new Client({ connectionString: env.HYPERDRIVE.connectionString });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE satortenet_app');
    const res = await client.query(
      `DELETE FROM shared_results
        WHERE expires_at <= now()
           OR (revoked_at IS NOT NULL AND revoked_at <= now() - interval '24 hours')`,
    );
    await client.query('COMMIT');
    return { deleted: res.rowCount ?? 0 };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

/**
 * Purges hashed auth rate-limit records older than 25 hours so the table stays tiny
 * while keeping full 24h registration and lockout windows intact.
 */
export async function cleanupAuthRateLimits(env: PainelEnv): Promise<{ readonly deleted: number }> {
  const client = new Client({ connectionString: env.HYPERDRIVE.connectionString });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE satortenet_app');
    const res = await client.query(
      `DELETE FROM auth_rate_limits WHERE created_at <= now() - interval '25 hours'`,
    );
    await client.query(
      `DELETE FROM email_otp_tokens WHERE expires_at <= now() - interval '24 hours'`,
    );
    await client.query(
      `DELETE FROM sso_authorization_codes WHERE expires_at <= now() - interval '24 hours'`,
    );
    await client.query(
      `DELETE FROM oidc_auth_states WHERE expires_at <= now() - interval '24 hours'`,
    );
    await client.query(
      `DELETE FROM editorial_oauth_codes WHERE expires_at <= now() - interval '24 hours'`,
    );
    await client.query('COMMIT');
    return { deleted: res.rowCount ?? 0 };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

async function markScheduleFailed(
  client: Client,
  item: DueScheduleCandidate,
  errorMessage: string,
): Promise<void> {
  await client.query('BEGIN');
  try {
    await client.query('SET LOCAL ROLE satortenet_app');
    await client.query(
      `UPDATE editorial_schedules
          SET status = 'failed',
              last_error = $1,
              lease_until = NULL
        WHERE id = $2`,
      [errorMessage, item.id],
    );
    await client.query(
      `INSERT INTO editorial_audit_logs (
         product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
       ) VALUES ($1, 'cron_publisher', 'cron-15m', 'schedule_publish_failed', 'schedule', $2, 'failed', $3::jsonb)`,
      [
        item.product_id,
        item.id,
        JSON.stringify({
          slug: item.slug,
          revisionId: item.revision_id,
          idempotencyKey: item.idempotency_key,
          error: errorMessage,
        }),
      ],
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}
