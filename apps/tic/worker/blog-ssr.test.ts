import { describe, expect, it } from 'vitest';
import {
  isRichDynamicTicArticle,
  mergeSitemapXml,
  renderTicDynamicArticleHtml,
  renderTicMergedBlogIndexHtml,
} from './blog-ssr.ts';

describe('tic blog SSR helpers', () => {
  it('filters out stub articles with empty seoDescription or short body', () => {
    expect(
      isRichDynamicTicArticle({
        slug: 'como-calcular-horas-trabalhadas',
        title: 'Como calcular horas trabalhadas',
        seoDescription: '',
        markdownBody: '',
      }),
    ).toBe(false);

    expect(
      isRichDynamicTicArticle({
        slug: 'escala-5x2-guia-pratico',
        title: 'Escala 5x2: guia prático para equipes',
        seoDescription: 'Aprenda a organizar turnos na escala 5x2 com folgas claras e equilíbrio.',
        markdownBody: '## Planejamento semanal\n\n'.repeat(20),
      }),
    ).toBe(true);
  });

  it('merges new dynamic slugs into sitemap.xml with trailing slash and no duplicates', () => {
    const baseXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://tic.satortenet.com/blog/existente/</loc>
    <lastmod>2026-12-24</lastmod>
  </url>
</urlset>`;

    const merged = mergeSitemapXml(baseXml, [
      {
        slug: 'existente',
        title: 'Artigo existente',
        seoDescription: 'Descrição suficientemente longa para entrar no sitemap.',
        excerpt: 'Resumo suficientemente longo para entrar no sitemap.',
        publishedAt: '2026-12-28T12:00:00.000Z',
      },
      {
        slug: 'novo-artigo-escala',
        title: 'Novo artigo sobre escala 12x36',
        seoDescription: 'Descrição suficientemente longa para entrar no sitemap.',
        excerpt: 'Resumo suficientemente longo para entrar no sitemap.',
        publishedAt: '2026-12-28T12:00:00.000Z',
      },
    ]);

    expect(merged.match(/\/blog\/existente\//g)).toHaveLength(1);
    expect(merged).toContain('<loc>https://tic.satortenet.com/blog/novo-artigo-escala/</loc>');
  });

  it('injects new dynamic articles above Destaques editoriais without breaking static HTML', () => {
    const staticHtml = '<main><section aria-label="Destaques editoriais"></section></main>';
    expect(renderTicMergedBlogIndexHtml(staticHtml, [])).toBe(staticHtml);

    const merged = renderTicMergedBlogIndexHtml(staticHtml, [
      {
        slug: 'guia-escala-6x1',
        title: 'Guia completo de escala 6x1',
        category: 'Escalas',
        seoDescription: 'Descrição suficientemente longa para aparecer no índice do blog.',
        excerpt: 'Resumo suficientemente longa para aparecer no índice do blog.',
        publishedAt: '2026-12-28T12:00:00.000Z',
      },
    ]);
    expect(merged).toContain('Publicados recentemente');
    expect(merged).toContain('/blog/guia-escala-6x1/');
    expect(merged.indexOf('Publicados recentemente')).toBeLessThan(
      merged.indexOf('Destaques editoriais'),
    );
  });

  it('renders canonical trailing slash, JSON-LD schemas, and respects AdSense policy', () => {
    const htmlWithAds = renderTicDynamicArticleHtml(
      {
        slug: 'escala-12x36-guia',
        title: 'Escala 12x36: guia completo',
        category: 'Escalas',
        seoDescription: 'Como calcular turnos e folgas na escala 12x36 com exemplos práticos.',
        markdownBody: '## Como funciona\n\nTexto explicativo detalhado.\n\n## Exemplos\n\nMais detalhes.',
        adPolicy: 'adsense_standard',
        faqItems: [
          { question: 'Como funciona a folga?', answer: 'Após 12 horas de trabalho seguem 36 horas de descanso.' },
        ],
        sources: [{ label: 'Gov.br', url: 'https://www.gov.br', checkedAt: '2026-12-28' }],
      },
      [],
      { adsenseClientId: 'ca-pub-9055537618348419' },
    );

    expect(htmlWithAds).toContain(
      '<link rel="canonical" href="https://tic.satortenet.com/blog/escala-12x36-guia/" />',
    );
    expect(htmlWithAds).toContain('ca-pub-9055537618348419');
    expect(htmlWithAds).toContain('"@type":"Article"');
    expect(htmlWithAds).toContain('"@type":"FAQPage"');
    expect(htmlWithAds).toContain('"@type":"BreadcrumbList"');

    const htmlNoAds = renderTicDynamicArticleHtml(
      {
        slug: 'escala-no-ads',
        title: 'Guia sem anúncios',
        seoDescription: 'Descrição suficientemente longa para renderizar corretamente.',
        markdownBody: '## Seção\n\nConteúdo.',
        adPolicy: 'no_ads',
      },
      [],
      { adsenseClientId: 'ca-pub-9055537618348419' },
    );
    expect(htmlNoAds).not.toContain('adsbygoogle.js');
  });
});
