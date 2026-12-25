import {
  EditorialError,
  type EditorialSource,
  type MarkdownFrontmatterImportResult,
} from './types.ts';

/**
 * Normalizes a pt-BR title into an URL-safe slug (lowercase ASCII letters, digits, hyphens).
 */
export function normalizeSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseSourcesBlock(lines: readonly string[]): readonly EditorialSource[] {
  const sources: EditorialSource[] = [];
  let current: { label?: string; url?: string; checkedAt?: string } = {};

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('- ')) {
      if (current.label || current.url) {
        if (current.label && current.url) {
          sources.push({
            label: current.label,
            url: current.url,
            checkedAt: current.checkedAt ?? new Date().toISOString().slice(0, 10),
          });
        }
        current = {};
      }
      const afterDash = trimmed.slice(2).trim();
      const idx = afterDash.indexOf(':');
      if (idx > 0) {
        const key = afterDash.slice(0, idx).trim();
        const val = unquote(afterDash.slice(idx + 1));
        if (key === 'label') current.label = val;
        if (key === 'url') current.url = val;
        if (key === 'checked_at' || key === 'checkedAt') current.checkedAt = val;
      }
      continue;
    }

    const idx = trimmed.indexOf(':');
    if (idx > 0) {
      const key = trimmed.slice(0, idx).trim();
      const val = unquote(trimmed.slice(idx + 1));
      if (key === 'label') current.label = val;
      if (key === 'url') current.url = val;
      if (key === 'checked_at' || key === 'checkedAt') current.checkedAt = val;
    }
  }

  if (current.label && current.url) {
    sources.push({
      label: current.label,
      url: current.url,
      checkedAt: current.checkedAt ?? new Date().toISOString().slice(0, 10),
    });
  }

  return sources;
}

/**
 * Parses Markdown with simple YAML-like frontmatter (`--- ... ---`).
 * Designed for manual ChatGPT-to-Panel import fallback when MCP write is unavailable.
 */
export function parseMarkdownWithFrontmatter(raw: string): MarkdownFrontmatterImportResult {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);
  if (!match) {
    throw new EditorialError(
      'FRONTMATTER_MISSING',
      'O arquivo deve começar com bloco de frontmatter delimitado por ---.',
    );
  }

  const frontmatterRaw = match[1] ?? '';
  const body = (match[2] ?? '').trim();
  const fields = new Map<string, string>();
  const sourceLines: string[] = [];
  let inSources = false;

  for (const line of frontmatterRaw.split('\n')) {
    if (inSources) {
      if (/^\s+/.test(line) || line.trim().startsWith('- ')) {
        sourceLines.push(line);
        continue;
      }
      inSources = false;
    }

    const idx = line.indexOf(':');
    if (idx <= 0) {
      continue;
    }
    const key = line.slice(0, idx).trim();
    const rest = line.slice(idx + 1).trim();
    if (key === 'sources') {
      inSources = true;
      continue;
    }
    fields.set(key, unquote(rest));
  }

  const title = fields.get('title') ?? '';
  if (title.length < 5) {
    throw new EditorialError(
      'FRONTMATTER_TITLE_MISSING',
      'Informe um campo "title" válido no frontmatter.',
    );
  }

  const slug = normalizeSlug(fields.get('slug') ?? title);
  const category = fields.get('category') ?? 'Geral';
  const seoDescription = fields.get('description') ?? fields.get('seo_description') ?? '';
  const excerpt = fields.get('excerpt') ?? seoDescription;
  const ctaHref = fields.get('cta_href') ?? '/';
  const ctaLabel = fields.get('cta_label') ?? 'Abrir ferramenta';
  const authorName = fields.get('author') ?? 'Redação Tic';
  const coverAlt = fields.get('cover_alt') ?? '';
  const coverRights =
    fields.get('cover_rights') ?? 'Ilustração original produzida para a satortenet.';
  const aiAssistedRaw = (fields.get('ai_assisted') ?? 'false').toLowerCase();
  const aiAssisted = aiAssistedRaw === 'true' || aiAssistedRaw === 'sim' || aiAssistedRaw === 'yes';

  return {
    title,
    slug,
    category,
    seoDescription,
    excerpt,
    ctaHref,
    ctaLabel,
    authorName,
    coverAlt,
    coverRights,
    aiAssisted,
    sources: parseSourcesBlock(sourceLines),
    markdownBody: body,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHref(rawHref: string): string | null {
  const trimmed = rawHref.trim();
  if (trimmed === '') {
    return null;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function renderInlineMarkdown(raw: string): string {
  // Step 1: Escape all raw HTML first so no tag/script/onerror can ever survive.
  let out = escapeHtml(raw);

  // Step 2: Inline code (`code`)
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Step 3: Bold and italic
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Step 4: Links [text](url) — allow only safe relative '/' or 'https://' URLs
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, encodedUrl: string) => {
    const decodedUrl = encodedUrl.replace(/&amp;/g, '&');
    const safe = sanitizeHref(decodedUrl);
    if (!safe) {
      return label;
    }
    const isExternal = safe.startsWith('https://');
    const rel = isExternal ? ' rel="noopener noreferrer"' : '';
    return `<a href="${escapeHtml(safe)}"${rel}>${label}</a>`;
  });

  return out;
}

/**
 * Converts Markdown into sanitized HTML strictly blocking raw HTML, scripts, event handlers,
 * and unsafe URL schemes (`javascript:`, `data:`, `vbscript:`).
 */
export function renderSafeMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (trimmed === '') {
      i += 1;
      continue;
    }

    // Headings (limit to h2/h3 inside article body to preserve single page h1)
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const hashes = headingMatch[1] ?? '##';
      const content = headingMatch[2] ?? '';
      const level = hashes.length === 3 ? 'h3' : 'h2';
      html.push(`<${level}>${renderInlineMarkdown(content)}</${level}>`);
      i += 1;
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = (lines[i] ?? '').trim();
        if (!/^[-*]\s+/.test(current)) {
          break;
        }
        items.push(`<li>${renderInlineMarkdown(current.replace(/^[-*]\s+/, ''))}</li>`);
        i += 1;
      }
      html.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = (lines[i] ?? '').trim();
        if (!/^\d+\.\s+/.test(current)) {
          break;
        }
        items.push(`<li>${renderInlineMarkdown(current.replace(/^\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      html.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Markdown pipe table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|[\s|:-]*$/.test((lines[i + 1] ?? '').trim())
    ) {
      const parseCells = (row: string): string[] =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headerCells = parseCells(trimmed);
      i += 2;
      const bodyRows: string[] = [];
      while (i < lines.length) {
        const rowLine = (lines[i] ?? '').trim();
        if (!rowLine.includes('|')) {
          break;
        }
        const cells = parseCells(rowLine);
        bodyRows.push(
          `<tr>${cells.map((c) => `<td>${renderInlineMarkdown(c)}</td>`).join('')}</tr>`,
        );
        i += 1;
      }
      html.push(
        `<div class="tic-table-wrap"><table class="tic-table"><thead><tr>${headerCells
          .map((c) => `<th>${renderInlineMarkdown(c)}</th>`)
          .join('')}</tr></thead><tbody>${bodyRows.join('')}</tbody></table></div>`,
      );
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = (lines[i] ?? '').trim();
      if (
        current === '' ||
        /^#{1,3}\s+/.test(current) ||
        /^[-*]\s+/.test(current) ||
        /^\d+\.\s+/.test(current)
      ) {
        break;
      }
      paraLines.push(current);
      i += 1;
    }
    html.push(`<p>${renderInlineMarkdown(paraLines.join(' '))}</p>`);
  }

  return html.join('\n');
}
