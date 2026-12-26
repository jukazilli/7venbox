import { describe, expect, it } from 'vitest';
import {
  countMarkdownWords,
  estimateReadingTimeMinutes,
  evaluateArticleSeo,
  sanitizeAdPolicy,
  sanitizeFaqItems,
  sanitizeKeywords,
} from '../seo.ts';

describe('@7venbox/editorial-core seo helpers', () => {
  it('counts words and estimates reading time cleanly', () => {
    const md = `# Título\n\n${'alimentação saudável rotina diária '.repeat(120)}`;
    expect(countMarkdownWords(md)).toBeGreaterThan(450);
    expect(estimateReadingTimeMinutes(md)).toBeGreaterThanOrEqual(2);
    expect(estimateReadingTimeMinutes('')).toBe(1);
  });

  it('scores strong YMYL article at 100 and flags prohibited health claims', () => {
    const body = `## Introdução\nA alimentação no emagrecimento exige planejamento realista. ${'Planejar refeições com equilíbrio e proteína ao longo da rotina ajuda a manter constância no acompanhamento profissional. '.repeat(40)}\n\n## Como organizar\n${'Use porções menores, horários flexíveis e diário simples para conversar com seu nutricionista ou médico. '.repeat(40)}`;
    const strong = evaluateArticleSeo({
      productId: 'myfitpenpal',
      title: 'Como organizar a alimentação no emagrecimento com rotina leve',
      slug: 'como-organizar-alimentacao-no-emagrecimento-rotina-leve',
      seoDescription:
        'Guia prático e seguro para organizar sua alimentação no emagrecimento com refeições simples, proteína e acompanhamento profissional no dia a dia.',
      focusKeyword: 'alimentação no emagrecimento',
      markdownBody: body,
      sources: [
        { label: 'SBD', url: 'https://diabetes.org.br/', checkedAt: '2026-12-26' },
        { label: 'MS Guia', url: 'https://www.gov.br/saude/', checkedAt: '2026-12-26' },
      ],
      faqItems: [
        {
          question: 'Preciso contar calorias?',
          answer: 'Não necessariamente; o acompanhamento individual orienta.',
        },
        { question: 'Substitui nutricionista?', answer: 'Não, o conteúdo é apenas informativo.' },
      ],
      coverAlt: 'Prato equilibrado de café da manhã brasileiro em mesa de madeira clara',
      adPolicy: 'adsense_standard',
    });
    expect(strong.score).toBe(100);
    expect(strong.warnings).toHaveLength(0);

    const risky = evaluateArticleSeo({
      productId: 'myfitpenpal',
      title: 'Curto',
      slug: 'curto',
      seoDescription: 'Esse método garante emagrecimento rápido.',
      markdownBody: 'Dose recomendada sem nenhum risco.',
      sources: [],
      adPolicy: 'adsense_standard',
    });
    expect(risky.score).toBeLessThan(30);
    expect(risky.warnings.length).toBeGreaterThanOrEqual(3);
  });

  it('sanitizes adPolicy, FAQ items and keywords safely', () => {
    expect(sanitizeAdPolicy('no_ads')).toBe('no_ads');
    expect(sanitizeAdPolicy('invalid')).toBe('adsense_standard');
    expect(
      sanitizeFaqItems([
        { question: 'Pergunta válida aqui?', answer: 'Resposta detalhada e válida.' },
        { question: 'Cur', answer: 'Nao' },
      ]),
    ).toHaveLength(1);
    expect(sanitizeKeywords(['Emagrecimento', 'emagrecimento', 'Treino', ''])).toEqual([
      'Emagrecimento',
      'Treino',
    ]);
  });
});
