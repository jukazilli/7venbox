import type {
  AdPolicy,
  EditorialFaqItem,
  EditorialSource,
  SeoCheckItem,
  SeoDiagnosticResult,
} from './types.ts';

export const ALLOWED_AD_POLICIES: readonly AdPolicy[] = [
  'adsense_standard',
  'house_cta_only',
  'no_ads',
];

const YMYL_PRODUCTS = new Set(['myfitpenpal']);

const PROHIBITED_HEALTH_PATTERNS: readonly { readonly pattern: RegExp; readonly label: string }[] =
  [
    { pattern: /\bgarante\s+emagrecimento\b/i, label: 'Promessa absoluta de emagrecimento' },
    {
      pattern: /\bcura\s+(definitiva|garantida|a\s+obesidade|o\s+diabetes)\b/i,
      label: 'Promessa de cura clínica',
    },
    { pattern: /\bdose\s+recomendada\b/i, label: 'Indicação de dose medicamentosa' },
    {
      pattern: /\bsubstitua\s+seu\s+m[eé]dico\b/i,
      label: 'Orientação para substituir atendimento médico',
    },
    { pattern: /\bsem\s+nenhum\s+risco\b/i, label: 'Minimização indevida de risco clínico' },
    { pattern: /\bevita\s+flacidez\s+garantid/i, label: 'Promessa não comprovada sobre flacidez' },
    {
      pattern: /\b(ozempic|mounjaro|wegovy|saxenda|rybelsus|victoza|zepbound)\b/i,
      label:
        'Menção a marca comercial de medicamento (use termos genéricos como "canetas emagrecedoras" ou "terapia prescrita")',
    },
  ];

function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|=-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForMatch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function countMarkdownWords(markdown: string): number {
  const plain = stripMarkdown(markdown);
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

export function estimateReadingTimeMinutes(markdown: string): number {
  const words = countMarkdownWords(markdown);
  const mins = Math.ceil(Math.max(words, 1) / 200);
  return Math.min(Math.max(mins, 1), 60);
}

export function sanitizeAdPolicy(raw: unknown): AdPolicy {
  if (raw === 'house_cta_only' || raw === 'no_ads' || raw === 'adsense_standard') {
    return raw;
  }
  return 'adsense_standard';
}

export function sanitizeFaqItems(raw: unknown): readonly EditorialFaqItem[] {
  if (!Array.isArray(raw)) return [];
  const out: EditorialFaqItem[] = [];
  for (const item of raw) {
    if (typeof item === 'object' && item !== null) {
      const rec = item as Record<string, unknown>;
      const question = typeof rec.question === 'string' ? rec.question.trim().slice(0, 200) : '';
      const answer = typeof rec.answer === 'string' ? rec.answer.trim().slice(0, 600) : '';
      if (question.length >= 6 && answer.length >= 10) {
        out.push({ question, answer });
      }
    }
    if (out.length >= 8) break;
  }
  return out;
}

export function sanitizeKeywords(raw: unknown): readonly string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().slice(0, 80);
    const key = normalizeForMatch(clean);
    if (clean.length >= 2 && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
    if (out.length >= 10) break;
  }
  return out;
}

export interface EvaluateArticleSeoInput {
  readonly productId: string;
  readonly title: string;
  readonly slug: string;
  readonly seoDescription: string;
  readonly focusKeyword?: string;
  readonly secondaryKeywords?: readonly string[];
  readonly markdownBody: string;
  readonly sources: readonly EditorialSource[];
  readonly faqItems?: readonly EditorialFaqItem[];
  readonly coverAlt?: string;
  readonly adPolicy?: AdPolicy;
}

/**
 * Evaluates practical SEO, E-E-A-T, and AdSense-readiness signals for an editorial article.
 * Score ranges from 0 to 100.
 */
export function evaluateArticleSeo(input: EvaluateArticleSeoInput): SeoDiagnosticResult {
  const title = input.title.trim();
  const slug = input.slug.trim();
  const desc = input.seoDescription.trim();
  const focus = (input.focusKeyword ?? '').trim();
  const md = input.markdownBody.trim();
  const coverAlt = (input.coverAlt ?? '').trim();
  const faqs = input.faqItems ?? [];
  const validSources = input.sources.filter(
    (s) => s.label.trim().length > 0 && /^https?:\/\//i.test(s.url.trim()),
  );
  const h2Count = (md.match(/^##\s+.+$/gm) ?? []).length;
  const wordCount = countMarkdownWords(md);
  const readingTimeMinutes = estimateReadingTimeMinutes(md);
  const isYmyl = YMYL_PRODUCTS.has(input.productId);
  const minWords = isYmyl ? 900 : 700;

  const normTitle = normalizeForMatch(title);
  const normSlug = normalizeForMatch(slug).replace(/-/g, ' ');
  const normBody = normalizeForMatch(stripMarkdown(md));
  const normFocus = normalizeForMatch(focus);

  const checks: SeoCheckItem[] = [
    {
      id: 'title_length',
      label: 'Título SEO (35–65 caracteres)',
      passed: title.length >= 35 && title.length <= 65,
      detail: `${title.length} caracteres`,
    },
    {
      id: 'meta_description',
      label: 'Meta description (120–165 caracteres)',
      passed: desc.length >= 120 && desc.length <= 165,
      detail: `${desc.length} caracteres`,
    },
    {
      id: 'focus_keyword_presence',
      label: 'Palavra-chave foco no título, slug e texto',
      passed:
        normFocus.length >= 3 &&
        normTitle.includes(normFocus) &&
        normSlug.includes(normFocus) &&
        normBody.includes(normFocus),
      detail: focus
        ? `Título: ${normTitle.includes(normFocus) ? 'sim' : 'não'} · Slug: ${normSlug.includes(normFocus) ? 'sim' : 'não'} · Corpo: ${normBody.includes(normFocus) ? 'sim' : 'não'}`
        : 'Palavra-chave foco não definida',
    },
    {
      id: 'depth_words',
      label: `Profundidade mínima (${minWords}+ palavras)`,
      passed: wordCount >= minWords,
      detail: `${wordCount} palavras (~${readingTimeMinutes} min)`,
    },
    {
      id: 'structure_h2',
      label: 'Estrutura com subtítulos H2 (mínimo 2)',
      passed: h2Count >= 2,
      detail: `${h2Count} subtítulo(s) H2`,
    },
    {
      id: 'sources_verified',
      label: 'Fontes confiáveis com URL (mínimo 2)',
      passed: validSources.length >= 2,
      detail: `${validSources.length} fonte(s) com URL`,
    },
    {
      id: 'faq_schema',
      label: 'Perguntas frequentes FAQ (mínimo 2)',
      passed: faqs.length >= 2,
      detail: `${faqs.length} FAQ(s) estruturada(s)`,
    },
    {
      id: 'cover_alt',
      label: 'Texto alternativo da capa (alt text)',
      passed: coverAlt.length >= 10,
      detail: coverAlt.length >= 10 ? 'Preenchido' : 'Ausente ou muito curto',
    },
  ];

  const weights: Readonly<Record<string, number>> = {
    title_length: 12,
    meta_description: 12,
    focus_keyword_presence: 16,
    depth_words: 20,
    structure_h2: 10,
    sources_verified: 14,
    faq_schema: 10,
    cover_alt: 6,
  };

  let score = 0;
  for (const check of checks) {
    if (check.passed) {
      score += weights[check.id] ?? 0;
    }
  }

  const warnings: string[] = [];
  if (isYmyl) {
    const combined = `${title}\n${desc}\n${md}`;
    for (const rule of PROHIBITED_HEALTH_PATTERNS) {
      if (rule.pattern.test(combined)) {
        warnings.push(`Risco YMYL/AdSense: ${rule.label}.`);
      }
    }
  }
  if (input.adPolicy === 'adsense_standard' && wordCount < 500) {
    warnings.push(
      'Artigo muito curto para exibição segura de Google AdSense (risco de Low Value Content).',
    );
  }
  if (isYmyl && validSources.length === 0) {
    warnings.push(
      'Conteúdo de saúde exige fontes oficiais (SBD, MS, Anvisa, TACO/TBCA) para E-E-A-T.',
    );
  }

  return {
    score: Math.min(100, Math.max(0, score)),
    wordCount,
    readingTimeMinutes,
    checks,
    warnings,
  };
}
