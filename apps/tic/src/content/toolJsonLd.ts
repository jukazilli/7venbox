import { SITE_URL } from './articles.ts';

export interface ToolJsonLdInput {
  readonly name: string;
  readonly description: string;
  readonly path: string;
  readonly breadcrumbName: string;
}

/**
 * Generates schema.org WebApplication + BreadcrumbList JSON-LD for Tic tools.
 * Intentionally omits AggregateRating until verified public threshold is met.
 */
export function buildToolJsonLd(input: ToolJsonLdInput): Record<string, unknown>[] {
  const url = `${SITE_URL}${input.path}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: input.name,
      description: input.description,
      url,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'BRL',
      },
      publisher: {
        '@type': 'Organization',
        name: 'satortenet',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: input.breadcrumbName, item: url },
      ],
    },
  ];
}
