export type EditorialProductId =
  | 'tic'
  | 'myfitpenpal'
  | 'festi'
  | 'linka' // LEGACY ONLY — superseded by 'likify'; never use in new code
  | 'likify'
  | 'recipme'
  | 'comchef'
  | 'rekfy';

export const EDITORIAL_PRODUCTS: readonly EditorialProductId[] = [
  'tic',
  'myfitpenpal',
  'festi',
  'linka', // LEGACY ONLY — superseded by 'likify'; never use in new code
  'likify',
  'recipme',
  'comchef',
  'rekfy',
];

export type ArticleStatus =
  | 'idea'
  | 'draft'
  | 'review'
  | 'approved'
  | 'scheduled'
  | 'release_pending'
  | 'published'
  | 'archived';

export type RevisionStatus = 'draft' | 'review' | 'approved' | 'superseded';

export type ScheduleStatus =
  'scheduled' | 'claimed' | 'release_pending' | 'published' | 'failed' | 'canceled';

export type AdminRole = 'owner' | 'editor' | 'viewer';

export type McpScope = 'editorial:read' | 'draft:write' | 'draft:submit' | 'schedule:write';

export type AdPolicy = 'adsense_standard' | 'house_cta_only' | 'no_ads';

export interface EditorialFaqItem {
  readonly question: string;
  readonly answer: string;
}

export interface SeoCheckItem {
  readonly id: string;
  readonly label: string;
  readonly passed: boolean;
  readonly detail: string;
}

export interface SeoDiagnosticResult {
  readonly score: number;
  readonly wordCount: number;
  readonly readingTimeMinutes: number;
  readonly checks: readonly SeoCheckItem[];
  readonly warnings: readonly string[];
}

export interface EditorialSource {
  readonly label: string;
  readonly url: string;
  readonly checkedAt: string;
}

export interface ReviewChecklist {
  readonly sourcesVerified: boolean;
  readonly coverAltVerified: boolean;
  readonly toolCtaVerified: boolean;
  readonly seoMetadataVerified: boolean;
  readonly humanClaimsVerified: boolean;
}

export interface MarkdownFrontmatterImportResult {
  readonly title: string;
  readonly slug: string;
  readonly category: string;
  readonly seoDescription: string;
  readonly excerpt: string;
  readonly ctaHref: string;
  readonly ctaLabel: string;
  readonly authorName: string;
  readonly coverAlt: string;
  readonly coverRights: string;
  readonly aiAssisted: boolean;
  readonly sources: readonly EditorialSource[];
  readonly markdownBody: string;
}

export interface RevisionDiffLine {
  readonly type: 'same' | 'added' | 'removed';
  readonly text: string;
}

export class EditorialError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'EditorialError';
    this.code = code;
  }
}
