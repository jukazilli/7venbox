import { describe, expect, it } from 'vitest';
import { renderSharedResultHtml, validateSharePayload } from './shares.ts';

describe('shareable WhatsApp result helpers', () => {
  it('validates and sanitizes valid schedule share payload', () => {
    const res = validateSharePayload({
      toolId: 'escalas',
      snapshot: {
        toolPath: '/planejador-de-escalas',
        title: 'Planejador de escalas de trabalho',
        modeLabel: 'Datas especiais',
        primaryLabel: 'Total de horas líquidas',
        primaryValue: '16h',
        context: '2 pessoas escaladas.',
        premises: ['Sugestão operacional.'],
        facts: [{ label: 'Pessoas escaladas', value: '2' }],
        tableHeaders: ['Data', 'Pessoa', 'Horas'],
        tableRows: [
          ['24/12/2026', 'Ana', '8h'],
          ['24/12/2026', 'Bruno', '8h'],
        ],
        secondaryTable: {
          title: 'Resumo por pessoa',
          headers: ['Pessoa', 'Turnos', 'Total'],
          rows: [
            ['Ana', '1', '8h'],
            ['Bruno', '1', '8h'],
          ],
        },
      },
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.toolId).toBe('escalas');
      expect(res.data.tableRows?.length).toBe(2);
      expect(res.data.secondaryTable?.rows.length).toBe(2);
    }
  });

  it('escapes HTML/script tags and includes noindex + zero AdSense scripts', () => {
    const res = validateSharePayload({
      toolId: 'escalas',
      snapshot: {
        title: 'Escala <script>alert(1)</script>',
        modeLabel: 'Semanal',
        primaryLabel: 'Total',
        primaryValue: '8h',
        context: 'Resumo seguro.',
        premises: [],
        facts: [],
        tableHeaders: ['Pessoa', 'Horas'],
        tableRows: [['<img src=x onerror=alert(1)>', '8h']],
      },
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const html = renderSharedResultHtml({
      snapshot: res.data,
      origin: 'https://tic.satortenet.com',
      shareUrl: 'https://tic.satortenet.com/r/abc123',
      createdAtIso: '2026-12-26T14:00:00.000Z',
      expiresAtIso: '2027-01-25T14:00:00.000Z',
    });

    expect(html).toContain('noindex,nofollow');
    expect(html).not.toContain('adsbygoogle');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Encontrar meu nome ou data');
  });

  it('rejects oversized or malformed payloads', () => {
    const bad = validateSharePayload({
      toolId: 'escalas',
      snapshot: {
        title: '',
        modeLabel: 'Semanal',
        primaryLabel: 'Total',
        primaryValue: '8h',
      },
    });
    expect(bad.ok).toBe(false);
  });
});
