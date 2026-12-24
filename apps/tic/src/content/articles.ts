export interface ArticleMetadata {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly category: string;
  readonly author: string;
  readonly reviewer: string;
  readonly publishedAtIso: string;
  readonly updatedAtIso: string;
  readonly publishedLabel: string;
  readonly coverImage: string;
  readonly coverAlt: string;
  readonly coverRights: string;
  readonly ctaHref: string;
  readonly ctaLabel: string;
}

export const SITE_URL = 'https://tic.satortenet.com';

export const ARTICLES: readonly ArticleMetadata[] = [
  {
    slug: 'como-calcular-horas-trabalhadas',
    title: 'Como calcular horas trabalhadas, pausas e turno noturno',
    description:
      'Veja como somar durações acima de 24 horas, descontar intervalos e converter horas decimais sem confundir 7,30 h com 7h 30min.',
    category: 'Horas',
    author: 'Redação Tic',
    reviewer: 'Revisão editorial Tic',
    publishedAtIso: '2026-12-24',
    updatedAtIso: '2026-12-24',
    publishedLabel: '24 dez. 2026',
    coverImage: '/images/como-calcular-horas-trabalhadas.svg',
    coverAlt:
      'Ilustração editorial minimalista representando cálculo de horas trabalhadas e intervalos em um relógio linear azul e cinza.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    ctaHref: '/calculadora-de-horas',
    ctaLabel: 'Abrir calculadora de horas',
  },
];
