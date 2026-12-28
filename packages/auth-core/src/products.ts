export type RegisteredProductId =
  'tic' | 'myfitpenpal' | 'festi' | 'linka' | 'likify' | 'recipme' | 'comchef' | 'rekfy';

export type ProductAccessModel = 'free' | 'paid_license';

export type ProductStatus = 'active' | 'coming_soon';

export type ProductIconKey = 'clock' | 'dumbbell' | 'link' | 'flag' | 'utensils' | 'chef' | 'video';

export interface ProductDefinition {
  readonly id: RegisteredProductId;
  readonly name: string;
  readonly tagline: string;
  readonly description: string;
  readonly accentColor: string;
  readonly icon: ProductIconKey;
  readonly status: ProductStatus;
  readonly accessModel: ProductAccessModel;
  readonly defaultUrl: string | null;
  readonly showInHub: boolean;
  readonly showInAccount: boolean;
  readonly showInPanel: boolean;
  readonly supportsEditorial: boolean;
  readonly supportsMcp: boolean;
  readonly supportsEntitlement: boolean;
  readonly searchKeywords: string;
  readonly defaultLicenseDays: number | null;
}

/**
 * Single source of truth for all Satortenet ecosystem products.
 * Hub catalog, Account cards, Painel selectors, MCP enums and backend allowlists
 * derive from this registry to guarantee automatic propagation.
 */
export const PRODUCT_REGISTRY: readonly ProductDefinition[] = [
  {
    id: 'tic',
    name: 'Tic',
    tagline: 'Gerencie equipes e tempo',
    description: 'Horas trabalhadas, dias úteis, prazos, capacidade e escala da equipe.',
    accentColor: '#2F5BEA',
    icon: 'clock',
    status: 'active',
    accessModel: 'free',
    defaultUrl: 'https://tic.satortenet.com',
    showInHub: true,
    showInAccount: true,
    showInPanel: true,
    supportsEditorial: true,
    supportsMcp: true,
    supportsEntitlement: false,
    searchKeywords: 'horas dias uteis prazo capacidade escala equipe calendario relogio tic',
    defaultLicenseDays: null,
  },
  {
    id: 'myfitpenpal',
    name: 'MyFitPenPal',
    tagline: 'Acompanhe sua rotina de saúde',
    description: 'Aplicações, alimentação TACO, medidas, treinos e diário privado sem anúncios.',
    accentColor: '#2859D6',
    icon: 'dumbbell',
    status: 'active',
    accessModel: 'paid_license',
    defaultUrl: 'https://myfitpenpal.satortenet.com',
    showInHub: true,
    showInAccount: true,
    showInPanel: true,
    supportsEditorial: true,
    supportsMcp: true,
    supportsEntitlement: true,
    searchKeywords:
      'saude rotina dieta alimentacao treino receitas caneta peso medidas myfitpenpal',
    defaultLicenseDays: 365,
  },
  // LEGACY ONLY — superseded by 'likify'; kept hidden for historical SQL compatibility
  {
    id: 'linka',
    name: 'Linka',
    tagline: 'Links e QR Code em um só lugar',
    description: 'Reúna seus links, gere QR Codes e compartilhe com facilidade.',
    accentColor: '#12805C',
    icon: 'link',
    status: 'coming_soon',
    accessModel: 'free',
    defaultUrl: null,
    showInHub: false,
    showInAccount: false,
    showInPanel: false,
    supportsEditorial: false,
    supportsMcp: false,
    supportsEntitlement: false,
    searchKeywords: 'link qr code compartilhar linka',
    defaultLicenseDays: null,
  },
  {
    id: 'likify',
    name: 'Likify',
    tagline: 'QR Codes, cartões digitais e links',
    description:
      'Gere QR Codes estáticos e dinâmicos, cartões de visita digitais e páginas de links em um só lugar.',
    accentColor: '#4F46E5',
    icon: 'link',
    status: 'coming_soon',
    accessModel: 'free',
    defaultUrl: 'https://likify.satortenet.com',
    showInHub: false,
    showInAccount: false,
    showInPanel: true,
    supportsEditorial: true,
    supportsMcp: true,
    supportsEntitlement: false,
    searchKeywords: 'qr code dinamico estatico cartao visita digital link bio whatsapp likify',
    defaultLicenseDays: null,
  },
  {
    id: 'festi',
    name: 'Festi',
    tagline: 'Organize seus eventos',
    description: 'Planeje do convite ao grande dia, sem perder nada pelo caminho.',
    accentColor: '#7446D6',
    icon: 'flag',
    status: 'active',
    accessModel: 'free',
    defaultUrl: 'https://festi.satortenet.com',
    showInHub: true,
    showInAccount: true,
    showInPanel: true,
    supportsEditorial: true,
    supportsMcp: true,
    supportsEntitlement: false,
    searchKeywords: 'evento festa convite convidados calculadora lista compras orcamento festi',
    defaultLicenseDays: null,
  },
  {
    id: 'recipme',
    name: 'RecipMe',
    tagline: 'Receitas e ingredientes organizados',
    description: 'Organize receitas, porções e listas de ingredientes em um só lugar.',
    accentColor: '#D97706',
    icon: 'utensils',
    status: 'coming_soon',
    accessModel: 'free',
    defaultUrl: null,
    showInHub: false,
    showInAccount: false,
    showInPanel: false,
    supportsEditorial: true,
    supportsMcp: true,
    supportsEntitlement: false,
    searchKeywords: 'receita ingredientes culinaria comida recipme',
    defaultLicenseDays: null,
  },
  {
    id: 'comchef',
    name: 'ComChef',
    tagline: 'Serviços de personal chef',
    description: 'Encontre e divulgue serviços culinários sob medida.',
    accentColor: '#0F766E',
    icon: 'chef',
    status: 'coming_soon',
    accessModel: 'free',
    defaultUrl: null,
    showInHub: false,
    showInAccount: false,
    showInPanel: false,
    supportsEditorial: true,
    supportsMcp: true,
    supportsEntitlement: false,
    searchKeywords: 'chef personal cozinha marmita servico comchef',
    defaultLicenseDays: null,
  },
  {
    id: 'rekfy',
    name: 'Rekfy',
    tagline: 'Grave e compartilhe sua tela',
    description:
      'Gravador de tela online com trilhas no Google Drive para suporte técnico e treinamentos.',
    accentColor: '#C93832',
    icon: 'video',
    status: 'active',
    accessModel: 'free',
    defaultUrl: 'https://rekfy.satortenet.com',
    showInHub: true,
    showInAccount: true,
    showInPanel: true,
    supportsEditorial: true,
    supportsMcp: true,
    supportsEntitlement: false,
    searchKeywords: 'gravador tela video treinamento suporte drive rekfy',
    defaultLicenseDays: null,
  },
] as const;

export const EDITORIAL_PRODUCT_IDS: readonly RegisteredProductId[] = PRODUCT_REGISTRY.filter(
  (item) => item.supportsEditorial,
).map((item) => item.id);

export const PANEL_VISIBLE_PRODUCTS: readonly ProductDefinition[] = PRODUCT_REGISTRY.filter(
  (item) => item.showInPanel,
);

export const HUB_VISIBLE_PRODUCTS: readonly ProductDefinition[] = PRODUCT_REGISTRY.filter(
  (item) => item.showInHub,
);

export const ENTITLEMENT_PRODUCT_IDS: readonly RegisteredProductId[] = PRODUCT_REGISTRY.map(
  (item) => item.id,
);

export const PAID_LICENSE_PRODUCTS: readonly ProductDefinition[] = PRODUCT_REGISTRY.filter(
  (item) => item.supportsEntitlement,
);

export const PRODUCT_NAMES: Readonly<Record<string, string>> = Object.fromEntries(
  PRODUCT_REGISTRY.map((item) => [item.id, item.name]),
);

export function getProductById(id: string): ProductDefinition | undefined {
  return PRODUCT_REGISTRY.find((item) => item.id === id);
}
