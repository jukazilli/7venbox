import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const siteUrl = import.meta.env.PUBLIC_SITE_URL ?? 'https://satortenet.com';
  const pages = ['/', '/sobre/', '/privacidade/', '/termos/', '/contato/'];
  const urls = pages
    .map(
      (p) => `  <url>\n    <loc>${siteUrl}${p}</loc>\n    <lastmod>2026-12-27</lastmod>\n  </url>`,
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
