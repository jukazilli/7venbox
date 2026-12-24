import { createDefaultCalendar } from '@7venbox/tic-domain';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button, CalendarOptions, Disclosure, Field, ResultSummary } from '../index.ts';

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
});
