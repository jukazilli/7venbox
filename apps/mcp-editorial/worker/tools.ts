import type { Client } from 'pg';
import {
  DEFAULT_EDITORIAL_TIMEZONE,
  EditorialError,
  assertCanScheduleRevision,
  computeContentSha256,
  localDateTimeToUtcIso,
  normalizeSlug,
  type EditorialSource,
} from '@7venbox/editorial-core';
import { suggestEditorialSlots, type McpTokenContext, type McpToolExecutor } from './protocol.ts';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseSources(raw: unknown): readonly EditorialSource[] {
  if (!Array.isArray(raw)) return [];
  const out: EditorialSource[] = [];
  for (const item of raw) {
    if (typeof item === 'object' && item !== null) {
      const rec = item as Record<string, unknown>;
      const label = typeof rec.label === 'string' ? rec.label.trim() : '';
      const url = typeof rec.url === 'string' ? rec.url.trim() : '';
      const checkedAt =
        typeof rec.checkedAt === 'string' && rec.checkedAt.trim()
          ? rec.checkedAt.trim()
          : new Date().toISOString().slice(0, 10);
      if (label && url) out.push({ label, url, checkedAt });
    }
  }
  return out;
}

async function audit(
  client: Client,
  params: {
    readonly productId: string;
    readonly actorId: string;
    readonly action: string;
    readonly targetType: string;
    readonly targetId?: string | null;
    readonly outcome: 'allowed' | 'denied' | 'failed';
    readonly metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO editorial_audit_logs (
       product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
     ) VALUES ($1, 'mcp_client', $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      params.productId,
      params.actorId,
      params.action,
      params.targetType,
      params.targetId ?? null,
      params.outcome,
      JSON.stringify(params.metadata ?? {}),
    ],
  );
}

async function withAppTx<T>(client: Client, fn: () => Promise<T>): Promise<T> {
  await client.query('BEGIN');
  try {
    await client.query('SET LOCAL ROLE satortenet_app');
    const result = await fn();
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

export function createMcpExecutors(client: Client): Readonly<Record<string, McpToolExecutor>> {
  return {
    listar_pautas: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const status = typeof args.status === 'string' ? args.status.trim() : '';
        const params: unknown[] = [productId];
        const statusClause = status && status !== 'all' ? ` AND a.status = $2` : '';
        if (statusClause) params.push(status);

        const res = await client.query(
          `SELECT a.id, a.slug, a.category, a.status, r.revision_number, r.title, r.status AS revision_status
             FROM editorial_articles a
             LEFT JOIN editorial_revisions r ON r.id = a.current_revision_id
            WHERE a.product_id = $1${statusClause}
            ORDER BY a.updated_at DESC
            LIMIT 50`,
          params,
        );
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_listar_pautas',
          targetType: 'article',
          outcome: 'allowed',
          metadata: { count: res.rows.length },
        });
        return { productId, items: res.rows };
      }),

    consultar_artigo: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const slug = typeof args.slug === 'string' ? args.slug.trim() : '';
        const articleId = typeof args.articleId === 'string' ? args.articleId.trim() : '';

        if (!slug && !UUID_PATTERN.test(articleId)) {
          throw new EditorialError('INVALID_QUERY', 'Informe slug ou articleId válido.');
        }

        const artRes = slug
          ? await client.query(
              `SELECT id, product_id, slug, category, cta_href, cta_label, status, current_revision_id
                 FROM editorial_articles WHERE product_id = $1 AND slug = $2 LIMIT 1`,
              [productId, slug],
            )
          : await client.query(
              `SELECT id, product_id, slug, category, cta_href, cta_label, status, current_revision_id
                 FROM editorial_articles WHERE product_id = $1 AND id = $2 LIMIT 1`,
              [productId, articleId],
            );
        const article = artRes.rows[0];
        if (!article) {
          throw new EditorialError('NOT_FOUND', 'Artigo não encontrado.');
        }

        const revRes = await client.query(
          `SELECT id, revision_number, status, title, seo_description, excerpt, markdown_body,
                  sources, author_name, ai_assisted, cover_alt, content_sha256, approved_at
             FROM editorial_revisions WHERE article_id = $1 ORDER BY revision_number DESC LIMIT 10`,
          [article.id],
        );
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_consultar_artigo',
          targetType: 'article',
          targetId: String(article.id),
          outcome: 'allowed',
        });
        return { article, revisions: revRes.rows };
      }),

    consultar_agenda: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const res = await client.query(
          `SELECT s.id, s.article_id, a.slug, s.revision_id, s.publish_at_utc,
                  s.display_timezone, s.status, s.last_error
             FROM editorial_schedules s
             JOIN editorial_articles a ON a.id = s.article_id
            WHERE a.product_id = $1
            ORDER BY s.publish_at_utc ASC
            LIMIT 50`,
          [productId],
        );
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_consultar_agenda',
          targetType: 'schedule',
          outcome: 'allowed',
        });
        return { productId, schedules: res.rows };
      }),

    consultar_metricas_agregadas: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const artCounts = await client.query<{ status: string; count: number }>(
          `SELECT status, COUNT(*)::int AS count FROM editorial_articles WHERE product_id = $1 GROUP BY status`,
          [productId],
        );
        const ratingStats = await client.query<{
          tool_id: string;
          count: number;
          avg: number | null;
        }>(
          `SELECT tool_id, COUNT(*)::int AS count, AVG(value)::float AS avg
             FROM tool_ratings
            WHERE product_id = $1 AND status = 'active'
            GROUP BY tool_id`,
          [productId],
        );
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_consultar_metricas',
          targetType: 'metrics',
          outcome: 'allowed',
        });
        return {
          productId,
          articlesByStatus: artCounts.rows,
          ratings: ratingStats.rows.map((r) => ({
            toolId: r.tool_id,
            count: r.count,
            average: r.count >= 10 && r.avg !== null ? Math.round(r.avg * 10) / 10 : null,
          })),
        };
      }),

    criar_rascunho: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const title = typeof args.title === 'string' ? args.title.trim() : '';
        const slug = normalizeSlug(
          typeof args.slug === 'string' && args.slug.trim() ? args.slug : title,
        );
        const category =
          typeof args.category === 'string' && args.category.trim()
            ? args.category.trim()
            : 'Geral';
        const seoDescription =
          typeof args.seoDescription === 'string' ? args.seoDescription.trim() : '';
        const markdownBody = typeof args.markdownBody === 'string' ? args.markdownBody.trim() : '';
        const ctaHref =
          typeof args.ctaHref === 'string' && args.ctaHref.trim() ? args.ctaHref.trim() : '/';
        const ctaLabel =
          typeof args.ctaLabel === 'string' && args.ctaLabel.trim()
            ? args.ctaLabel.trim()
            : 'Abrir ferramenta';
        const coverAlt = typeof args.coverAlt === 'string' ? args.coverAlt.trim() : '';
        const sources = parseSources(args.sources);

        if (title.length < 5 || slug.length < 3 || seoDescription.length < 10) {
          throw new EditorialError('INVALID_DRAFT', 'Título, slug ou descrição SEO inválidos.');
        }

        const sha = await computeContentSha256(`${title}\n${seoDescription}\n${markdownBody}`);
        const artRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_articles (product_id, slug, category, cta_href, cta_label, status, created_by)
           VALUES ($1, $2, $3, $4, $5, 'draft', $6)
           RETURNING id`,
          [productId, slug, category, ctaHref, ctaLabel, `mcp:${token.clientName}`],
        );
        const articleId = artRes.rows[0]?.id ?? '';
        const revRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_revisions (
             article_id, revision_number, status, title, seo_description, excerpt, markdown_body,
             sources, author_name, ai_assisted, cover_alt, cover_rights, content_sha256, created_by
           ) VALUES ($1, 1, 'draft', $2, $3, $4, $5, $6::jsonb, $7, true, $8, $9, $10, $11)
           RETURNING id`,
          [
            articleId,
            title,
            seoDescription,
            seoDescription,
            markdownBody,
            JSON.stringify(sources),
            `Rascunho MCP (${token.clientName})`,
            coverAlt,
            'Pendente de revisão editorial',
            sha,
            `mcp:${token.clientName}`,
          ],
        );
        const revisionId = revRes.rows[0]?.id ?? '';
        await client.query(`UPDATE editorial_articles SET current_revision_id = $1 WHERE id = $2`, [
          revisionId,
          articleId,
        ]);
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_criar_rascunho',
          targetType: 'article',
          targetId: articleId,
          outcome: 'allowed',
          metadata: { slug },
        });
        return { articleId, revisionId, slug, status: 'draft' };
      }),

    atualizar_rascunho: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const articleId = typeof args.articleId === 'string' ? args.articleId.trim() : '';
        if (!UUID_PATTERN.test(articleId)) {
          throw new EditorialError('INVALID_ID', 'articleId inválido.');
        }

        const artRes = await client.query<{ current_revision_id: string | null }>(
          `SELECT current_revision_id FROM editorial_articles WHERE id = $1 AND product_id = $2`,
          [articleId, productId],
        );
        const article = artRes.rows[0];
        if (!article || !article.current_revision_id) {
          throw new EditorialError('NOT_FOUND', 'Artigo não encontrado.');
        }

        const revRes = await client.query<{
          id: string;
          revision_number: number;
          status: string;
          cover_alt: string;
        }>(`SELECT id, revision_number, status, cover_alt FROM editorial_revisions WHERE id = $1`, [
          article.current_revision_id,
        ]);
        const current = revRes.rows[0];
        if (!current) {
          throw new EditorialError('NOT_FOUND', 'Revisão atual não encontrada.');
        }

        if (
          typeof args.expectedRevisionNumber === 'number' &&
          args.expectedRevisionNumber !== current.revision_number
        ) {
          throw new EditorialError(
            'STALE_REVISION',
            `Conflito de versão: revisão atual é ${current.revision_number}.`,
          );
        }

        const title = typeof args.title === 'string' ? args.title.trim() : '';
        const seoDescription =
          typeof args.seoDescription === 'string' ? args.seoDescription.trim() : '';
        const markdownBody = typeof args.markdownBody === 'string' ? args.markdownBody.trim() : '';
        const coverAlt =
          typeof args.coverAlt === 'string' ? args.coverAlt.trim() : current.cover_alt;
        const sources = parseSources(args.sources);
        const sha = await computeContentSha256(`${title}\n${seoDescription}\n${markdownBody}`);

        let revisionId = current.id;
        let createdNew = false;

        if (current.status === 'draft') {
          await client.query(
            `UPDATE editorial_revisions
                SET title = $1, seo_description = $2, excerpt = $2, markdown_body = $3,
                    sources = $4::jsonb, cover_alt = $5, content_sha256 = $6, ai_assisted = true
              WHERE id = $7`,
            [
              title,
              seoDescription,
              markdownBody,
              JSON.stringify(sources),
              coverAlt,
              sha,
              current.id,
            ],
          );
        } else {
          const maxRes = await client.query<{ next_num: number }>(
            `SELECT COALESCE(MAX(revision_number), 0)::int + 1 AS next_num
               FROM editorial_revisions WHERE article_id = $1`,
            [articleId],
          );
          const ins = await client.query<{ id: string }>(
            `INSERT INTO editorial_revisions (
               article_id, revision_number, status, title, seo_description, excerpt, markdown_body,
               sources, author_name, ai_assisted, cover_alt, cover_rights, change_reason,
               content_sha256, created_by
             ) VALUES ($1, $2, 'draft', $3, $4, $4, $5, $6::jsonb, $7, true, $8, 'Pendente', 'Atualização via MCP', $9, $10)
             RETURNING id`,
            [
              articleId,
              maxRes.rows[0]?.next_num ?? 1,
              title,
              seoDescription,
              markdownBody,
              JSON.stringify(sources),
              `Rascunho MCP (${token.clientName})`,
              coverAlt,
              sha,
              `mcp:${token.clientName}`,
            ],
          );
          revisionId = ins.rows[0]?.id ?? '';
          createdNew = true;
          await client.query(
            `UPDATE editorial_schedules SET status = 'canceled', last_error = 'Cancelado por nova revisão MCP.'
              WHERE article_id = $1 AND status = 'scheduled'`,
            [articleId],
          );
          await client.query(
            `UPDATE editorial_articles SET current_revision_id = $1, status = 'draft' WHERE id = $2`,
            [revisionId, articleId],
          );
        }

        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_atualizar_rascunho',
          targetType: 'revision',
          targetId: revisionId,
          outcome: 'allowed',
          metadata: { createdNew },
        });
        return { articleId, revisionId, createdNew, status: 'draft' };
      }),

    solicitar_revisao: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const articleId = typeof args.articleId === 'string' ? args.articleId.trim() : '';
        if (!UUID_PATTERN.test(articleId)) {
          throw new EditorialError('INVALID_ID', 'articleId inválido.');
        }
        const artRes = await client.query<{ current_revision_id: string | null }>(
          `SELECT current_revision_id FROM editorial_articles WHERE id = $1 AND product_id = $2`,
          [articleId, productId],
        );
        const article = artRes.rows[0];
        if (!article || !article.current_revision_id) {
          throw new EditorialError('NOT_FOUND', 'Artigo não encontrado.');
        }
        const revRes = await client.query<{ status: string }>(
          `SELECT status FROM editorial_revisions WHERE id = $1`,
          [article.current_revision_id],
        );
        if (revRes.rows[0]?.status !== 'draft') {
          throw new EditorialError('INVALID_STATE', 'Apenas rascunhos podem ir para revisão.');
        }
        await client.query(`UPDATE editorial_revisions SET status = 'review' WHERE id = $1`, [
          article.current_revision_id,
        ]);
        await client.query(`UPDATE editorial_articles SET status = 'review' WHERE id = $1`, [
          articleId,
        ]);
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_solicitar_revisao',
          targetType: 'revision',
          targetId: article.current_revision_id,
          outcome: 'allowed',
        });
        return { articleId, revisionId: article.current_revision_id, status: 'review' };
      }),

    sugerir_calendario: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const count = typeof args.count === 'number' ? args.count : 4;
        const res = await client.query<{ publish_at_utc: Date }>(
          `SELECT s.publish_at_utc
             FROM editorial_schedules s
             JOIN editorial_articles a ON a.id = s.article_id
            WHERE a.product_id = $1 AND s.status IN ('scheduled', 'release_pending')`,
          [productId],
        );
        const suggestions = suggestEditorialSlots(
          res.rows.map((r) => r.publish_at_utc.toISOString()),
          count,
          new Date().toISOString(),
        );
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_sugerir_calendario',
          targetType: 'schedule',
          outcome: 'allowed',
        });
        return { productId, suggestions };
      }),

    agendar_publicacao: (args, token: McpTokenContext) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const articleId = typeof args.articleId === 'string' ? args.articleId.trim() : '';
        const localDateTime =
          typeof args.localDateTime === 'string' ? args.localDateTime.trim() : '';
        if (!UUID_PATTERN.test(articleId)) {
          throw new EditorialError('INVALID_ID', 'articleId inválido.');
        }

        const publishAtUtcIso = localDateTimeToUtcIso(localDateTime, DEFAULT_EDITORIAL_TIMEZONE);
        const artRes = await client.query<{ current_revision_id: string | null }>(
          `SELECT current_revision_id FROM editorial_articles WHERE id = $1 AND product_id = $2`,
          [articleId, productId],
        );
        const article = artRes.rows[0];
        if (!article || !article.current_revision_id) {
          throw new EditorialError('NOT_FOUND', 'Artigo não encontrado.');
        }
        const revRes = await client.query<{ id: string; status: string }>(
          `SELECT id, status FROM editorial_revisions WHERE id = $1`,
          [article.current_revision_id],
        );
        const rev = revRes.rows[0];
        if (!rev) {
          throw new EditorialError('NOT_FOUND', 'Revisão não encontrada.');
        }

        try {
          assertCanScheduleRevision(
            rev.status as 'draft' | 'review' | 'approved' | 'superseded',
            publishAtUtcIso,
            new Date().toISOString(),
          );
        } catch (err) {
          await audit(client, {
            productId,
            actorId: token.clientName,
            action: 'mcp_agendar_publicacao',
            targetType: 'revision',
            targetId: rev.id,
            outcome: 'denied',
            metadata: { reason: err instanceof EditorialError ? err.code : 'DENIED' },
          });
          throw err;
        }

        const idempotencyKey = `${articleId}:${rev.id}:${publishAtUtcIso}`;
        const schRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_schedules (
             article_id, revision_id, publish_at_utc, display_timezone, idempotency_key, status, created_by
           ) VALUES ($1, $2, $3, $4, $5, 'scheduled', $6)
           ON CONFLICT (idempotency_key) DO UPDATE SET status = editorial_schedules.status
           RETURNING id`,
          [
            articleId,
            rev.id,
            publishAtUtcIso,
            DEFAULT_EDITORIAL_TIMEZONE,
            idempotencyKey,
            `mcp:${token.clientName}`,
          ],
        );
        await client.query(`UPDATE editorial_articles SET status = 'scheduled' WHERE id = $1`, [
          articleId,
        ]);
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_agendar_publicacao',
          targetType: 'schedule',
          targetId: schRes.rows[0]?.id ?? null,
          outcome: 'allowed',
          metadata: { publishAtUtcIso },
        });
        return { scheduleId: schRes.rows[0]?.id, publishAtUtcIso, status: 'scheduled' };
      }),

    reagendar_publicacao: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const scheduleId = typeof args.scheduleId === 'string' ? args.scheduleId.trim() : '';
        const localDateTime =
          typeof args.localDateTime === 'string' ? args.localDateTime.trim() : '';
        if (!UUID_PATTERN.test(scheduleId)) {
          throw new EditorialError('INVALID_ID', 'scheduleId inválido.');
        }

        const publishAtUtcIso = localDateTimeToUtcIso(localDateTime, DEFAULT_EDITORIAL_TIMEZONE);
        assertCanScheduleRevision('approved', publishAtUtcIso, new Date().toISOString());

        const res = await client.query(
          `UPDATE editorial_schedules s
              SET publish_at_utc = $1
             FROM editorial_articles a, editorial_revisions r
            WHERE s.id = $2
              AND s.article_id = a.id
              AND s.revision_id = r.id
              AND a.product_id = $3
              AND s.status = 'scheduled'
              AND r.status = 'approved'
            RETURNING s.id`,
          [publishAtUtcIso, scheduleId, productId],
        );
        if (res.rowCount === 0) {
          throw new EditorialError('NOT_FOUND', 'Agendamento pendente não encontrado.');
        }
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_reagendar_publicacao',
          targetType: 'schedule',
          targetId: scheduleId,
          outcome: 'allowed',
          metadata: { publishAtUtcIso },
        });
        return { scheduleId, publishAtUtcIso, status: 'scheduled' };
      }),

    cancelar_agendamento: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const scheduleId = typeof args.scheduleId === 'string' ? args.scheduleId.trim() : '';
        if (!UUID_PATTERN.test(scheduleId)) {
          throw new EditorialError('INVALID_ID', 'scheduleId inválido.');
        }
        const res = await client.query<{ article_id: string }>(
          `UPDATE editorial_schedules s
              SET status = 'canceled', last_error = 'Cancelado via MCP.'
             FROM editorial_articles a
            WHERE s.id = $1
              AND s.article_id = a.id
              AND a.product_id = $2
              AND s.status = 'scheduled'
            RETURNING s.article_id`,
          [scheduleId, productId],
        );
        const row = res.rows[0];
        if (!row) {
          throw new EditorialError('NOT_FOUND', 'Agendamento pendente não encontrado.');
        }
        await client.query(`UPDATE editorial_articles SET status = 'approved' WHERE id = $1`, [
          row.article_id,
        ]);
        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_cancelar_agendamento',
          targetType: 'schedule',
          targetId: scheduleId,
          outcome: 'allowed',
        });
        return { scheduleId, status: 'canceled' };
      }),
  };
}
