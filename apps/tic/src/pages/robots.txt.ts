import type { APIRoute } from 'astro';
import { SITE_URL } from '../content/articles.ts';

export const GET: APIRoute = () => {
  const robotsPolicy =
    import.meta.env.PUBLIC_ROBOTS_POLICY ?? 'index,follow,max-image-preview:large';
  const body = robotsPolicy.includes('noindex')
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
