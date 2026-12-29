import { EditorialError, type AdPolicy, type EditorialProductId } from './types.ts';

export interface BlogCtaOption {
  readonly href: string;
  readonly label: string;
}

export interface BlogEditorialProfile {
  readonly productId: EditorialProductId;
  readonly blogName: string;
  readonly blogUrl: string;
  readonly articleUrlPattern: string;
  readonly trailingSlash: boolean;
  readonly blogLive: boolean;
  readonly subjectSummary: string;
  readonly targetAudience: string;
  readonly allowedCategories: readonly string[];
  readonly defaultCategory: string;
  readonly allowedCtas: readonly BlogCtaOption[];
  readonly defaultCtaHref: string;
  readonly defaultCtaLabel: string;
  readonly minWords: number;
  readonly isYmyl: boolean;
  readonly defaultAdPolicy: AdPolicy;
  readonly editorialRules: readonly string[];
  readonly forbiddenTopics: readonly string[];
  readonly exampleTopics: readonly string[];
}

export interface BlogDraftRoutingInput {
  readonly productId: EditorialProductId;
  readonly category: string;
  readonly ctaHref?: string;
  readonly ctaLabel?: string;
  readonly title: string;
  readonly markdownBody: string;
}

export interface BlogDraftRoutingResult {
  readonly category: string;
  readonly ctaHref: string;
  readonly ctaLabel: string;
  readonly warnings: readonly string[];
}

function normalizeMatchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export const BLOG_EDITORIAL_PROFILES: Readonly<Record<EditorialProductId, BlogEditorialProfile>> = {
  tic: {
    productId: 'tic',
    blogName: 'Blog Tic',
    blogUrl: 'https://tic.satortenet.com/blog/',
    articleUrlPattern: 'https://tic.satortenet.com/blog/{slug}/',
    trailingSlash: true,
    blogLive: true,
    subjectSummary:
      'Gestão de tempo, cálculo de horas trabalhadas, dias úteis e feriados, prazos, capacidade de equipe e organização de escalas de trabalho (12x36, 6x1, 5x2, cobertura 24h).',
    targetAudience:
      'Profissionais, gestores de equipe, pequenos negócios, RH e trabalhadores que precisam calcular jornadas, prazos e escalas com clareza.',
    allowedCategories: ['Horas', 'Dias', 'Prazos', 'Capacidade', 'Escalas'],
    defaultCategory: 'Escalas',
    allowedCtas: [
      { href: '/calculadora-de-horas/', label: 'Abrir calculadora de horas' },
      { href: '/contador-de-dias/', label: 'Abrir contador de dias' },
      { href: '/planejador-de-prazos/', label: 'Abrir planejador de prazos' },
      { href: '/calculadora-de-capacidade/', label: 'Abrir calculadora de capacidade' },
      { href: '/planejador-de-escalas/', label: 'Abrir planejador de escalas' },
      { href: '/', label: 'Abrir ferramentas do Tic' },
    ],
    defaultCtaHref: '/planejador-de-escalas/',
    defaultCtaLabel: 'Abrir planejador de escalas',
    minWords: 700,
    isYmyl: false,
    defaultAdPolicy: 'adsense_standard',
    editorialRules: [
      'Usar exemplos numéricos verificáveis e linguagem direta em português do Brasil.',
      'Ao citar regras de jornada, férias ou feriados, sempre lembrar de conferir convenção coletiva (CCT) e orientação trabalhista aplicável.',
      'Linkar para a calculadora correspondente do Tic usando barra final no href (ex.: /planejador-de-escalas/).',
      'Usar mínimo de 700 palavras, 2+ subtítulos H2, 2+ fontes confiáveis com URL e 2+ perguntas FAQ.',
    ],
    forbiddenTopics: [
      'Emagrecimento, canetas emagrecedoras, GLP-1, dietas ou treinos de academia (assunto do blog myfitpenpal).',
      'Gravação de tela online, WebM, Google Drive ou suporte técnico de ERP (assunto do blog rekfy).',
      'Garantias jurídicas trabalhistas absolutas sem ressalva de conferência CLT/CCT.',
    ],
    exampleTopics: [
      'Como montar escala 12x36 com cobertura sem lacunas',
      'Diferença entre dias corridos e dias úteis no cálculo de prazos',
      'Como calcular capacidade produtiva semanal de uma equipe enxuta',
    ],
  },
  myfitpenpal: {
    productId: 'myfitpenpal',
    blogName: 'Blog MyFitPenPal',
    blogUrl: 'https://sellmyfitpenpal.satortenet.com/blog',
    articleUrlPattern: 'https://sellmyfitpenpal.satortenet.com/blog/{slug}',
    trailingSlash: false,
    blogLive: true,
    subjectSummary:
      'Rotina prática de acompanhamento para pessoas que usam canetas emagrecedoras sob orientação médica: organização de alimentação e proteína, treino de força (academia ou casa), registro de medidas, sintomas, doses e aplicativos de emagrecimento.',
    targetAudience:
      'Pessoas em acompanhamento médico para controle de peso com canetas emagrecedoras que buscam organização diária, força muscular e rotina sustentável.',
    allowedCategories: [
      'Emagrecimento',
      'Canetas e Rotina',
      'Apps e Organização',
      'Treinos e Força',
      'Alimentação e Proteína',
    ],
    defaultCategory: 'Canetas e Rotina',
    allowedCtas: [
      { href: '/', label: 'Conhecer o MyFitPenPal' },
      { href: '/#demo-interativa', label: 'Ver o app por dentro' },
      { href: '/#no-pacote', label: 'Ver o que está incluído' },
      { href: '/#preco', label: 'Garantir acesso anual' },
    ],
    defaultCtaHref: '/',
    defaultCtaLabel: 'Conhecer o MyFitPenPal',
    minWords: 900,
    isYmyl: true,
    defaultAdPolicy: 'adsense_standard',
    editorialRules: [
      'CONTEÚDO YMYL (SAÚDE): nunca citar marcas comerciais de medicamentos (Ozempic, Mounjaro, Wegovy, Saxenda, Rybelsus, Victoza, Zepbound). Use termos genéricos como "canetas emagrecedoras" ou "terapia prescrita".',
      'Nunca indicar doses, ajustes de prescrição ou fazer promessas clínicas (ex.: "garante emagrecimento", "cura", "sem risco", "evita flacidez garantido").',
      'Sempre recomendar acompanhamento médico e nutricional individualizado.',
      'Citar no mínimo 2 fontes oficiais com URL (Ministério da Saúde, SBD, ABESO, Anvisa, TACO/TBCA, OMS).',
      'Mínimo de 900 palavras com profundidade real, 2+ subtítulos H2, 2+ FAQs e cadência segura (evitar publicação horária em saúde).',
    ],
    forbiddenTopics: [
      'Cálculo de horas trabalhadas, escalas 12x36, feriados ou CLT (assunto do blog tic).',
      'Gravação de tela online, escopo Google Drive ou implantação de ERP (assunto do blog rekfy).',
      'Prescrição médica, comparação de marcas comerciais de medicamentos ou relatos clínicos não verificados.',
    ],
    exampleTopics: [
      'Como organizar o registro de aplicações e sintomas na rotina semanal',
      'Por que priorizar treino de força e proteína durante o processo de emagrecimento',
      'Como escolher um aplicativo de rotina para acompanhar medidas sem ansiedade',
    ],
  },
  rekfy: {
    productId: 'rekfy',
    blogName: 'Blog Rekfy',
    blogUrl: 'https://rekfy.satortenet.com/blog',
    articleUrlPattern: 'https://rekfy.satortenet.com/blog/{slug}',
    trailingSlash: false,
    blogLive: true,
    subjectSummary:
      'Gravação de tela online no navegador, suporte técnico assíncrono, implantação de ERP/software, privacidade com Google Drive (drive.file), áudio limpo em tutoriais, trilhas de treinamento e onboarding de clientes/equipes.',
    targetAudience:
      'Equipes de suporte técnico, implantação de ERP, sucesso do cliente, agências e pequenas empresas que gravam tutoriais e guias rápidos.',
    allowedCategories: [
      'Suporte técnico',
      'Implantação ERP',
      'Google Drive e Privacidade',
      'Tutoriais e Áudio',
      'Trilhas e Onboarding',
    ],
    defaultCategory: 'Suporte técnico',
    allowedCtas: [
      { href: '/', label: 'Conhecer o Rekfy' },
      { href: '/gravar', label: 'Gravar tela grátis agora' },
      { href: '/#simulador', label: 'Simular economia no Drive' },
      { href: '/#comparativo', label: 'Comparar Rekfy com Loom' },
    ],
    defaultCtaHref: '/gravar',
    defaultCtaLabel: 'Gravar tela grátis agora',
    minWords: 700,
    isYmyl: false,
    defaultAdPolicy: 'adsense_standard',
    editorialRules: [
      'Focar em fluxos práticos de vídeo assíncrono, economia de tempo em atendimento e boas práticas de privacidade (escopo drive.file).',
      'Explicar limitações reais de navegadores, codecs WebM e armazenamento no Google Drive sem exageros.',
      'Usar mínimo de 700 palavras, 2+ subtítulos H2, 2+ fontes confiáveis com URL e 2+ perguntas FAQ.',
    ],
    forbiddenTopics: [
      'Emagrecimento, canetas emagrecedoras, GLP-1, receitas ou treinos (assunto do blog myfitpenpal).',
      'Escalas 12x36, horas extras, CLT ou contagem de feriados (assunto do blog tic).',
    ],
    exampleTopics: [
      'Como reduzir chamados repetitivos no suporte técnico com vídeos curtos',
      'Por que o escopo drive.file do Google Drive protege melhor os arquivos da empresa',
      'Checklist de áudio limpo antes de gravar tutoriais de implantação de ERP',
    ],
  },
  festi: {
    productId: 'festi',
    blogName: 'Blog Festi',
    blogUrl: 'https://festi.satortenet.com/blog',
    articleUrlPattern: 'https://festi.satortenet.com/blog/{slug}',
    trailingSlash: false,
    blogLive: false,
    subjectSummary:
      'Blog ainda não publicado em produção. Aguarde ativação oficial do produto Festi.',
    targetAudience: 'Organizadores de eventos e celebrações (em preparação).',
    allowedCategories: ['Planejamento', 'Orçamento', 'Listas', 'Convidados'],
    defaultCategory: 'Planejamento',
    allowedCtas: [{ href: '/', label: 'Conhecer o Festi' }],
    defaultCtaHref: '/',
    defaultCtaLabel: 'Conhecer o Festi',
    minWords: 700,
    isYmyl: false,
    defaultAdPolicy: 'no_ads',
    editorialRules: ['Produto ainda não publicado em produção; rascunhos permanecem internos.'],
    forbiddenTopics: ['Assuntos exclusivos de tic, myfitpenpal ou rekfy.'],
    exampleTopics: [],
  },
  // LEGACY ONLY — superseded by 'likify'; kept solely for historical editorial record typing
  linka: {
    productId: 'linka',
    blogName: 'Blog Linka (legado)',
    blogUrl: 'https://linka.satortenet.com/blog',
    articleUrlPattern: 'https://linka.satortenet.com/blog/{slug}',
    trailingSlash: false,
    blogLive: false,
    subjectSummary: 'LEGADO OCULTO substituído por likify. Não criar novos conteúdos em linka.',
    targetAudience: 'Criadores e pequenos negócios (legado substituído por Likify).',
    allowedCategories: ['Links', 'Conversão', 'Analytics'],
    defaultCategory: 'Links',
    allowedCtas: [{ href: '/', label: 'Conhecer o Linka' }],
    defaultCtaHref: '/',
    defaultCtaLabel: 'Conhecer o Linka',
    minWords: 700,
    isYmyl: false,
    defaultAdPolicy: 'no_ads',
    editorialRules: [
      'LEGADO OCULTO substituído por likify. Não criar novos rascunhos para linka; usar likify.',
    ],
    forbiddenTopics: ['Assuntos exclusivos de tic, myfitpenpal, festi, rekfy ou likify.'],
    exampleTopics: [],
  },
  likify: {
    productId: 'likify',
    blogName: 'Blog Likify',
    blogUrl: 'https://likify.satortenet.com/blog',
    articleUrlPattern: 'https://likify.satortenet.com/blog/{slug}',
    trailingSlash: false,
    blogLive: true,
    subjectSummary:
      'Guias sobre QR Codes estáticos e dinâmicos, cartões de visita digitais, links para WhatsApp e presença digital para pequenos negócios.',
    targetAudience: 'Profissionais autônomos, empreendedores e pequenos negócios no Brasil.',
    allowedCategories: ['QR Code', 'Presença Digital', 'Marketing Local', 'WhatsApp', 'Links'],
    defaultCategory: 'QR Code',
    allowedCtas: [
      { href: '/gerador-qr-code', label: 'Gerar QR Code grátis' },
      { href: '/gerador-link-whatsapp', label: 'Gerar link para WhatsApp' },
      { href: '/cartao-de-visita-digital', label: 'Criar cartão digital' },
      { href: '/link-na-bio', label: 'Criar página de links' },
    ],
    defaultCtaHref: '/gerador-qr-code',
    defaultCtaLabel: 'Gerar QR Code grátis',
    minWords: 700,
    isYmyl: false,
    defaultAdPolicy: 'no_ads',
    editorialRules: [
      'Guias práticos e diretos voltados a pequenos negócios, profissionais autônomos e marketing local.',
      'Usar exclusivamente CTAs internos do Likify (/gerador-qr-code, /gerador-link-whatsapp, /cartao-de-visita-digital, /link-na-bio).',
    ],
    forbiddenTopics: ['Assuntos exclusivos de tic, myfitpenpal, festi ou rekfy.'],
    exampleTopics: [
      'Quando usar QR Code estático ou dinâmico em cardápios e materiais impressos',
      'Como criar um link personalizado para WhatsApp com mensagem pronta',
      'Como montar um cartão de visita digital com vCard que funciona em iOS e Android',
    ],
  },
  recipme: {
    productId: 'recipme',
    blogName: 'Blog Recipme',
    blogUrl: 'https://recipme.satortenet.com/blog',
    articleUrlPattern: 'https://recipme.satortenet.com/blog/{slug}',
    trailingSlash: false,
    blogLive: false,
    subjectSummary:
      'Blog ainda não publicado em produção. Aguarde ativação oficial do produto Recipme.',
    targetAudience: 'Pessoas que organizam receitas e planejamento de cozinha (em preparação).',
    allowedCategories: ['Receitas', 'Planejamento', 'Despensa'],
    defaultCategory: 'Receitas',
    allowedCtas: [{ href: '/', label: 'Conhecer o Recipme' }],
    defaultCtaHref: '/',
    defaultCtaLabel: 'Conhecer o Recipme',
    minWords: 700,
    isYmyl: false,
    defaultAdPolicy: 'no_ads',
    editorialRules: ['Produto ainda não publicado em produção; rascunhos permanecem internos.'],
    forbiddenTopics: ['Assuntos exclusivos de tic, myfitpenpal ou rekfy.'],
    exampleTopics: [],
  },
  comchef: {
    productId: 'comchef',
    blogName: 'Blog ComChef',
    blogUrl: 'https://comchef.satortenet.com/blog',
    articleUrlPattern: 'https://comchef.satortenet.com/blog/{slug}',
    trailingSlash: false,
    blogLive: false,
    subjectSummary:
      'Blog ainda não publicado em produção. Aguarde ativação oficial do produto ComChef.',
    targetAudience: 'Chefs pessoais e clientes de serviços gastronômicos (em preparação).',
    allowedCategories: ['Personal Chef', 'Serviços', 'Eventos'],
    defaultCategory: 'Personal Chef',
    allowedCtas: [{ href: '/', label: 'Conhecer o ComChef' }],
    defaultCtaHref: '/',
    defaultCtaLabel: 'Conhecer o ComChef',
    minWords: 700,
    isYmyl: false,
    defaultAdPolicy: 'no_ads',
    editorialRules: ['Produto ainda não publicado em produção; rascunhos permanecem internos.'],
    forbiddenTopics: ['Assuntos exclusivos de tic, myfitpenpal ou rekfy.'],
    exampleTopics: [],
  },
};

export function getBlogEditorialProfile(productId: EditorialProductId): BlogEditorialProfile {
  return BLOG_EDITORIAL_PROFILES[productId];
}

export function buildPublicArticleUrl(productId: EditorialProductId, slug: string): string {
  const profile = BLOG_EDITORIAL_PROFILES[productId];
  return profile.articleUrlPattern.replace('{slug}', encodeURIComponent(slug));
}

export function resolveCanonicalCategory(
  productId: EditorialProductId,
  rawCategory: string,
): string | null {
  const cleaned = rawCategory.trim();
  if (!cleaned) return null;
  const profile = BLOG_EDITORIAL_PROFILES[productId];
  if (!profile.blogLive) {
    return cleaned;
  }
  const target = normalizeMatchText(cleaned);
  for (const allowed of profile.allowedCategories) {
    if (normalizeMatchText(allowed) === target) {
      return allowed;
    }
  }
  return null;
}

const DOMAIN_SIGNAL_PATTERNS: Readonly<
  Record<'tic' | 'myfitpenpal' | 'rekfy' | 'likify', readonly RegExp[]>
> = {
  myfitpenpal: [
    /\bcanetas?\s+emagrecedoras?\b/i,
    /\bglp-?1\b/i,
    /\bsemaglutida\b/i,
    /\btirzepatida\b/i,
    /\bliraglutida\b/i,
    /\bozempic\b/i,
    /\bmounjaro\b/i,
    /\bwegovy\b/i,
    /\bsaxenda\b/i,
    /\bemagrecimento\s+com\s+caneta\b/i,
  ],
  tic: [
    /\bescala\s+12x36\b/i,
    /\bescala\s+6x1\b/i,
    /\bbanco\s+de\s+horas\b/i,
    /\bhoras?\s+extras?\s+clt\b/i,
    /\bfolha\s+de\s+ponto\b/i,
    /\bdias\s+uteis\s+e\s+feriados\b/i,
  ],
  rekfy: [
    /\bgravador\s+de\s+tela\b/i,
    /\bgravar\s+tela\s+online\b/i,
    /\bescopo\s+drive\.file\b/i,
    /\bimplantacao\s+de\s+erp\b/i,
    /\bwebm\s+no\s+google\s+drive\b/i,
  ],
  likify: [
    /\bqr\s*codes?\s+dinamicos?\b/i,
    /\bcartao\s+de\s+visita\s+digital\b/i,
    /\blink\s+na\s+bio\b/i,
    /\bvcard\b/i,
  ],
};

function countMatches(text: string, patterns: readonly RegExp[]): number {
  let count = 0;
  for (const pattern of patterns) {
    if (pattern.test(text)) {
      count += 1;
    }
  }
  return count;
}

const OTHER_BLOG_EXCLUSIVE_CTA_PREFIXES: Readonly<
  Record<'tic' | 'myfitpenpal' | 'rekfy' | 'likify', readonly string[]>
> = {
  tic: [
    '/calculadora-de-horas',
    '/contador-de-dias',
    '/planejador-de-prazos',
    '/calculadora-de-capacidade',
    '/planejador-de-escalas',
  ],
  myfitpenpal: ['/#demo-interativa', '/#no-pacote', '/#preco'],
  rekfy: ['/gravar', '/#simulador', '/#comparativo'],
  likify: [
    '/gerador-qr-code',
    '/gerador-link-whatsapp',
    '/cartao-de-visita-digital',
    '/link-na-bio',
  ],
};

function isSafeRelativeCta(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//') && !/[\r\n\t\\]/.test(href);
}

function normalizeTicCtaHref(href: string): string {
  if (
    href === '/' ||
    href.startsWith('/#') ||
    href.endsWith('/') ||
    href.includes('#') ||
    href.includes('?')
  ) {
    return href;
  }
  return `${href}/`;
}

/**
 * Validates category, CTA path, and cross-blog topic contamination before persisting a draft.
 */
export function validateBlogDraftRouting(input: BlogDraftRoutingInput): BlogDraftRoutingResult {
  const profile = BLOG_EDITORIAL_PROFILES[input.productId];
  const warnings: string[] = [];

  const canonicalCategory = resolveCanonicalCategory(input.productId, input.category);
  if (!canonicalCategory) {
    throw new EditorialError(
      'INVALID_CATEGORY_FOR_BLOG',
      `A categoria "${input.category}" não é válida para ${profile.blogName} (${input.productId}). Categorias permitidas: ${profile.allowedCategories.join(', ')}. Chame consultar_diretrizes_blog antes de criar rascunhos.`,
    );
  }

  // Cross-blog topic contamination guardrails
  const normTitle = normalizeMatchText(input.title);
  const normCombined = normalizeMatchText(`${input.title}\n${input.markdownBody}`);
  const liveBlogs = ['tic', 'myfitpenpal', 'rekfy', 'likify'] as const;

  if (liveBlogs.includes(input.productId as 'tic' | 'myfitpenpal' | 'rekfy' | 'likify')) {
    const targetId = input.productId as 'tic' | 'myfitpenpal' | 'rekfy' | 'likify';
    const ownMatches = countMatches(normCombined, DOMAIN_SIGNAL_PATTERNS[targetId]);

    for (const otherId of liveBlogs) {
      if (otherId === targetId) continue;
      const otherTitleMatches = countMatches(normTitle, DOMAIN_SIGNAL_PATTERNS[otherId]);
      const otherBodyMatches = countMatches(normCombined, DOMAIN_SIGNAL_PATTERNS[otherId]);

      if (otherTitleMatches >= 1 || (otherBodyMatches >= 1 && ownMatches === 0)) {
        const suggestedProfile = BLOG_EDITORIAL_PROFILES[otherId];
        throw new EditorialError(
          'WRONG_BLOG_TOPIC',
          `Este conteúdo parece pertencer ao blog "${otherId}" (${suggestedProfile.blogUrl}), não ao blog "${targetId}" (${profile.blogUrl}). Consulte consultar_diretrizes_blog e envie para o productId correto.`,
        );
      }
    }
  }

  // CTA validation and normalization
  let ctaHref = (input.ctaHref ?? '').trim();
  let ctaLabel = (input.ctaLabel ?? '').trim();

  if (!ctaHref || !isSafeRelativeCta(ctaHref)) {
    if (ctaHref) {
      warnings.push(
        `CTA "${ctaHref}" inválido ou externo; aplicado padrão do blog (${profile.defaultCtaHref}).`,
      );
    }
    ctaHref = profile.defaultCtaHref;
    if (!ctaLabel) ctaLabel = profile.defaultCtaLabel;
  } else {
    if (profile.trailingSlash) {
      ctaHref = normalizeTicCtaHref(ctaHref);
    }

    // Check if CTA obviously belongs to another blog
    const belongsToOtherBlog = liveBlogs.some((otherId) => {
      if (otherId === input.productId) return false;
      return OTHER_BLOG_EXCLUSIVE_CTA_PREFIXES[otherId].some((prefix) =>
        ctaHref.startsWith(prefix),
      );
    });

    if (belongsToOtherBlog) {
      warnings.push(
        `CTA "${ctaHref}" pertence a outro blog da Satortenet; substituído pelo padrão ${profile.defaultCtaHref}.`,
      );
      ctaHref = profile.defaultCtaHref;
      ctaLabel = profile.defaultCtaLabel;
    } else if (profile.blogLive) {
      const matchedCta = profile.allowedCtas.find((opt) => opt.href === ctaHref);
      if (matchedCta) {
        if (!ctaLabel) ctaLabel = matchedCta.label;
      } else {
        warnings.push(
          `CTA "${ctaHref}" não está na lista recomendada de ${profile.blogName} (${profile.allowedCtas.map((c) => c.href).join(', ')}).`,
        );
      }
    }
  }

  if (!ctaLabel) {
    ctaLabel = profile.defaultCtaLabel;
  }

  return {
    category: canonicalCategory,
    ctaHref,
    ctaLabel,
    warnings,
  };
}
