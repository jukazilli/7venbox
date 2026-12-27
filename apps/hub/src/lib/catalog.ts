import { HUB_VISIBLE_PRODUCTS, type ProductIconKey } from '@7venbox/auth-core';

export interface HubProduct {
  readonly id: string;
  readonly nome: string;
  readonly chamada: string;
  readonly texto: string;
  readonly cor: string;
  readonly icon: ProductIconKey;
  readonly accessModel: 'free' | 'paid_license';
  readonly destaque: boolean;
  readonly embreve: boolean;
  readonly busca: string;
  readonly url: string | null;
}

export interface HubProductUrls {
  readonly ticUrl: string;
  readonly myfitpenpalUrl?: string;
}

export function getHubProducts(urls: string | HubProductUrls): readonly HubProduct[] {
  const ticUrl = typeof urls === 'string' ? urls : urls.ticUrl;
  const myfitpenpalUrl =
    typeof urls === 'string'
      ? 'https://sellmyfitpenpal.satortenet.com'
      : (urls.myfitpenpalUrl ?? 'https://sellmyfitpenpal.satortenet.com');

  return HUB_VISIBLE_PRODUCTS.map((item) => {
    let resolvedUrl: string | null = item.defaultUrl;
    if (item.id === 'tic') resolvedUrl = ticUrl;
    if (item.id === 'myfitpenpal') resolvedUrl = myfitpenpalUrl;

    return {
      id: item.id,
      nome: item.name,
      chamada: item.tagline,
      texto: item.description,
      cor: item.accentColor,
      icon: item.icon,
      accessModel: item.accessModel,
      destaque: true,
      embreve: item.status === 'coming_soon',
      busca: item.searchKeywords,
      url: item.status === 'active' ? resolvedUrl : null,
    };
  });
}

export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
