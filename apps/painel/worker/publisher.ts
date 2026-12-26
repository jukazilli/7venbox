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
 * Executed by the Cloudflare Cron Trigger (`* / 15 * * * *`).
 * Uses transactional FOR UPDATE SKIP LOCKED claiming and never simulates success
 * when GITHUB_DISPATCH_TOKEN or GITHUB_REPO are unconfigured.
 */
export async function runScheduledPublisher(env: PainelEnv): Promise<{
  readonly claimed: number;
  readonly dispatched: number;
  readonly failed: number;
}> {
  const client = new Client({ connectionString: env.HYPERDRIVE.connectionString });
  await client.connect();

  let claimedItems: DueScheduleCandidate[] = [];
  let dispatched = 0;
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
          LIMIT 5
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

    const dispatchToken = env.GITHUB_DISPATCH_TOKEN?.trim() ?? '';
    const githubRepo = env.GITHUB_REPO?.trim() ?? '';

    for (const item of claimedItems) {
      if (!dispatchToken || !githubRepo) {
        await markScheduleOutcome(
          client,
          item,
          'failed',
          'Disparo automático pendente: GITHUB_DISPATCH_TOKEN ou GITHUB_REPO não configurados.',
        );
        failed += 1;
        continue;
      }

      try {
        const resp = await fetch(`https://api.github.com/repos/${githubRepo}/dispatches`, {
          method: 'POST',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${dispatchToken}`,
            'Content-Type': 'application/json',
            'User-Agent': 'satortenet-painel-cron/1.0',
          },
          body: JSON.stringify(buildDispatchPayload(item)),
        });

        if (resp.status === 204 || resp.ok) {
          await markScheduleOutcome(client, item, 'release_pending', null);
          dispatched += 1;
        } else {
          await markScheduleOutcome(
            client,
            item,
            'failed',
            `GitHub dispatch retornou status ${resp.status}.`,
          );
          failed += 1;
        }
      } catch (err) {
        await markScheduleOutcome(
          client,
          item,
          'failed',
          err instanceof Error ? err.message.slice(0, 240) : 'Falha de rede no disparo.',
        );
        failed += 1;
      }
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end();
  }

  return { claimed: claimedItems.length, dispatched, failed };
}

/**
 * Purges expired shared WhatsApp links and revoked links older than 24h.
 * Revoked links stay in table for 24h so the 24h per-IP rate-limit cannot be bypassed by revoking.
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
    await client.query('COMMIT');
    return { deleted: res.rowCount ?? 0 };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

async function markScheduleOutcome(
  client: Client,
  item: DueScheduleCandidate,
  nextStatus: 'release_pending' | 'failed',
  errorMessage: string | null,
): Promise<void> {
  await client.query('BEGIN');
  try {
    await client.query('SET LOCAL ROLE satortenet_app');
    await client.query(
      `UPDATE editorial_schedules
          SET status = $1,
              last_error = $2,
              lease_until = NULL
        WHERE id = $3`,
      [nextStatus, errorMessage, item.id],
    );
    await client.query(
      `INSERT INTO editorial_audit_logs (
         product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
       ) VALUES ($1, 'cron_publisher', 'cron-15m', 'schedule_dispatch', 'schedule', $2, $3, $4::jsonb)`,
      [
        item.product_id,
        item.id,
        nextStatus === 'release_pending' ? 'allowed' : 'failed',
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
