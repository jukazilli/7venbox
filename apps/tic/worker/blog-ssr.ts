export interface TicBlogEnv {
  readonly ASSETS: Fetcher;
  readonly PAINEL_SERVICE?: Fetcher;
  readonly ENV_NAME?: string;
  readonly ADSENSE_CLIENT_ID?: string;
}

export interface DynamicTicCoverMedia {
  readonly coverAvif?: string | null;
  readonly coverWebp?: string | null;
  readonly cardAvif?: string | null;
  readonly cardWebp?: string | null;
}

export interface DynamicTicSource {
  readonly label?: string;
  readonly url?: string;
  readonly checkedAt?: string;
}

export interface DynamicTicFaqItem {
  readonly question?: string;
  readonly answer?: string;
}

export interface DynamicTicSummary {
  readonly slug?: string;
  readonly title?: string;
  readonly category?: string;
  readonly seoDescription?: string;
  readonly excerpt?: string;
  readonly coverMedia?: DynamicTicCoverMedia | null;
  readonly coverAlt?: string;
  readonly publishedAt?: string;
  readonly readingTimeMinutes?: number;
}

export interface DynamicTicDetail extends DynamicTicSummary {
  readonly authorName?: string;
  readonly reviewerName?: string | null;
  readonly aiAssisted?: boolean;
  readonly adPolicy?: string;
  readonly ctaHref?: string;
  readonly ctaLabel?: string;
  readonly markdownBody?: string;
  readonly sources?: readonly DynamicTicSource[];
  readonly faqItems?: readonly DynamicTicFaqItem[];
}

const SITE_ORIGIN = 'https://tic.satortenet.com';
const HUB_ORIGIN = 'https://satortenet.com';
const PAINEL_ORIGIN = 'https://painel.satortenet.com';
const PRODUCT_ID = 'tic';
const DEFAULT_COVER_SVG = '/images/como-calcular-horas-trabalhadas.svg';

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeXml(raw: unknown): string {
  return String(raw ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

function sanitizeHref(raw: unknown): string {
  const href = String(raw ?? '').trim();
  if (href.startsWith('/') && !href.startsWith('//') && !/[\r\n\t\\]/.test(href)) return href;
  if (href.startsWith('https://') || href.startsWith('http://')) return href;
  return '';
}

function normalizeSlugId(value: string): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 72);
}

function formatDatePtBr(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'America/Sao_Paulo',
    }).format(d);
  } catch {
    return '';
  }
}

function formatRfc822(iso?: string): string {
  try {
    const d = iso ? new Date(iso) : new Date();
    return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
  } catch {
    return new Date().toUTCString();
  }
}

function getAdsenseClientId(env: TicBlogEnv): string {
  const raw = typeof env.ADSENSE_CLIENT_ID === 'string' ? env.ADSENSE_CLIENT_ID.trim() : '';
  return /^ca-pub-\d{10,20}$/.test(raw) ? raw : '';
}

function buildBlogCsp(adsenseActive: boolean): string {
  if (adsenseActive) {
    return "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://adservice.google.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://challenges.cloudflare.com https://cloudflareinsights.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google; frame-src https://www.google.com https://challenges.cloudflare.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";
  }
  return "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";
}

export function isRichDynamicTicSummary(art: DynamicTicSummary): boolean {
  const slug = (art.slug ?? '').trim();
  const title = (art.title ?? '').trim();
  const desc = (art.seoDescription ?? '').trim();
  const excerpt = (art.excerpt ?? '').trim();
  return slug.length >= 3 && title.length >= 5 && desc.length >= 20 && excerpt.length >= 20;
}

export function isRichDynamicTicArticle(art: DynamicTicDetail): boolean {
  const slug = (art.slug ?? '').trim();
  const title = (art.title ?? '').trim();
  const desc = (art.seoDescription ?? '').trim();
  const body = (art.markdownBody ?? '').trim();
  return slug.length >= 3 && title.length >= 5 && desc.length >= 20 && body.length >= 200;
}

export function mergeSitemapXml(
  staticXml: string,
  dynamicArticles: readonly DynamicTicSummary[],
): string {
  const additions: string[] = [];
  for (const art of dynamicArticles) {
    if (!isRichDynamicTicSummary(art)) continue;
    const slug = (art.slug ?? '').trim();
    const loc = `${SITE_ORIGIN}/blog/${slug}/`;
    if (staticXml.includes(loc)) continue;
    const lastmod = String(art.publishedAt ?? new Date().toISOString()).slice(0, 10);
    additions.push(`  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n  </url>`);
  }
  if (additions.length === 0 || !staticXml.includes('</urlset>')) {
    return staticXml;
  }
  return staticXml.replace('</urlset>', `${additions.join('\n')}\n</urlset>`);
}

export function mergeRssXml(
  staticXml: string,
  dynamicArticles: readonly DynamicTicSummary[],
): string {
  const additions: string[] = [];
  for (const art of dynamicArticles) {
    if (!isRichDynamicTicSummary(art)) continue;
    const slug = (art.slug ?? '').trim();
    const link = `${SITE_ORIGIN}/blog/${slug}/`;
    if (staticXml.includes(`/blog/${slug}`)) continue;
    additions.push(
      [
        '    <item>',
        `      <title>${escapeXml(art.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <description>${escapeXml(art.excerpt || art.seoDescription)}</description>`,
        `      <pubDate>${escapeXml(formatRfc822(art.publishedAt))}</pubDate>`,
        '    </item>',
      ].join('\n'),
    );
  }
  if (additions.length === 0 || !staticXml.includes('</channel>')) {
    return staticXml;
  }
  return staticXml.replace('</channel>', `${additions.join('\n')}\n  </channel>`);
}

function renderPicture(
  item: DynamicTicSummary,
  size: 'cover' | 'card' = 'cover',
  className = 'tic-dyn-img',
  eager = false,
): string {
  const cover = item.coverMedia ?? null;
  const alt = escapeHtml(item.coverAlt || item.title || 'Guia editorial Tic');
  const avif = size === 'card' ? (cover?.cardAvif ?? cover?.coverAvif) : cover?.coverAvif;
  const webp = size === 'card' ? (cover?.cardWebp ?? cover?.coverWebp) : cover?.coverWebp;
  const safeAvif = avif ? sanitizeHref(avif) : '';
  const safeWebp = webp ? sanitizeHref(webp) : '';
  const width = size === 'card' ? 800 : 1600;
  const height = size === 'card' ? 450 : 900;
  const loadAttr = eager ? 'fetchpriority="high"' : 'loading="lazy"';

  if (!safeAvif && !safeWebp) {
    return `<img class="${className}" src="${DEFAULT_COVER_SVG}" alt="${alt}" width="${width}" height="${height}" ${loadAttr} decoding="async" />`;
  }
  return `<picture>
    ${safeAvif ? `<source type="image/avif" srcset="${escapeHtml(safeAvif)}" />` : ''}
    ${safeWebp ? `<source type="image/webp" srcset="${escapeHtml(safeWebp)}" />` : ''}
    <img class="${className}" src="${escapeHtml(safeWebp || safeAvif || DEFAULT_COVER_SVG)}" alt="${alt}" width="${width}" height="${height}" ${loadAttr} decoding="async" />
  </picture>`;
}

export function renderTicMergedBlogIndexHtml(
  staticHtml: string,
  dynamicArticles: readonly DynamicTicSummary[],
): string {
  const newArticles = dynamicArticles.filter((art) => {
    if (!isRichDynamicTicSummary(art)) return false;
    const slug = (art.slug ?? '').trim();
    return !staticHtml.includes(`/blog/${slug}`);
  });
  if (newArticles.length === 0) {
    return staticHtml;
  }

  const cards = newArticles
    .slice(0, 12)
    .map((art) => {
      const slug = (art.slug ?? '').trim();
      const href = `/blog/${encodeURIComponent(slug)}/`;
      const category = escapeHtml(art.category || 'Guias');
      const title = escapeHtml(art.title);
      const excerpt = escapeHtml(art.excerpt || art.seoDescription);
      const date = escapeHtml(formatDatePtBr(art.publishedAt));
      return `<article>
        <a class="sat-editorial-card" href="${href}">
          ${renderPicture(art, 'card', 'sat-editorial-card__img tic-article-card__img')}
          <div class="sat-editorial-card__body">
            <p class="sat-editorial-card__kicker">${category}</p>
            <h3 class="sat-editorial-card__title">${title}</h3>
            <p class="sat-editorial-card__summary">${excerpt}</p>
            ${date ? `<p class="sat-editorial-card__date">${date}</p>` : ''}
          </div>
        </a>
      </article>`;
    })
    .join('\n');

  const sectionHtml = `<section class="tic-section" aria-labelledby="blog-latest-heading" style="margin-bottom: var(--space-6);">
    <h2 id="blog-latest-heading" class="tic-h2" style="margin-bottom: var(--space-4);">Publicados recentemente</h2>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:20px;">
      ${cards}
    </div>
  </section>\n  `;

  const marker = '<section aria-label="Destaques editoriais">';
  if (staticHtml.includes(marker)) {
    return staticHtml.replace(marker, `${sectionHtml}${marker}`);
  }
  return staticHtml.replace('</main>', `${sectionHtml}</main>`);
}

function renderInlineMarkdown(escapedLine: string): string {
  let out = escapedLine;
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, rawUrl: string) => {
    const decodedUrl = rawUrl.replaceAll('&amp;', '&');
    const safe = sanitizeHref(decodedUrl);
    if (!safe) return label;
    const isExternal = safe.startsWith('http://') || safe.startsWith('https://');
    const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${escapeHtml(safe)}"${extra}>${label}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>');
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  return out;
}

function renderMarkdownWithToc(markdown: string): {
  readonly html: string;
  readonly toc: readonly { readonly id: string; readonly text: string }[];
} {
  const lines = markdown.replaceAll('\r\n', '\n').split('\n');
  const blocks: string[] = [];
  const toc: { id: string; text: string }[] = [];
  const usedIds = new Set<string>();
  let h2Count = 0;
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? '';
    const line = rawLine.trim();
    if (!line) {
      i += 1;
      continue;
    }

    if (
      line.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|/.test((lines[i + 1] ?? '').trim())
    ) {
      const parseCells = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => renderInlineMarkdown(escapeHtml(c.trim())));
      const headerCells = parseCells(line);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        bodyRows.push(parseCells(lines[i] ?? ''));
        i += 1;
      }
      const thead = `<thead><tr>${headerCells.map((c) => `<th>${c}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`;
      blocks.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    const h3Match = /^###\s+(.+)$/.exec(line);
    if (h3Match) {
      blocks.push(`<h3>${renderInlineMarkdown(escapeHtml((h3Match[1] ?? '').trim()))}</h3>`);
      i += 1;
      continue;
    }

    const h2Match = /^##?\s+(.+)$/.exec(line);
    if (h2Match) {
      h2Count += 1;
      const headingText = (h2Match[1] ?? '').trim();
      const baseSlug = normalizeSlugId(headingText) || `secao-${h2Count}`;
      let slugId = baseSlug;
      let suffix = 2;
      while (usedIds.has(slugId)) {
        slugId = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      usedIds.add(slugId);
      toc.push({ id: slugId, text: headingText });
      blocks.push(`<h2 id="${escapeHtml(slugId)}">${renderInlineMarkdown(escapeHtml(headingText))}</h2>`);
      i += 1;
      continue;
    }

    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        quoteLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(`<blockquote><p>${renderInlineMarkdown(escapeHtml(quoteLines.join(' ')))}</p></blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? '').trim())) {
        items.push(renderInlineMarkdown(escapeHtml((lines[i] ?? '').trim().replace(/^[-*]\s+/, ''))));
        i += 1;
      }
      blocks.push(`<ul>${items.map((it) => `<li>${it}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push(renderInlineMarkdown(escapeHtml((lines[i] ?? '').trim().replace(/^\d+\.\s+/, ''))));
        i += 1;
      }
      blocks.push(`<ol>${items.map((it) => `<li>${it}</li>`).join('')}</ol>`);
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const next = (lines[i] ?? '').trim();
      if (
        !next ||
        next.startsWith('#') ||
        next.startsWith('>') ||
        next.startsWith('|') ||
        /^[-*]\s+/.test(next) ||
        /^\d+\.\s+/.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push(`<p>${renderInlineMarkdown(escapeHtml(paraLines.join(' ')))}</p>`);
  }

  return { html: blocks.join('\n'), toc };
}

export interface RenderTicArticleOptions {
  readonly adsenseClientId?: string;
}

export function renderTicDynamicArticleHtml(
  article: DynamicTicDetail,
  related: readonly DynamicTicSummary[],
  opts: RenderTicArticleOptions = {},
): string {
  const slug = (article.slug ?? '').trim();
  const title = (article.title ?? '').trim();
  const description = (article.seoDescription ?? article.excerpt ?? '').trim();
  const category = (article.category ?? 'Guias').trim();
  const canonicalUrl = `${SITE_ORIGIN}/blog/${slug}/`;
  const coverWebp = article.coverMedia?.coverWebp ? sanitizeHref(article.coverMedia.coverWebp) : '';
  const ogImage = coverWebp
    ? coverWebp.startsWith('http')
      ? coverWebp
      : `${SITE_ORIGIN}${coverWebp}`
    : `${SITE_ORIGIN}${DEFAULT_COVER_SVG}`;
  const publishedIso = article.publishedAt ?? new Date().toISOString();
  const publishedLabel = formatDatePtBr(publishedIso);
  const readingMins = article.readingTimeMinutes ?? 4;
  const adsenseId = (opts.adsenseClientId ?? '').trim();
  const adsenseActive =
    /^ca-pub-\d{10,20}$/.test(adsenseId) && (article.adPolicy ?? 'adsense_standard') === 'adsense_standard';

  const rendered = renderMarkdownWithToc(article.markdownBody ?? '');
  const faqs = Array.isArray(article.faqItems)
    ? article.faqItems.filter((f) => (f.question ?? '').trim() && (f.answer ?? '').trim())
    : [];
  const sources = Array.isArray(article.sources)
    ? article.sources.filter((s) => (s.label ?? '').trim() && sanitizeHref(s.url))
    : [];

  const ctaHref = sanitizeHref(article.ctaHref) || '/';
  const ctaLabel = (article.ctaLabel ?? 'Abrir ferramenta no Tic').trim();

  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: title,
      description,
      image: [ogImage],
      datePublished: publishedIso,
      dateModified: publishedIso,
      inLanguage: 'pt-BR',
      author: {
        '@type': 'Organization',
        name: article.authorName || 'Redação Tic',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Tic · Satortenet',
        url: `${SITE_ORIGIN}/`,
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog/` },
        { '@type': 'ListItem', position: 3, name: title, item: canonicalUrl },
      ],
    },
  ];

  if (faqs.length > 0) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    });
  }

  const tocHtml =
    rendered.toc.length >= 2
      ? `<nav class="toc" aria-label="Neste guia">
          <p class="toc__title">Neste guia</p>
          <ol>${rendered.toc.map((t) => `<li><a href="#${escapeHtml(t.id)}">${escapeHtml(t.text)}</a></li>`).join('')}</ol>
        </nav>`
      : '';

  const faqHtml =
    faqs.length > 0
      ? `<section class="faq" aria-labelledby="faq-heading">
          <h2 id="faq-heading">Perguntas frequentes</h2>
          ${faqs
            .map(
              (f) => `<details>
                <summary>${escapeHtml(f.question)}</summary>
                <p>${escapeHtml(f.answer)}</p>
              </details>`,
            )
            .join('\n')}
        </section>`
      : '';

  const sourcesHtml =
    sources.length > 0
      ? `<section class="sources" aria-labelledby="sources-heading">
          <h2 id="sources-heading">Fontes e referências</h2>
          <ul>
            ${sources
              .map((s) => {
                const url = sanitizeHref(s.url);
                const checked = s.checkedAt ? ` <small>(consultado em ${escapeHtml(s.checkedAt)})</small>` : '';
                return `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.label)}</a>${checked}</li>`;
              })
              .join('\n')}
          </ul>
        </section>`
      : '';

  const relatedItems = related.filter((r) => r.slug && r.slug !== slug && isRichDynamicTicSummary(r)).slice(0, 3);
  const relatedHtml =
    relatedItems.length > 0
      ? `<section class="related" aria-labelledby="related-heading">
          <h2 id="related-heading">Continue lendo</h2>
          <div class="related-grid">
            ${relatedItems
              .map((r) => {
                const rHref = `/blog/${encodeURIComponent(r.slug ?? '')}/`;
                return `<a class="related-card" href="${rHref}">
                  ${renderPicture(r, 'card', 'related-img')}
                  <span class="kicker">${escapeHtml(r.category || 'Guias')}</span>
                  <strong>${escapeHtml(r.title)}</strong>
                </a>`;
              })
              .join('\n')}
          </div>
        </section>`
      : '';

  const adsenseHead = adsenseActive
    ? `<meta name="google-adsense-account" content="${escapeHtml(adsenseId)}" />
    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${escapeHtml(adsenseId)}" crossorigin="anonymous"></script>`
    : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} | Tic</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="index,follow,max-image-preview:large" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="alternate" type="application/rss+xml" title="Tic Blog" href="${SITE_ORIGIN}/blog/feed.xml" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Tic" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  ${adsenseHead}
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
  <style>
    :root { --accent:#176b58; --accent-ink:#ffffff; --ink:#111827; --muted:#4b5563; --line:#e2e8e5; --bg:#ffffff; --soft:#f4f7f6; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:"Poppins",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; color:var(--ink); background:var(--bg); line-height:1.7; }
    a { color:var(--accent); }
    .hdr { border-bottom:1px solid var(--line); background:#fff; }
    .hdr-in { max-width:1120px; margin:0 auto; padding:14px 20px; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; }
    .brand { font-size:22px; font-weight:800; letter-spacing:-0.04em; color:var(--ink); text-decoration:none; }
    .brand span { color:var(--accent); }
    .nav { display:flex; gap:16px; flex-wrap:wrap; font-size:14px; font-weight:500; }
    .nav a { color:var(--muted); text-decoration:none; }
    .nav a[aria-current="page"] { color:var(--accent); font-weight:600; }
    main { max-width:780px; margin:0 auto; padding:28px 20px 64px; }
    .crumb { font-size:13px; color:var(--muted); margin-bottom:16px; display:flex; gap:8px; flex-wrap:wrap; }
    .crumb a { color:var(--muted); text-decoration:none; }
    .kicker { display:inline-block; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--accent); margin:0 0 8px; }
    h1 { font-size:clamp(26px,4vw,38px); line-height:1.18; letter-spacing:-0.02em; margin:0 0 12px; }
    .lead { font-size:17px; color:var(--muted); line-height:1.55; margin:0 0 14px; }
    .byline { font-size:13px; color:var(--muted); margin:0 0 22px; padding-bottom:16px; border-bottom:1px solid var(--line); }
    .cover { width:100%; height:auto; aspect-ratio:16/9; object-fit:cover; border-radius:12px; display:block; margin:0 0 24px; background:var(--soft); }
    .toc { background:var(--soft); border:1px solid var(--line); border-radius:12px; padding:16px 20px; margin:0 0 28px; }
    .toc__title { font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; margin:0 0 8px; color:var(--ink); }
    .toc ol { margin:0; padding-left:18px; font-size:14px; }
    .toc a { text-decoration:none; }
    .body h2 { font-size:23px; line-height:1.3; margin:34px 0 12px; letter-spacing:-0.015em; }
    .body h3 { font-size:18px; line-height:1.35; margin:24px 0 8px; }
    .body p { margin:0 0 16px; font-size:16px; }
    .body ul, .body ol { margin:0 0 18px; padding-left:22px; }
    .body li { margin-bottom:6px; }
    .body blockquote { margin:20px 0; padding:12px 16px; border-left:4px solid var(--accent); background:var(--soft); border-radius:0 8px 8px 0; }
    .body code { background:var(--soft); padding:2px 6px; border-radius:5px; font-size:0.92em; }
    .table-wrap { overflow-x:auto; margin:20px 0; }
    table { width:100%; border-collapse:collapse; font-size:14px; }
    th, td { border:1px solid var(--line); padding:10px 12px; text-align:left; }
    th { background:var(--soft); font-weight:600; }
    .cta-box { margin:32px 0; padding:20px 22px; background:#eef6f3; border:1px solid #c7e2d8; border-radius:12px; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; }
    .cta-box p { margin:0; font-size:15px; font-weight:600; color:#134e40; }
    .cta-btn { display:inline-block; background:var(--accent); color:var(--accent-ink); text-decoration:none; font-weight:600; font-size:14px; padding:10px 18px; border-radius:8px; }
    .cta-btn:active { background:#125647; }
    .faq, .sources, .related { margin-top:36px; padding-top:24px; border-top:1px solid var(--line); }
    .faq details { border:1px solid var(--line); border-radius:10px; padding:12px 16px; margin-bottom:10px; }
    .faq summary { font-weight:600; cursor:pointer; }
    .faq p { margin:10px 0 0; font-size:15px; color:var(--muted); }
    .sources ul { padding-left:18px; font-size:14px; }
    .related-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(210px,1fr)); gap:16px; }
    .related-card { display:flex; flex-direction:column; gap:6px; text-decoration:none; color:var(--ink); border:1px solid var(--line); border-radius:10px; overflow:hidden; padding-bottom:12px; }
    .related-img { width:100%; height:auto; aspect-ratio:16/9; object-fit:cover; display:block; background:var(--soft); }
    .related-card .kicker, .related-card strong { padding:0 12px; font-size:13px; line-height:1.35; }
    .ftr { border-top:1px solid var(--line); background:var(--soft); padding:32px 20px; font-size:14px; color:var(--muted); }
    .ftr-in { max-width:1120px; margin:0 auto; display:flex; justify-content:space-between; gap:24px; flex-wrap:wrap; }
    .ftr-links { display:flex; gap:16px; flex-wrap:wrap; }
    .ftr-links a { color:var(--muted); text-decoration:none; }
  </style>
</head>
<body>
  <header class="hdr">
    <div class="hdr-in">
      <a class="brand" href="/" aria-label="Tic, página inicial">tic<span>.</span></a>
      <nav class="nav" aria-label="Navegação principal">
        <a href="/calculadora-de-horas/">Horas</a>
        <a href="/contador-de-dias/">Dias</a>
        <a href="/planejador-de-prazos/">Prazos</a>
        <a href="/calculadora-de-capacidade/">Capacidade</a>
        <a href="/planejador-de-escalas/">Escalas</a>
        <a href="/blog/" aria-current="page">Blog</a>
      </nav>
    </div>
  </header>

  <main>
    <nav class="crumb" aria-label="Navegação estrutural">
      <a href="/">Início</a><span>›</span><a href="/blog/">Blog</a><span>›</span><span>${escapeHtml(category)}</span>
    </nav>
    <article>
      <p class="kicker">${escapeHtml(category)}</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="lead">${escapeHtml(article.excerpt || description)}</p>
      <p class="byline">Por ${escapeHtml(article.authorName || 'Redação Tic')}${article.reviewerName ? ` · Revisão: ${escapeHtml(article.reviewerName)}` : ''}${publishedLabel ? ` · ${escapeHtml(publishedLabel)}` : ''} · ${readingMins} min de leitura</p>
      ${renderPicture(article, 'cover', 'cover', true)}
      ${tocHtml}
      <div class="body">
        ${rendered.html}
      </div>
      <div class="cta-box">
        <p>Pronto para aplicar na prática?</p>
        <a class="cta-btn" href="${escapeHtml(ctaHref)}">${escapeHtml(ctaLabel)}</a>
      </div>
      ${faqHtml}
      ${sourcesHtml}
    </article>
    ${relatedHtml}
  </main>

  <footer class="ftr">
    <div class="ftr-in">
      <div><strong>satortenet</strong> · Tic — Tempo e planejamento</div>
      <div class="ftr-links">
        <a href="/blog/">Blog</a>
        <a href="/blog/feed.xml">Feed RSS</a>
        <a href="/privacidade/">Privacidade</a>
        <a href="/termos/">Termos</a>
        <a href="${HUB_ORIGIN}/sobre/">Sobre</a>
        <a href="${HUB_ORIGIN}/contato/">Contato</a>
      </div>
    </div>
  </footer>
</body>
</html>`;
}

async function fetchFromPainel(env: TicBlogEnv, path: string): Promise<Response | null> {
  if (!env.PAINEL_SERVICE) {
    return null;
  }
  try {
    return await env.PAINEL_SERVICE.fetch(`${PAINEL_ORIGIN}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
  } catch {
    return null;
  }
}

async function listDynamicArticles(env: TicBlogEnv): Promise<readonly DynamicTicSummary[]> {
  const res = await fetchFromPainel(env, `/api/v1/public/editorial/${PRODUCT_ID}/articles?limit=50`);
  if (!res || !res.ok) return [];
  try {
    const data = (await res.json()) as { articles?: DynamicTicSummary[] };
    return Array.isArray(data.articles) ? data.articles : [];
  } catch {
    return [];
  }
}

async function getDynamicArticleDetail(
  env: TicBlogEnv,
  slug: string,
): Promise<DynamicTicDetail | null> {
  const res = await fetchFromPainel(
    env,
    `/api/v1/public/editorial/${PRODUCT_ID}/articles/${encodeURIComponent(slug)}`,
  );
  if (!res || !res.ok) return null;
  try {
    const data = (await res.json()) as {
      article?: DynamicTicDetail;
      coverMedia?: DynamicTicCoverMedia | null;
      publishedAt?: string;
    };
    if (!data.article) return null;
    const publishedAt = data.publishedAt ?? data.article.publishedAt;
    return {
      ...data.article,
      coverMedia: data.coverMedia ?? data.article.coverMedia ?? null,
      ...(publishedAt !== undefined ? { publishedAt } : {}),
    };
  } catch {
    return null;
  }
}

export async function handleTicBlogRequest(
  request: Request,
  env: TicBlogEnv,
  url: URL,
): Promise<Response | null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return null;
  }
  const { pathname } = url;

  if (pathname === '/sitemap.xml') {
    const staticResp = await env.ASSETS.fetch(request);
    if (!staticResp.ok) return staticResp;
    const staticXml = await staticResp.text();
    const dynamic = await listDynamicArticles(env);
    const merged = mergeSitemapXml(staticXml, dynamic);
    return new Response(request.method === 'HEAD' ? null : merged, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=900',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (pathname === '/blog/feed.xml') {
    const staticResp = await env.ASSETS.fetch(request);
    if (!staticResp.ok) return staticResp;
    const staticXml = await staticResp.text();
    const dynamic = await listDynamicArticles(env);
    const merged = mergeRssXml(staticXml, dynamic);
    return new Response(request.method === 'HEAD' ? null : merged, {
      status: 200,
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=900',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (pathname === '/blog') {
    return Response.redirect(`${url.origin}/blog/${url.search}`, 301);
  }

  if (pathname === '/blog/') {
    const staticResp = await env.ASSETS.fetch(request);
    if (!staticResp.ok) return staticResp;
    const staticHtml = await staticResp.text();
    const dynamic = await listDynamicArticles(env);
    const merged = renderTicMergedBlogIndexHtml(staticHtml, dynamic);
    const headers = new Headers(staticResp.headers);
    headers.set('Content-Type', 'text/html; charset=utf-8');
    headers.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=1800');
    return new Response(request.method === 'HEAD' ? null : merged, {
      status: 200,
      headers,
    });
  }

  if (pathname.startsWith('/blog/')) {
    const rawRest = pathname.slice('/blog/'.length);
    if (!rawRest || rawRest.includes('..') || rawRest.includes('\\')) {
      return null;
    }
    if (!rawRest.endsWith('/') && !rawRest.includes('.')) {
      return Response.redirect(`${url.origin}/blog/${rawRest}/${url.search}`, 301);
    }
    const slug = rawRest.replace(/\/+$/, '');
    if (!slug || slug.includes('/')) {
      return null;
    }
    const detail = await getDynamicArticleDetail(env, slug);
    if (detail && isRichDynamicTicArticle(detail)) {
      const related = await listDynamicArticles(env);
      const adsenseClientId = getAdsenseClientId(env);
      const adsenseActive =
        Boolean(adsenseClientId) && (detail.adPolicy ?? 'adsense_standard') === 'adsense_standard';
      const html = renderTicDynamicArticleHtml(detail, related, { adsenseClientId });
      return new Response(request.method === 'HEAD' ? null : html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag':
            env.ENV_NAME === 'production'
              ? 'index, follow, max-image-preview:large'
              : 'noindex, nofollow',
          'Cache-Control':
            env.ENV_NAME === 'production'
              ? 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600'
              : 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'X-Frame-Options': 'DENY',
          'Content-Security-Policy': buildBlogCsp(adsenseActive),
        },
      });
    }
    return env.ASSETS.fetch(request);
  }

  return null;
}
