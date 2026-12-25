import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EDITORIAL_TIMEZONE,
  EditorialError,
  assertCanScheduleRevision,
  assertMcpAuthorized,
  canTransitionArticleStatus,
  canTransitionRevisionStatus,
  computeContentSha256,
  computeLineDiff,
  formatUtcInTimezonePtBr,
  isHumanOnlyAction,
  localDateTimeToUtcIso,
  normalizeSlug,
  parseMarkdownWithFrontmatter,
  renderSafeMarkdownToHtml,
  validateReviewChecklist,
} from '../index.ts';

describe('@7venbox/editorial-core', () => {
  it('enforces article and revision state machines', () => {
    expect(canTransitionArticleStatus('draft', 'review')).toBe(true);
    expect(canTransitionArticleStatus('draft', 'published')).toBe(false);
    expect(canTransitionArticleStatus('review', 'approved')).toBe(true);
    expect(canTransitionArticleStatus('approved', 'scheduled')).toBe(true);

    expect(canTransitionRevisionStatus('draft', 'review')).toBe(true);
    expect(canTransitionRevisionStatus('draft', 'approved')).toBe(false);
    expect(canTransitionRevisionStatus('review', 'approved')).toBe(true);
    expect(canTransitionRevisionStatus('approved', 'draft')).toBe(false);
    expect(canTransitionRevisionStatus('approved', 'superseded')).toBe(true);
    expect(canTransitionRevisionStatus('superseded', 'draft')).toBe(false);
  });

  it('validates editorial review checklist strictly', () => {
    const valid = validateReviewChecklist({
      title: 'Como calcular horas extras sem erros',
      seoDescription:
        'Guia prático e direto com exemplos verificáveis para somar horas, descontar pausas e evitar erros comuns.',
      markdownBody: 'Conteúdo original de exemplo. '.repeat(10),
      sources: [
        {
          label: 'Guia oficial MTE',
          url: 'https://www.gov.br/trabalho-e-emprego/pt-br',
          checkedAt: '2026-12-25',
        },
      ],
      coverAlt: 'Ilustração editorial sobre controle de horas e pausas.',
      ctaHref: '/calculadora-de-horas',
      checklist: {
        sourcesVerified: true,
        coverAltVerified: true,
        toolCtaVerified: true,
        seoMetadataVerified: true,
        humanClaimsVerified: true,
      },
    });
    expect(valid.ok).toBe(true);

    const invalid = validateReviewChecklist({
      title: 'Curto',
      seoDescription: 'Curta demais',
      markdownBody: 'Pequeno',
      sources: [{ label: 'Insegura', url: 'http://exemplo.com', checkedAt: '' }],
      coverAlt: 'ok',
      ctaHref: 'javascript:alert(1)',
      checklist: {
        sourcesVerified: false,
        coverAltVerified: false,
        toolCtaVerified: false,
        seoMetadataVerified: false,
        humanClaimsVerified: false,
      },
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.issues.length).toBeGreaterThanOrEqual(6);
    }
  });

  it('blocks scheduling unapproved revisions or past dates', () => {
    expect(() =>
      assertCanScheduleRevision('draft', '2027-01-10T12:00:00.000Z', '2026-12-25T12:00:00.000Z'),
    ).toThrow(EditorialError);

    expect(() =>
      assertCanScheduleRevision('approved', '2026-12-01T12:00:00.000Z', '2026-12-25T12:00:00.000Z'),
    ).toThrow(EditorialError);

    expect(() =>
      assertCanScheduleRevision('approved', '2027-01-10T12:00:00.000Z', '2026-12-25T12:00:00.000Z'),
    ).not.toThrow();
  });

  it('computes deterministic SHA-256 hex content digest', async () => {
    const a = await computeContentSha256('conteudo editorial v1');
    const b = await computeContentSha256('conteudo editorial v1');
    const c = await computeContentSha256('conteudo editorial v2');
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it('parses manual Markdown + frontmatter import fallback and normalizes slugs', () => {
    expect(normalizeSlug('Diferença entre dias úteis e corridos!')).toBe(
      'diferenca-entre-dias-uteis-e-corridos',
    );

    const parsed = parseMarkdownWithFrontmatter(`---
title: "Como organizar turnos sem lacunas"
category: "Escalas"
description: "Passo a passo prático para evitar horários sem cobertura usando disponibilidade real e pausas."
cta_href: "/planejador-de-escalas"
cta_label: "Abrir planejador"
author: "Redação Tic"
cover_alt: "Ilustração de turnos em 24 horas."
ai_assisted: true
sources:
  - label: "Planalto"
    url: "https://www.planalto.gov.br/"
    checked_at: "2026-12-25"
---
## Primeiro passo

Conteúdo do artigo com **negrito** e link [ferramenta](/planejador-de-escalas).`);

    expect(parsed.slug).toBe('como-organizar-turnos-sem-lacunas');
    expect(parsed.aiAssisted).toBe(true);
    expect(parsed.sources).toHaveLength(1);
    expect(parsed.sources[0]?.url).toBe('https://www.planalto.gov.br/');
    expect(parsed.markdownBody).toContain('## Primeiro passo');
  });

  it('blocks XSS vectors in renderSafeMarkdownToHtml', () => {
    const hostile = [
      '## Título seguro',
      'Texto <script>alert("xss")</script> e <img src=x onerror=alert(1)>.',
      '[clique](javascript:alert(1)) e [dados](data:text/html,<script>x</script>).',
      '[link válido](https://satortenet.com/sobre) e [interno](/calculadora-de-horas).',
      '',
      '- item um',
      '- item dois',
      '',
      '| Col A | Col B |',
      '| --- | --- |',
      '| 1 | 2 |',
    ].join('\n');

    const html = renderSafeMarkdownToHtml(hostile);
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data:text/html');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('<a href="https://satortenet.com/sobre" rel="noopener noreferrer">');
    expect(html).toContain('<a href="/calculadora-de-horas">');
    expect(html).toContain('<ul><li>item um</li><li>item dois</li></ul>');
    expect(html).toContain('<table class="tic-table">');
  });

  it('computes line diffs between revisions', () => {
    const diff = computeLineDiff('linha 1\nlinha 2\nlinha 3', 'linha 1\nlinha 2 editada\nlinha 3');
    expect(diff).toEqual([
      { type: 'same', text: 'linha 1' },
      { type: 'removed', text: 'linha 2' },
      { type: 'added', text: 'linha 2 editada' },
      { type: 'same', text: 'linha 3' },
    ]);
  });

  it('converts America/Sao_Paulo local datetime to UTC ISO and formats back', () => {
    expect(DEFAULT_EDITORIAL_TIMEZONE).toBe('America/Sao_Paulo');
    const utc = localDateTimeToUtcIso('2027-01-15T09:00', 'America/Sao_Paulo');
    expect(utc).toBe('2027-01-15T12:00:00.000Z');
    const formatted = formatUtcInTimezonePtBr(utc, 'America/Sao_Paulo');
    expect(formatted).toContain('09:00');
  });

  it('enforces MCP scopes, product isolation and human-only actions', () => {
    expect(isHumanOnlyAction('approve_revision')).toBe(true);
    expect(isHumanOnlyAction('publish_unapproved')).toBe(true);
    expect(isHumanOnlyAction('execute_sql')).toBe(true);
    expect(isHumanOnlyAction('criar_rascunho')).toBe(false);

    expect(() =>
      assertMcpAuthorized(['editorial:read', 'draft:write'], 'draft:write', ['tic'], 'tic'),
    ).not.toThrow();

    expect(() => assertMcpAuthorized(['editorial:read'], 'draft:write', ['tic'], 'tic')).toThrow(
      EditorialError,
    );

    expect(() =>
      assertMcpAuthorized(['editorial:read', 'draft:write'], 'draft:write', ['tic'], 'festi'),
    ).toThrow(EditorialError);
  });
});
