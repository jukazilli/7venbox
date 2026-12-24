import { createDefaultCalendar } from '@7venbox/tic-domain';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  Button,
  CalendarOptions,
  Disclosure,
  EditorialBlogDirectory,
  EditorialShowcase,
  Field,
  ResultSummary,
  WizardShell,
  type EditorialArticleSummary,
} from '../index.ts';

describe('UI primitives contracts (UX11, UX12, UX13, UX23)', () => {
  it('renders text-only Button without embedded SVG icons', () => {
    const html = renderToStaticMarkup(
      <Button content="text" variant="primary" label="Adicionar outro dia" />,
    );
    expect(html).toContain('Adicionar outro dia');
    expect(html).not.toContain('<svg');
    expect(html).toContain('tic-btn--primary');
  });

  it('renders icon-only Button with aria-label and no visible text label', () => {
    const html = renderToStaticMarkup(
      <Button content="icon" variant="secondary" icon="X" accessibleName="Remover dia 2" />,
    );
    expect(html).toContain('aria-label="Remover dia 2"');
    expect(html).toContain('<svg');
    expect(html).not.toContain('>Remover dia 2<');
  });

  it('associates Field label, hint and accessible error message', () => {
    const html = renderToStaticMarkup(
      <Field
        id="pause-min"
        label="Intervalo"
        unit="min"
        hint="Use minutos inteiros."
        error="A pausa supera o tempo entre os horários."
        defaultValue="500"
      />,
    );
    expect(html).toContain('for="pause-min"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="pause-min-hint pause-min-error"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('value="500"');
  });

  it('renders native Disclosure with Lucide chevron', () => {
    const html = renderToStaticMarkup(
      <Disclosure summary="Ver detalhes do cálculo">
        <p>Exemplo de detalhe.</p>
      </Disclosure>,
    );
    expect(html).toContain('<details');
    expect(html).toContain('<summary');
    expect(html).toContain('Ver detalhes do cálculo');
    expect(html).toContain('<svg');
  });

  it('renders ResultSummary with dominant answer and no em-dashes', () => {
    const html = renderToStaticMarkup(
      <ResultSummary
        label="Total trabalhado"
        value="8h 15min"
        context="Descontando 1h de intervalo."
        facts={[{ label: 'Horas decimais', value: '8,25 h' }]}
      />,
    );
    expect(html).toContain('aria-label="Resultado"');
    expect(html).toContain('8h 15min');
    expect(html).not.toContain('\u2014');
    expect(html).not.toContain('\u2013');
  });

  it('renders reusable CalendarOptions with fieldset, 7 weekdays and accessible remove buttons', () => {
    const html = renderToStaticMarkup(
      <CalendarOptions
        idPrefix="days"
        value={{ ...createDefaultCalendar(), excluded: ['2026-12-28'] }}
        onChange={() => undefined}
      />,
    );
    expect(html).toContain('<fieldset');
    expect(html).toContain('Dias úteis considerados');
    expect(html).toContain('Excluir feriados nacionais fixos (Brasil, 2026 e 2027)');
    expect(html).toContain('aria-label="Remover data 28/12/2026"');
    expect(html).toContain('Adicionar data');
    expect(html).not.toContain('\u2014');
    expect(html).not.toContain('\u2013');
  });

  it('renders BBC-style EditorialShowcase preserving DOM order (1 lead, 2 secondary, rail)', () => {
    const sample: EditorialArticleSummary[] = [1, 2, 3, 4, 5].map((n) => ({
      slug: `artigo-${n}`,
      href: `/blog/artigo-${n}`,
      title: `Artigo editorial ${n}`,
      description: `Resumo do artigo ${n}.`,
      category: n % 2 === 0 ? 'Dias' : 'Horas',
      publishedLabel: '24 dez. 2026',
      coverImage: `/images/artigo-${n}.svg`,
      coverAlt: `Capa ${n}`,
    }));

    const html = renderToStaticMarkup(
      <EditorialShowcase heading="Nosso blog" viewAllHref="/blog" articles={sample} />,
    );
    expect(html).toContain('Para você ler');
    expect(html).toContain('sat-editorial-card--lead');
    const pos1 = html.indexOf('Artigo editorial 1');
    const pos2 = html.indexOf('Artigo editorial 2');
    const pos3 = html.indexOf('Artigo editorial 3');
    const pos4 = html.indexOf('Artigo editorial 4');
    const pos5 = html.indexOf('Artigo editorial 5');
    expect(pos1).toBeGreaterThan(-1);
    expect(pos1).toBeLessThan(pos2);
    expect(pos2).toBeLessThan(pos3);
    expect(pos3).toBeLessThan(pos4);
    expect(pos4).toBeLessThan(pos5);
  });

  it('renders EditorialBlogDirectory with accessible search, category pills and aria-live', () => {
    const sample: EditorialArticleSummary[] = [
      {
        slug: 'horas-1',
        href: '/blog/horas-1',
        title: 'Como calcular horas',
        description: 'Guia prático de horas.',
        category: 'Horas',
        publishedLabel: '24 dez. 2026',
        coverImage: '/images/horas.svg',
        coverAlt: 'Capa horas',
      },
      {
        slug: 'dias-1',
        href: '/blog/dias-1',
        title: 'Dias úteis e corridos',
        description: 'Guia de calendário.',
        category: 'Dias',
        publishedLabel: '24 dez. 2026',
        coverImage: '/images/dias.svg',
        coverAlt: 'Capa dias',
      },
    ];

    const html = renderToStaticMarkup(<EditorialBlogDirectory articles={sample} />);
    expect(html).toContain('for="sat-blog-search"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Todos');
    expect(html).toContain('Horas');
    expect(html).toContain('Dias');
  });

  it('renders accessible WizardShell with aria-current="step", completed button and sticky footer', () => {
    const html = renderToStaticMarkup(
      <WizardShell
        brandLabel="tic"
        exitHref="/"
        activeStepId="datas"
        onSelectStep={() => undefined}
        onBack={() => undefined}
        primaryLabel="Continuar"
        onPrimary={() => undefined}
        steps={[
          { id: 'tipo', label: 'Tipo', title: 'Escolha o tipo', status: 'completed' },
          {
            id: 'datas',
            label: 'Datas',
            title: 'Selecione as datas',
            description: 'Escolha de 1 a 7 datas.',
            status: 'current',
          },
          { id: 'resultado', label: 'Resultado', title: 'Sua escala', status: 'upcoming' },
        ]}
      >
        <p>Conteúdo da etapa</p>
      </WizardShell>,
    );

    expect(html).toContain('aria-label="Etapas do planejamento"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('Etapa 2 de 3 · Datas');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('Voltar');
    expect(html).toContain('Continuar');
    expect(html).not.toContain('\u2014');
    expect(html).not.toContain('\u2013');
  });
});
