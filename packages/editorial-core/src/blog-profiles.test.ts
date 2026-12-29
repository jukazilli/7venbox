import { describe, expect, it } from 'vitest';
import {
  BLOG_EDITORIAL_PROFILES,
  EditorialError,
  buildPublicArticleUrl,
  evaluateArticleSeo,
  validateBlogDraftRouting,
} from './index.ts';

describe('blog-profiles editorial routing & guardrails', () => {
  it('defines canonical live profiles for tic, myfitpenpal, and rekfy', () => {
    expect(BLOG_EDITORIAL_PROFILES.tic.blogLive).toBe(true);
    expect(BLOG_EDITORIAL_PROFILES.tic.trailingSlash).toBe(true);
    expect(buildPublicArticleUrl('tic', 'escala-12x36')).toBe(
      'https://tic.satortenet.com/blog/escala-12x36/',
    );

    expect(BLOG_EDITORIAL_PROFILES.myfitpenpal.blogLive).toBe(true);
    expect(BLOG_EDITORIAL_PROFILES.myfitpenpal.isYmyl).toBe(true);
    expect(BLOG_EDITORIAL_PROFILES.myfitpenpal.trailingSlash).toBe(false);
    expect(buildPublicArticleUrl('myfitpenpal', 'rotina-proteina')).toBe(
      'https://sellmyfitpenpal.satortenet.com/blog/rotina-proteina',
    );

    expect(BLOG_EDITORIAL_PROFILES.rekfy.blogLive).toBe(true);
    expect(BLOG_EDITORIAL_PROFILES.rekfy.trailingSlash).toBe(false);
    expect(buildPublicArticleUrl('rekfy', 'gravar-tela')).toBe(
      'https://rekfy.satortenet.com/blog/gravar-tela',
    );

    expect(BLOG_EDITORIAL_PROFILES.likify.blogLive).toBe(true);
    expect(BLOG_EDITORIAL_PROFILES.likify.trailingSlash).toBe(false);
    expect(buildPublicArticleUrl('likify', 'cardapio')).toBe(
      'https://likify.satortenet.com/blog/cardapio',
    );

    expect(BLOG_EDITORIAL_PROFILES.festi.blogLive).toBe(false);
  });

  it('canonicalizes valid categories ignoring accents and case', () => {
    const res = validateBlogDraftRouting({
      productId: 'myfitpenpal',
      category: 'alimentacao e proteina',
      title: 'Como bater proteína na rotina alimentar',
      markdownBody: 'Organize refeições leves com proteínas distribuídas ao longo do dia.',
    });
    expect(res.category).toBe('Alimentação e Proteína');
    expect(res.ctaHref).toBe('/');
  });

  it('normalizes Tic CTA trailing slash and replaces cross-blog CTAs', () => {
    const ticOk = validateBlogDraftRouting({
      productId: 'tic',
      category: 'Escalas',
      ctaHref: '/planejador-de-escalas',
      title: 'Como organizar escalas de trabalho',
      markdownBody: 'Guia prático sobre turnos e descansos.',
    });
    expect(ticOk.ctaHref).toBe('/planejador-de-escalas/');

    const crossCta = validateBlogDraftRouting({
      productId: 'tic',
      category: 'Horas',
      ctaHref: '/gravar',
      title: 'Como calcular horas trabalhadas no mês',
      markdownBody: 'Entenda como somar entradas, saídas e intervalos.',
    });
    expect(crossCta.ctaHref).toBe('/planejador-de-escalas/');
    expect(crossCta.warnings.length).toBeGreaterThan(0);
  });

  it('rejects invalid category for the target blog', () => {
    expect(() =>
      validateBlogDraftRouting({
        productId: 'tic',
        category: 'Emagrecimento',
        title: 'Como somar horas extras',
        markdownBody: 'Conteúdo sobre jornada de trabalho.',
      }),
    ).toThrowError(EditorialError);

    try {
      validateBlogDraftRouting({
        productId: 'rekfy',
        category: 'Escalas',
        title: 'Como gravar tutoriais claros',
        markdownBody: 'Guia sobre áudio e tela.',
      });
    } catch (err) {
      expect(err).toBeInstanceOf(EditorialError);
      expect((err as EditorialError).code).toBe('INVALID_CATEGORY_FOR_BLOG');
    }
  });

  it('blocks cross-blog topic contamination in all directions', () => {
    // GLP-1 article sent to Tic
    try {
      validateBlogDraftRouting({
        productId: 'tic',
        category: 'Escalas',
        title: 'Rotina com canetas emagrecedoras e alimentação',
        markdownBody: 'Como organizar refeições durante o uso de GLP-1.',
      });
      expect.unreachable('should have thrown WRONG_BLOG_TOPIC');
    } catch (err) {
      expect((err as EditorialError).code).toBe('WRONG_BLOG_TOPIC');
    }

    // Schedule 12x36 article sent to MyFitPenPal
    try {
      validateBlogDraftRouting({
        productId: 'myfitpenpal',
        category: 'Canetas e Rotina',
        title: 'Como montar escala 12x36 sem lacunas',
        markdownBody: 'Guia completo de banco de horas e folha de ponto.',
      });
      expect.unreachable('should have thrown WRONG_BLOG_TOPIC');
    } catch (err) {
      expect((err as EditorialError).code).toBe('WRONG_BLOG_TOPIC');
    }

    // Screen recorder / drive.file sent to Rekfy passes, sent to Tic throws
    const rekfyPass = validateBlogDraftRouting({
      productId: 'rekfy',
      category: 'Google Drive e Privacidade',
      title: 'Como o escopo drive.file protege seu gravador de tela',
      markdownBody: 'Explicamos como o armazenamento WebM no Google Drive funciona.',
    });
    expect(rekfyPass.category).toBe('Google Drive e Privacidade');

    try {
      validateBlogDraftRouting({
        productId: 'tic',
        category: 'Prazos',
        title: 'Como escolher um gravador de tela online',
        markdownBody: 'Dicas para suporte técnico com escopo drive.file.',
      });
      expect.unreachable('should have thrown WRONG_BLOG_TOPIC');
    } catch (err) {
      expect((err as EditorialError).code).toBe('WRONG_BLOG_TOPIC');
    }

    // Likify QR dinâmico / vCard passes on likify and blocks on tic
    const likifyPass = validateBlogDraftRouting({
      productId: 'likify',
      category: 'QR Code',
      ctaHref: '/gerador-qr-code',
      title: 'Quando usar QR Code dinâmico no seu cardápio',
      markdownBody: 'Você também pode gerar um cartão de visita digital com vCard.',
    });
    expect(likifyPass.category).toBe('QR Code');

    try {
      validateBlogDraftRouting({
        productId: 'tic',
        category: 'Horas',
        title: 'Como criar um cartão de visita digital com vCard',
        markdownBody: 'Use um QR Code dinâmico no seu link na bio.',
      });
      expect.unreachable('should have thrown WRONG_BLOG_TOPIC');
    } catch (err) {
      expect((err as EditorialError).code).toBe('WRONG_BLOG_TOPIC');
    }
  });

  it('flags commercial drug brands inside YMYL SEO diagnostics', () => {
    const diag = evaluateArticleSeo({
      productId: 'myfitpenpal',
      title: 'Rotina alimentar com Ozempic e treino de força',
      slug: 'rotina-alimentar-treino-forca',
      seoDescription:
        'Guia educativo para organizar refeições com proteína e treinos de força sob acompanhamento médico durante o emagrecimento.',
      focusKeyword: 'rotina alimentar',
      markdownBody:
        '## Organização diária\n\nTexto educativo mencionando Mounjaro e hábitos saudáveis.',
      sources: [
        { label: 'Ministério da Saúde', url: 'https://www.gov.br/saude', checkedAt: '2026-12-28' },
        { label: 'ABESO', url: 'https://abeso.org.br', checkedAt: '2026-12-28' },
      ],
      coverAlt: 'Pessoa organizando refeições equilibradas com proteína',
    });
    expect(diag.warnings.some((w) => w.includes('marca comercial de medicamento'))).toBe(true);
  });
});
