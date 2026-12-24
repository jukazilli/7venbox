import type { APIRoute } from 'astro';
import { SITE_URL } from '../content/articles.ts';

export const GET: APIRoute = () => {
  const body = `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
