import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const siteUrl = import.meta.env.PUBLIC_SITE_URL ?? 'https://satortenet.com';
  const robotsPolicy = import.meta.env.PUBLIC_ROBOTS_POLICY ?? 'index,follow';
  const body = robotsPolicy.includes('noindex')
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
