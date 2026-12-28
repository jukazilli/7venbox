import type { Client } from 'pg';
import { EDITORIAL_PRODUCT_IDS } from '@7venbox/auth-core';
import {
  DEFAULT_EDITORIAL_TIMEZONE,
  EditorialError,
  assertCanScheduleRevision,
  buildPublicArticleUrl,
  computeContentSha256,
  estimateReadingTimeMinutes,
  evaluateArticleSeo,
  getBlogEditorialProfile,
  localDateTimeToUtcIso,
  normalizeSlug,
  sanitizeAdPolicy,
  sanitizeFaqItems,
  sanitizeKeywords,
  validateBlogDraftRouting,
  type EditorialProductId,
  type EditorialSource,
} from '@7venbox/editorial-core';
import {
  suggestEditorialSlots,
  type EditorialCadence,
  type McpTokenContext,
  type McpToolExecutor,
} from './protocol.ts';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_EDITORIAL_PRODUCT_SET = new Set<string>(EDITORIAL_PRODUCT_IDS);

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
    consultar_diretrizes_blog: (args, token) =>
      withAppTx(client, async () => {
        const requestedProduct = typeof args.productId === 'string' ? args.productId.trim() : '';
        const selectedProducts: EditorialProductId[] = requestedProduct
          ? VALID_EDITORIAL_PRODUCT_SET.has(requestedProduct)
            ? [requestedProduct as EditorialProductId]
            : []
          : token.allowedProducts.filter((p): p is EditorialProductId =>
              VALID_EDITORIAL_PRODUCT_SET.has(p),
            );

        if (requestedProduct && selectedProducts.length === 0) {
          throw new EditorialError('INVALID_PRODUCT', 'Produto inválido.');
        }

        const blogs = selectedProducts.map((pid) => getBlogEditorialProfile(pid));
        await audit(client, {
          productId: requestedProduct || 'painel',
          actorId: token.clientName,
          action: 'mcp_consultar_diretrizes_blog',
          targetType: 'blog_profile',
          outcome: 'allowed',
          metadata: { products: selectedProducts },
        });
        return {
          authorizedProducts: token.allowedProducts,
          usageRule:
            'Sempre selecione o productId cujo assunto corresponde ao tema do artigo, use uma categoria exatamente da lista allowedCategories do blog e respeite editorialRules e forbiddenTopics.',
          blogs,
        };
      }),

    listar_pautas: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic') as EditorialProductId;
        const profile = getBlogEditorialProfile(productId);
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
        return {
          productId,
          blogProfile: {
            blogName: profile.blogName,
            blogUrl: profile.blogUrl,
            blogLive: profile.blogLive,
            allowedCategories: profile.allowedCategories,
            subjectSummary: profile.subjectSummary,
          },
          items: res.rows,
        };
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
        const productId = String(args.productId ?? 'tic') as EditorialProductId;
        const profile = getBlogEditorialProfile(productId);
        const title = typeof args.title === 'string' ? args.title.trim() : '';
        const slug = normalizeSlug(
          typeof args.slug === 'string' && args.slug.trim() ? args.slug : title,
        );
        const rawCategory = typeof args.category === 'string' ? args.category.trim() : '';
        const seoDescription =
          typeof args.seoDescription === 'string' ? args.seoDescription.trim() : '';
        const markdownBody = typeof args.markdownBody === 'string' ? args.markdownBody.trim() : '';
        const rawCtaHref = typeof args.ctaHref === 'string' ? args.ctaHref.trim() : undefined;
        const rawCtaLabel = typeof args.ctaLabel === 'string' ? args.ctaLabel.trim() : undefined;
        const excerpt =
          typeof args.excerpt === 'string' && args.excerpt.trim()
            ? args.excerpt.trim()
            : seoDescription;
        const focusKeyword =
          typeof args.focusKeyword === 'string' ? args.focusKeyword.trim().slice(0, 120) : '';
        const secondaryKeywords = sanitizeKeywords(args.secondaryKeywords);
        const faqItems = sanitizeFaqItems(args.faqItems);
        const adPolicy = sanitizeAdPolicy(args.adPolicy);
        const coverMediaSlug =
          typeof args.coverMediaSlug === 'string' && args.coverMediaSlug.trim()
            ? args.coverMediaSlug.trim()
            : null;
        const coverAlt = typeof args.coverAlt === 'string' ? args.coverAlt.trim() : '';
        const sources = parseSources(args.sources);
        const readingTimeMinutes = estimateReadingTimeMinutes(markdownBody);

        if (title.length < 5 || slug.length < 3 || seoDescription.length < 10) {
          throw new EditorialError('INVALID_DRAFT', 'Título, slug ou descrição SEO inválidos.');
        }

        const routing = validateBlogDraftRouting({
          productId,
          category: rawCategory,
          ...(rawCtaHref !== undefined ? { ctaHref: rawCtaHref } : {}),
          ...(rawCtaLabel !== undefined ? { ctaLabel: rawCtaLabel } : {}),
          title,
          markdownBody,
        });

        const seoDiagnostic = evaluateArticleSeo({
          productId,
          title,
          slug,
          seoDescription,
          focusKeyword,
          secondaryKeywords,
          markdownBody,
          sources,
          faqItems,
          coverAlt,
          adPolicy,
        });

        const sha = await computeContentSha256(`${title}\n${seoDescription}\n${markdownBody}`);
        const artRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_articles (product_id, slug, category, cta_href, cta_label, status, created_by)
           VALUES ($1, $2, $3, $4, $5, 'draft', $6)
           RETURNING id`,
          [
            productId,
            slug,
            routing.category,
            routing.ctaHref,
            routing.ctaLabel,
            `mcp:${token.clientName}`,
          ],
        );
        const articleId = artRes.rows[0]?.id ?? '';
        const revRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_revisions (
             article_id, revision_number, status, title, seo_description, excerpt, markdown_body,
             sources, author_name, ai_assisted, cover_media_slug, cover_alt, cover_rights,
             focus_keyword, secondary_keywords, faq_items, ad_policy, reading_time_minutes,
             content_sha256, created_by
           ) VALUES ($1, 1, 'draft', $2, $3, $4, $5, $6::jsonb, $7, true, $8, $9, $10, $11, $12::jsonb, $13::jsonb, $14, $15, $16, $17)
           RETURNING id`,
          [
            articleId,
            title,
            seoDescription,
            excerpt,
            markdownBody,
            JSON.stringify(sources),
            `Rascunho MCP (${token.clientName})`,
            coverMediaSlug,
            coverAlt,
            'Pendente de revisão editorial',
            focusKeyword,
            JSON.stringify(secondaryKeywords),
            JSON.stringify(faqItems),
            adPolicy,
            readingTimeMinutes,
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
          metadata: { slug, category: routing.category, seoScore: seoDiagnostic.score, adPolicy },
        });
        return {
          articleId,
          revisionId,
          productId,
          blogName: profile.blogName,
          targetBlogUrl: profile.blogUrl,
          articlePublicUrl: buildPublicArticleUrl(productId, slug),
          slug,
          category: routing.category,
          ctaHref: routing.ctaHref,
          ctaLabel: routing.ctaLabel,
          status: 'draft',
          routingWarnings: routing.warnings,
          seoDiagnostic,
        };
      }),

    atualizar_rascunho: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic') as EditorialProductId;
        const profile = getBlogEditorialProfile(productId);
        const articleId = typeof args.articleId === 'string' ? args.articleId.trim() : '';
        if (!UUID_PATTERN.test(articleId)) {
          throw new EditorialError('INVALID_ID', 'articleId inválido.');
        }

        const artRes = await client.query<{
          slug: string;
          category: string;
          cta_href: string;
          cta_label: string;
          current_revision_id: string | null;
        }>(
          `SELECT slug, category, cta_href, cta_label, current_revision_id
             FROM editorial_articles WHERE id = $1 AND product_id = $2`,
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
          cover_media_slug: string | null;
          focus_keyword: string;
          secondary_keywords: unknown;
          faq_items: unknown;
          ad_policy: string;
        }>(
          `SELECT id, revision_number, status, cover_alt, cover_media_slug,
                  focus_keyword, secondary_keywords, faq_items, ad_policy
             FROM editorial_revisions WHERE id = $1`,
          [article.current_revision_id],
        );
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
        const excerpt =
          typeof args.excerpt === 'string' && args.excerpt.trim()
            ? args.excerpt.trim()
            : seoDescription;
        const markdownBody = typeof args.markdownBody === 'string' ? args.markdownBody.trim() : '';
        const effectiveCategory =
          typeof args.category === 'string' && args.category.trim()
            ? args.category.trim()
            : article.category;
        const effectiveCtaHref =
          typeof args.ctaHref === 'string' && args.ctaHref.trim()
            ? args.ctaHref.trim()
            : article.cta_href;
        const effectiveCtaLabel =
          typeof args.ctaLabel === 'string' && args.ctaLabel.trim()
            ? args.ctaLabel.trim()
            : article.cta_label;

        const routing = validateBlogDraftRouting({
          productId,
          category: effectiveCategory,
          ctaHref: effectiveCtaHref,
          ctaLabel: effectiveCtaLabel,
          title,
          markdownBody,
        });

        const coverAlt =
          typeof args.coverAlt === 'string' ? args.coverAlt.trim() : current.cover_alt;
        const coverMediaSlug =
          typeof args.coverMediaSlug === 'string' && args.coverMediaSlug.trim()
            ? args.coverMediaSlug.trim()
            : current.cover_media_slug;
        const focusKeyword =
          typeof args.focusKeyword === 'string'
            ? args.focusKeyword.trim().slice(0, 120)
            : current.focus_keyword;
        const secondaryKeywords = Array.isArray(args.secondaryKeywords)
          ? sanitizeKeywords(args.secondaryKeywords)
          : sanitizeKeywords(current.secondary_keywords);
        const faqItems = Array.isArray(args.faqItems)
          ? sanitizeFaqItems(args.faqItems)
          : sanitizeFaqItems(current.faq_items);
        const adPolicy =
          typeof args.adPolicy === 'string'
            ? sanitizeAdPolicy(args.adPolicy)
            : sanitizeAdPolicy(current.ad_policy);
        const sources = parseSources(args.sources);
        const readingTimeMinutes = estimateReadingTimeMinutes(markdownBody);
        const sha = await computeContentSha256(`${title}\n${seoDescription}\n${markdownBody}`);

        const seoDiagnostic = evaluateArticleSeo({
          productId,
          title,
          slug: article.slug,
          seoDescription,
          focusKeyword,
          secondaryKeywords,
          markdownBody,
          sources,
          faqItems,
          coverAlt,
          adPolicy,
        });

        let revisionId = current.id;
        let createdNew = false;

        if (current.status === 'draft') {
          await client.query(
            `UPDATE editorial_revisions
                SET title = $1, seo_description = $2, excerpt = $3, markdown_body = $4,
                    sources = $5::jsonb, cover_media_slug = $6, cover_alt = $7,
                    focus_keyword = $8, secondary_keywords = $9::jsonb, faq_items = $10::jsonb,
                    ad_policy = $11, reading_time_minutes = $12, content_sha256 = $13, ai_assisted = true
              WHERE id = $14`,
            [
              title,
              seoDescription,
              excerpt,
              markdownBody,
              JSON.stringify(sources),
              coverMediaSlug,
              coverAlt,
              focusKeyword,
              JSON.stringify(secondaryKeywords),
              JSON.stringify(faqItems),
              adPolicy,
              readingTimeMinutes,
              sha,
              current.id,
            ],
          );
          await client.query(
            `UPDATE editorial_articles
                SET category = $1, cta_href = $2, cta_label = $3
              WHERE id = $4`,
            [routing.category, routing.ctaHref, routing.ctaLabel, articleId],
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
               sources, author_name, ai_assisted, cover_media_slug, cover_alt, cover_rights,
               focus_keyword, secondary_keywords, faq_items, ad_policy, reading_time_minutes,
               change_reason, content_sha256, created_by
             ) VALUES ($1, $2, 'draft', $3, $4, $5, $6, $7::jsonb, $8, true, $9, $10, 'Pendente', $11, $12::jsonb, $13::jsonb, $14, $15, 'Atualização via MCP', $16, $17)
             RETURNING id`,
            [
              articleId,
              maxRes.rows[0]?.next_num ?? 1,
              title,
              seoDescription,
              excerpt,
              markdownBody,
              JSON.stringify(sources),
              `Rascunho MCP (${token.clientName})`,
              coverMediaSlug,
              coverAlt,
              focusKeyword,
              JSON.stringify(secondaryKeywords),
              JSON.stringify(faqItems),
              adPolicy,
              readingTimeMinutes,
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
            `UPDATE editorial_articles
                SET current_revision_id = $1, status = 'draft',
                    category = $2, cta_href = $3, cta_label = $4
              WHERE id = $5`,
            [revisionId, routing.category, routing.ctaHref, routing.ctaLabel, articleId],
          );
        }

        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_atualizar_rascunho',
          targetType: 'revision',
          targetId: revisionId,
          outcome: 'allowed',
          metadata: { createdNew, category: routing.category, seoScore: seoDiagnostic.score },
        });
        return {
          articleId,
          revisionId,
          productId,
          blogName: profile.blogName,
          targetBlogUrl: profile.blogUrl,
          articlePublicUrl: buildPublicArticleUrl(productId, article.slug),
          category: routing.category,
          ctaHref: routing.ctaHref,
          ctaLabel: routing.ctaLabel,
          createdNew,
          status: 'draft',
          routingWarnings: routing.warnings,
          seoDiagnostic,
        };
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

    diagnosticar_seo_artigo: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic') as EditorialProductId;
        const profile = getBlogEditorialProfile(productId);
        const slug = typeof args.slug === 'string' ? args.slug.trim() : '';
        const articleId = typeof args.articleId === 'string' ? args.articleId.trim() : '';

        if (!slug && !UUID_PATTERN.test(articleId)) {
          throw new EditorialError('INVALID_QUERY', 'Informe slug ou articleId válido.');
        }

        const artRes = slug
          ? await client.query<{ id: string; slug: string; current_revision_id: string | null }>(
              `SELECT id, slug, current_revision_id FROM editorial_articles WHERE product_id = $1 AND slug = $2 LIMIT 1`,
              [productId, slug],
            )
          : await client.query<{ id: string; slug: string; current_revision_id: string | null }>(
              `SELECT id, slug, current_revision_id FROM editorial_articles WHERE product_id = $1 AND id = $2 LIMIT 1`,
              [productId, articleId],
            );
        const article = artRes.rows[0];
        if (!article || !article.current_revision_id) {
          throw new EditorialError('NOT_FOUND', 'Artigo não encontrado.');
        }

        const revRes = await client.query<{
          title: string;
          seo_description: string;
          markdown_body: string;
          sources: unknown;
          cover_alt: string;
          focus_keyword: string;
          secondary_keywords: unknown;
          faq_items: unknown;
          ad_policy: string;
        }>(
          `SELECT title, seo_description, markdown_body, sources, cover_alt,
                  focus_keyword, secondary_keywords, faq_items, ad_policy
             FROM editorial_revisions WHERE id = $1`,
          [article.current_revision_id],
        );
        const rev = revRes.rows[0];
        if (!rev) {
          throw new EditorialError('NOT_FOUND', 'Revisão não encontrada.');
        }

        const seoDiagnostic = evaluateArticleSeo({
          productId,
          title: rev.title,
          slug: article.slug,
          seoDescription: rev.seo_description,
          focusKeyword: rev.focus_keyword,
          secondaryKeywords: sanitizeKeywords(rev.secondary_keywords),
          markdownBody: rev.markdown_body,
          sources: Array.isArray(rev.sources) ? (rev.sources as EditorialSource[]) : [],
          faqItems: sanitizeFaqItems(rev.faq_items),
          coverAlt: rev.cover_alt,
          adPolicy: sanitizeAdPolicy(rev.ad_policy),
        });

        const pubRes = await client.query<{ slug: string; title: string }>(
          `SELECT DISTINCT ON (article_id)
                  slug, (manifest_json->>'title') AS title
             FROM published_manifests
            WHERE product_id = $1 AND rolled_back_at IS NULL AND article_id <> $2
            ORDER BY article_id, published_at DESC
            LIMIT 8`,
          [productId, article.id],
        );

        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_diagnosticar_seo',
          targetType: 'article',
          targetId: article.id,
          outcome: 'allowed',
          metadata: { seoScore: seoDiagnostic.score },
        });
        return {
          productId,
          blogName: profile.blogName,
          targetBlogUrl: profile.blogUrl,
          articlePublicUrl: buildPublicArticleUrl(productId, article.slug),
          articleId: article.id,
          slug: article.slug,
          seoDiagnostic,
          internalLinkSuggestions: pubRes.rows.map((r) => ({
            title: r.title,
            href: profile.trailingSlash ? `/blog/${r.slug}/` : `/blog/${r.slug}`,
          })),
        };
      }),

    sugerir_calendario: (args, token) =>
      withAppTx(client, async () => {
        const productId = String(args.productId ?? 'tic');
        const count = typeof args.count === 'number' ? args.count : 4;
        const rawCadence = typeof args.cadence === 'string' ? args.cadence.trim() : 'safe_ymyl';
        const cadence: EditorialCadence =
          rawCadence === 'hourly' || rawCadence === 'daily' ? rawCadence : 'safe_ymyl';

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
          cadence,
        );
        const seoAdvisory =
          cadence === 'hourly' && productId === 'myfitpenpal'
            ? 'ALERTA SEO/YMYL: publicar artigos de emagrecimento/saúde de hora em hora pode acionar o filtro Scaled Content Abuse do Google e reprovar o AdSense. Recomendado 2 a 4 artigos profundos por semana com revisão humana.'
            : cadence === 'hourly'
              ? 'Publicação horária permitida tecnicamente após aprovação humana; monitore qualidade editorial e indexação no Search Console.'
              : 'Cadência segura recomendada para construir autoridade temática sustentável.';

        await audit(client, {
          productId,
          actorId: token.clientName,
          action: 'mcp_sugerir_calendario',
          targetType: 'schedule',
          outcome: 'allowed',
          metadata: { cadence },
        });
        return { productId, cadence, seoAdvisory, suggestions };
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
