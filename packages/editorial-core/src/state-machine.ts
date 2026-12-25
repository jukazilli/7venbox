import {
  EditorialError,
  type ArticleStatus,
  type EditorialSource,
  type ReviewChecklist,
  type RevisionStatus,
} from './types.ts';

const ARTICLE_TRANSITIONS: Readonly<Record<ArticleStatus, readonly ArticleStatus[]>> = {
  idea: ['draft', 'archived'],
  draft: ['draft', 'review', 'archived'],
  review: ['draft', 'approved', 'archived'],
  approved: ['draft', 'scheduled', 'release_pending', 'published', 'archived'],
  scheduled: ['draft', 'approved', 'release_pending', 'archived'],
  release_pending: ['published', 'approved', 'scheduled'],
  published: ['draft', 'approved', 'archived'],
  archived: ['draft'],
};

const REVISION_TRANSITIONS: Readonly<Record<RevisionStatus, readonly RevisionStatus[]>> = {
  draft: ['draft', 'review'],
  review: ['draft', 'approved'],
  approved: ['superseded'],
  superseded: [],
};

export function canTransitionArticleStatus(from: ArticleStatus, to: ArticleStatus): boolean {
  return ARTICLE_TRANSITIONS[from].includes(to);
}

export function canTransitionRevisionStatus(from: RevisionStatus, to: RevisionStatus): boolean {
  return REVISION_TRANSITIONS[from].includes(to);
}

export interface ReviewValidationInput {
  readonly title: string;
  readonly seoDescription: string;
  readonly markdownBody: string;
  readonly sources: readonly EditorialSource[];
  readonly coverAlt: string;
  readonly ctaHref: string;
  readonly checklist: ReviewChecklist;
}

function isSafeHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateReviewChecklist(
  input: ReviewValidationInput,
): { readonly ok: true } | { readonly ok: false; readonly issues: readonly string[] } {
  const issues: string[] = [];

  const titleLen = input.title.trim().length;
  if (titleLen < 10 || titleLen > 160) {
    issues.push('O título deve ter entre 10 e 160 caracteres.');
  }

  const descLen = input.seoDescription.trim().length;
  if (descLen < 50 || descLen > 320) {
    issues.push('A descrição SEO deve ter entre 50 e 320 caracteres.');
  }

  if (input.markdownBody.trim().length < 120) {
    issues.push('O corpo em Markdown deve ter pelo menos 120 caracteres.');
  }

  if (input.coverAlt.trim().length < 10) {
    issues.push('O texto alternativo (alt) da capa deve ter pelo menos 10 caracteres.');
  }

  const cta = input.ctaHref.trim();
  if (!cta.startsWith('/') && !isSafeHttpsUrl(cta)) {
    issues.push('O link do CTA deve ser um caminho relativo (/) ou URL https:// válida.');
  }

  if (input.sources.length === 0) {
    issues.push('Inclua pelo menos uma fonte com URL https:// e data de consulta.');
  } else {
    for (const source of input.sources) {
      if (!source.label.trim() || !isSafeHttpsUrl(source.url) || !source.checkedAt.trim()) {
        issues.push('Todas as fontes devem informar rótulo, URL https:// válida e data.');
        break;
      }
    }
  }

  if (!input.checklist.sourcesVerified) {
    issues.push('Confirme a verificação das fontes.');
  }
  if (!input.checklist.coverAltVerified) {
    issues.push('Confirme a revisão da capa e do texto alternativo.');
  }
  if (!input.checklist.toolCtaVerified) {
    issues.push('Confirme que o CTA aponta para uma ferramenta ativa.');
  }
  if (!input.checklist.seoMetadataVerified) {
    issues.push('Confirme a revisão de título, slug e descrição SEO.');
  }
  if (!input.checklist.humanClaimsVerified) {
    issues.push('Confirme a revisão humana de exemplos e afirmações factuais.');
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }
  return { ok: true };
}

/**
 * Enforces that only human-approved revisions can be scheduled for a future UTC instant.
 */
export function assertCanScheduleRevision(
  revisionStatus: RevisionStatus,
  publishAtUtcIso: string,
  nowIso: string,
): void {
  if (revisionStatus !== 'approved') {
    throw new EditorialError(
      'REVISION_NOT_APPROVED',
      'Somente revisões aprovadas por revisão humana podem ser agendadas.',
    );
  }
  const publishMs = Date.parse(publishAtUtcIso);
  const nowMs = Date.parse(nowIso);
  if (Number.isNaN(publishMs) || Number.isNaN(nowMs)) {
    throw new EditorialError('INVALID_DATE', 'Data de agendamento inválida.');
  }
  if (publishMs <= nowMs) {
    throw new EditorialError(
      'SCHEDULE_IN_PAST',
      'A data e hora de publicação devem estar no futuro.',
    );
  }
}

/**
 * Computes a deterministic SHA-256 hex digest using Web Crypto (Node 22+ and Cloudflare Workers).
 */
export async function computeContentSha256(payload: string): Promise<string> {
  const bytes = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
