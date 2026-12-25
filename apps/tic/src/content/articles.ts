import mediaManifest from './media-manifest.json';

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
  readonly coverAvif?: string | undefined;
  readonly coverWebp?: string | undefined;
  readonly cardAvif?: string | undefined;
  readonly cardWebp?: string | undefined;
  readonly coverAlt: string;
  readonly coverRights: string;
  readonly ctaHref: string;
  readonly ctaLabel: string;
}

export const SITE_URL = import.meta.env.PUBLIC_SITE_URL ?? 'https://tic.satortenet.com';

const USE_R2_MEDIA = import.meta.env.PUBLIC_USE_R2_MEDIA === 'true';

export const DEFAULT_OG_IMAGE = resolveDefaultOgImage();

function resolveDefaultOgImage(): string {
  const fallback = '/images/como-calcular-horas-trabalhadas.svg';
  if (!USE_R2_MEDIA) return fallback;
  const entry = (mediaManifest as Record<string, MediaManifestEntry>)[
    'como-calcular-horas-trabalhadas'
  ];
  return entry?.coverWebp ?? fallback;
}

interface MediaManifestEntry {
  readonly coverAvif?: string;
  readonly coverWebp?: string;
  readonly cardAvif?: string;
  readonly cardWebp?: string;
}

function resolveMediaFields(
  slug: string,
  localFallback: string,
): Pick<ArticleMetadata, 'coverImage' | 'coverAvif' | 'coverWebp' | 'cardAvif' | 'cardWebp'> {
  if (!USE_R2_MEDIA) {
    return { coverImage: localFallback };
  }
  const entry = (mediaManifest as Record<string, MediaManifestEntry>)[slug];
  if (!entry) {
    return { coverImage: localFallback };
  }
  return {
    coverImage: entry.coverWebp ?? localFallback,
    coverAvif: entry.coverAvif,
    coverWebp: entry.coverWebp,
    cardAvif: entry.cardAvif,
    cardWebp: entry.cardWebp,
  };
}

export const ARTICLES: readonly ArticleMetadata[] = [
  {
    slug: 'como-organizar-escala-de-trabalho-sem-lacunas',
    title: 'Como organizar escalas de trabalho e cobertura 24h sem lacunas',
    description:
      'Entenda como combinar disponibilidade, pausas flexíveis e regras de descanso para evitar horários descobertos em datas especiais e turnos.',
    category: 'Escalas',
    author: 'Redação Tic',
    reviewer: 'Revisão editorial Tic',
    publishedAtIso: '2026-12-24',
    updatedAtIso: '2026-12-24',
    publishedLabel: '24 dez. 2026',
    ...resolveMediaFields(
      'como-organizar-escala-de-trabalho-sem-lacunas',
      '/images/como-organizar-escala-de-trabalho-sem-lacunas.svg',
    ),
    coverAlt:
      'Ilustração editorial mostrando cobertura de 24 horas em três turnos de 8 horas com pausas flexíveis e duas pessoas simultâneas.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    ctaHref: '/planejador-de-escalas',
    ctaLabel: 'Abrir planejador de escalas',
  },
  {
    slug: 'capacidade-de-equipe-horas-necessarias-e-disponiveis',
    title: 'Capacidade de equipe: horas necessárias, ausências e saldo efetivo',
    description:
      'Entenda por que planejar sobre horas nominais gera atrasos, como descontar ausências e comparar cenários A e B com clareza.',
    category: 'Capacidade',
    author: 'Redação Tic',
    reviewer: 'Revisão editorial Tic',
    publishedAtIso: '2026-12-24',
    updatedAtIso: '2026-12-24',
    publishedLabel: '24 dez. 2026',
    ...resolveMediaFields(
      'capacidade-de-equipe-horas-necessarias-e-disponiveis',
      '/images/capacidade-de-equipe-horas-necessarias-e-disponiveis.svg',
    ),
    coverAlt:
      'Ilustração editorial comparando 120 horas nominais de equipe contra 108 horas efetivas após descontar 12 horas de ausências.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    ctaHref: '/calculadora-de-capacidade',
    ctaLabel: 'Abrir calculadora de capacidade',
  },
  {
    slug: 'como-estimar-prazo-por-horas-disponiveis',
    title: 'Como estimar um prazo por horas disponíveis e replanejar imprevistos',
    description:
      'Veja como transformar horas de esforço em data de entrega real, aplicar margem e recalcular folga ou déficit quando surge um imprevisto.',
    category: 'Prazos',
    author: 'Redação Tic',
    reviewer: 'Revisão editorial Tic',
    publishedAtIso: '2026-12-24',
    updatedAtIso: '2026-12-24',
    publishedLabel: '24 dez. 2026',
    ...resolveMediaFields(
      'como-estimar-prazo-por-horas-disponiveis',
      '/images/como-estimar-prazo-por-horas-disponiveis.svg',
    ),
    coverAlt:
      'Ilustração editorial minimalista mostrando a distribuição de 15 horas de trabalho ao longo dos dias até a entrega em 28 de dezembro.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    ctaHref: '/planejador-de-prazos',
    ctaLabel: 'Abrir planejador de prazos',
  },
  {
    slug: 'diferenca-entre-dias-corridos-e-dias-uteis',
    title: 'Diferença entre dias corridos e dias úteis na prática',
    description:
      'Entenda como incluir ou excluir extremidades, considerar feriados nacionais fixos e somar dias úteis sem erro em anos bissextos.',
    category: 'Dias',
    author: 'Redação Tic',
    reviewer: 'Revisão editorial Tic',
    publishedAtIso: '2026-12-24',
    updatedAtIso: '2026-12-24',
    publishedLabel: '24 dez. 2026',
    ...resolveMediaFields(
      'diferenca-entre-dias-corridos-e-dias-uteis',
      '/images/diferenca-entre-dias-corridos-e-dias-uteis.svg',
    ),
    coverAlt:
      'Ilustração editorial minimalista de um calendário semanal destacando dias úteis em azul e fim de semana em cinza claro.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    ctaHref: '/contador-de-dias',
    ctaLabel: 'Abrir contador de dias',
  },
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
    ...resolveMediaFields(
      'como-calcular-horas-trabalhadas',
      '/images/como-calcular-horas-trabalhadas.svg',
    ),
    coverAlt:
      'Ilustração editorial minimalista representando cálculo de horas trabalhadas e intervalos em um relógio linear azul e cinza.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    ctaHref: '/calculadora-de-horas',
    ctaLabel: 'Abrir calculadora de horas',
  },
];
