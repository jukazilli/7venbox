import type { APIRoute } from 'astro';
import { ARTICLES, SITE_URL } from '../content/articles.ts';

export const GET: APIRoute = () => {
  const staticPages = [
    { path: '/', lastmod: '2026-12-28' },
    { path: '/calculadora-de-horas/', lastmod: '2026-12-28' },
    { path: '/contador-de-dias/', lastmod: '2026-12-28' },
    { path: '/planejador-de-prazos/', lastmod: '2026-12-28' },
    { path: '/calculadora-de-capacidade/', lastmod: '2026-12-28' },
    { path: '/planejador-de-escalas/', lastmod: '2026-12-28' },
    { path: '/blog/', lastmod: '2026-12-28' },
    { path: '/privacidade/', lastmod: '2026-12-28' },
    { path: '/termos/', lastmod: '2026-12-28' },
  ];

  const articlePages = ARTICLES.map((article) => ({
    path: `/blog/${article.slug}/`,
    lastmod: article.updatedAtIso,
  }));

  const urls = [...staticPages, ...articlePages]
    .map(
      (page) =>
        `  <url>\n    <loc>${SITE_URL}${page.path}</loc>\n    <lastmod>${page.lastmod}</lastmod>\n  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
