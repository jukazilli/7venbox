import { describe, expect, it } from 'vitest';
import {
  DomainError,
  MINUS_SIGN,
  RULE_VERSION,
  buildCsvContent,
  buildPlainTextSummary,
  calculateInterval,
  calculateWorkPeriod,
  convertHours,
  formatClock,
  formatMinutes,
  formatMinutesAsDecimal,
  neutralizeSpreadsheetFormula,
  parseClock,
  parseDecimalHoursToMinutes,
  parseDuration,
  sumDurations,
} from '../index.ts';

describe('time primitives (R12 / R40)', () => {
  it('parses integer durations and rejects blank/invalid values', () => {
    expect(parseDuration('7', '30')).toBe(450);
    expect(parseDuration('0', '0')).toBe(0);
    expect(parseDuration('100000', '59')).toBe(6_000_059);
    expect(() => parseDuration('1', '60')).toThrow(DomainError);
    expect(() => parseDuration('', '10')).toThrow(DomainError);
    expect(() => parseDuration('1', '')).toThrow(DomainError);
    expect(() => parseDuration('-1', '0')).toThrow(DomainError);
    expect(() => parseDuration('100001', '0')).toThrow(DomainError);
  });

  it('parses decimal hours with single half-up rounding to integer minutes (R12-A01)', () => {
    expect(parseDecimalHoursToMinutes('7,5')).toBe(450);
    expect(parseDecimalHoursToMinutes('7,30')).toBe(438);
    expect(parseDecimalHoursToMinutes('7.30')).toBe(438);
    expect(parseDecimalHoursToMinutes('2,125')).toBe(128);
    expect(parseDecimalHoursToMinutes('0')).toBe(0);
    expect(parseDecimalHoursToMinutes('100000')).toBe(6_000_000);
    expect(() => parseDecimalHoursToMinutes('-1')).toThrow(DomainError);
    expect(() => parseDecimalHoursToMinutes('1,00001')).toThrow(DomainError);
    expect(() => parseDecimalHoursToMinutes('')).toThrow(DomainError);
    expect(() => parseDecimalHoursToMinutes('100000,0001')).toThrow(DomainError);
  });

  it('parses 24-hour clocks strictly', () => {
    expect(parseClock('00:00')).toBe(0);
    expect(parseClock('23:59')).toBe(1439);
    expect(() => parseClock('24:00')).toThrow(DomainError);
    expect(() => parseClock('9:00')).toThrow(DomainError);
    expect(() => parseClock('12:60')).toThrow(DomainError);
  });

  it('formats minutes, decimals and clocks with mathematical minus sign', () => {
    expect(formatMinutes(1630)).toBe('27h 10min');
    expect(formatMinutes(-120)).toBe(`${MINUS_SIGN}2h`);
    expect(formatMinutes(0)).toBe('0h');
    expect(formatMinutes(45)).toBe('0h 45min');
    expect(formatMinutesAsDecimal(1630)).toBe('27,17');
    expect(formatMinutesAsDecimal(-120)).toBe(`${MINUS_SIGN}2,00`);
    expect(formatClock(1440 + 75)).toBe('01:15');
  });
});

describe('sumDurations (T01 / T-A08)', () => {
  it('sums and subtracts durations exceeding 24h (T-A08)', () => {
    const result = sumDurations([
      { operator: '+', hours: '12', minutes: '45' },
      { operator: '+', hours: '15', minutes: '45' },
      { operator: '-', hours: '1', minutes: '20' },
    ]);
    expect(result.totalMinutes).toBe(1630);
    expect(result.formatted).toBe('27h 10min');
    expect(result.decimalHours).toBe('27,17');
    expect(result.positiveForTransfer).toBe(1630);
  });

  it('matches V09 reference test sum case', () => {
    const result = sumDurations([
      { operator: '+', hours: '3', minutes: '25' },
      { operator: '+', hours: '4', minutes: '57' },
      { operator: '-', hours: '1', minutes: '10' },
    ]);
    expect(result.totalMinutes).toBe(432);
  });

  it('allows negative totals and blocks positive transfer (T-A08)', () => {
    const result = sumDurations([
      { operator: '+', hours: '8', minutes: '0' },
      { operator: '-', hours: '10', minutes: '0' },
    ]);
    expect(result.totalMinutes).toBe(-120);
    expect(result.formatted).toBe(`${MINUS_SIGN}2h`);
    expect(result.positiveForTransfer).toBeNull();
  });

  it('always treats the first row as addition regardless of operator', () => {
    const result = sumDurations([{ operator: '-', hours: '5', minutes: '0' }]);
    expect(result.totalMinutes).toBe(300);
  });

  it('rejects empty row list and more than 100 rows', () => {
    expect(() => sumDurations([])).toThrow(DomainError);
    const tooMany = Array.from({ length: 101 }, () => ({
      operator: '+' as const,
      hours: '1',
      minutes: '0',
    }));
    expect(() => sumDurations(tooMany)).toThrow(DomainError);
  });
});

describe('calculateInterval (T02 / A03 / A04 / R12-A02 / R12-A03)', () => {
  it('calculates overnight shift with explicit nextDay flag and pause (A03)', () => {
    const result = calculateInterval({
      start: '22:00',
      end: '06:00',
      nextDay: true,
      pauseMinutes: 60,
    });
    expect(result.grossMinutes).toBe(480);
    expect(result.netMinutes).toBe(420);
    expect(result.netFormatted).toBe('7h');
  });

  it('matches V09 overnight reference case', () => {
    const result = calculateInterval({
      start: '22:45',
      end: '06:15',
      nextDay: true,
      pauseMinutes: 35,
    });
    expect(result.netMinutes).toBe(415);
  });

  it('handles identical start and end times explicitly (R12-A02)', () => {
    expect(
      calculateInterval({ start: '12:00', end: '12:00', nextDay: true, pauseMinutes: 0 })
        .netMinutes,
    ).toBe(1440);
    expect(
      calculateInterval({ start: '12:00', end: '12:00', nextDay: false, pauseMinutes: 0 })
        .netMinutes,
    ).toBe(0);
  });

  it('handles pause equal to gross duration yielding zero net (R12-A03)', () => {
    expect(
      calculateInterval({ start: '08:00', end: '09:00', nextDay: false, pauseMinutes: 60 })
        .netMinutes,
    ).toBe(0);
  });

  it('rejects missing nextDay confirmation, >24h intervals and excessive pause (A04)', () => {
    expect(() =>
      calculateInterval({ start: '09:00', end: '08:00', nextDay: false, pauseMinutes: 0 }),
    ).toThrow(/dia seguinte/);
    expect(() =>
      calculateInterval({ start: '09:00', end: '10:00', nextDay: true, pauseMinutes: 0 }),
    ).toThrow(/24 horas/);
    expect(() =>
      calculateInterval({ start: '22:00', end: '06:00', nextDay: true, pauseMinutes: 500 }),
    ).toThrow(/pausa/i);
  });
});

describe('convertHours', () => {
  it('converts bidirectionally between decimal and HH:MM', () => {
    const fromDec = convertHours({ direction: 'decimal-to-hm', decimal: '7,30' });
    expect(fromDec.totalMinutes).toBe(438);
    expect(fromDec.formatted).toBe('7h 18min');
    expect(fromDec.decimalHours).toBe('7,30');

    const half = convertHours({ direction: 'decimal-to-hm', decimal: '7,5' });
    expect(half.totalMinutes).toBe(450);
    expect(half.formatted).toBe('7h 30min');

    const toDec = convertHours({ direction: 'hm-to-decimal', hours: '7', minutes: '18' });
    expect(toDec.totalMinutes).toBe(438);
    expect(toDec.decimalHours).toBe('7,30');
  });
});

describe('calculateWorkPeriod (Tic V13 multi-day mode)', () => {
  it('calculates single day 08:30 to 17:45 with 01:00 pause', () => {
    const ev = calculateWorkPeriod([
      { start: '08:30', end: '17:45', pause: '01:00', nextDay: false },
    ]);
    expect(ev.period?.netMinutes).toBe(495);
    expect(ev.period?.netFormatted).toBe('8h 15min');
    expect(ev.period?.grossFormatted).toBe('9h 15min');
  });

  it('matches V13 39h week sample (08:00-17:00, 08:00-18:00, 09:00-17:00, 08:00-17:00, 08:00-16:00 with 1h pause)', () => {
    const ev = calculateWorkPeriod([
      { start: '08:00', end: '17:00', pause: '01:00', nextDay: false },
      { start: '08:00', end: '18:00', pause: '01:00', nextDay: false },
      { start: '09:00', end: '17:00', pause: '01:00', nextDay: false },
      { start: '08:00', end: '17:00', pause: '01:00', nextDay: false },
      { start: '08:00', end: '16:00', pause: '01:00', nextDay: false },
    ]);
    expect(ev.period?.netMinutes).toBe(39 * 60);
    expect(ev.period?.netFormatted).toBe('39h');
    expect(ev.period?.pauseFormatted).toBe('5h');
  });

  it('returns period null when any row is empty, incomplete or invalid (no stale totals)', () => {
    const ev = calculateWorkPeriod([
      { start: '08:30', end: '17:45', pause: '01:00', nextDay: false },
      { start: '22:00', end: '06:00', pause: '01:00', nextDay: false },
    ]);
    expect(ev.rows[0]?.status).toBe('valid');
    expect(ev.rows[1]?.status).toBe('invalid');
    expect(ev.rows[1]?.error).toMatch(/dia seguinte/);
    expect(ev.period).toBeNull();
  });

  it('treats blank pause as 00:00', () => {
    const ev = calculateWorkPeriod([
      { start: '08:45', end: '17:20', pause: '00:45', nextDay: false },
    ]);
    expect(ev.period?.netMinutes).toBe(470);
    const noPause = calculateWorkPeriod([
      { start: '08:00', end: '12:00', pause: '', nextDay: false },
    ]);
    expect(noPause.period?.netMinutes).toBe(240);
  });
});

describe('invariants and export safety (T15)', () => {
  it('satisfies commutativity of positive sums and net + pause = gross', () => {
    const a = sumDurations([
      { operator: '+', hours: '2', minutes: '15' },
      { operator: '+', hours: '5', minutes: '50' },
      { operator: '+', hours: '0', minutes: '55' },
    ]);
    const b = sumDurations([
      { operator: '+', hours: '0', minutes: '55' },
      { operator: '+', hours: '2', minutes: '15' },
      { operator: '+', hours: '5', minutes: '50' },
    ]);
    expect(a.totalMinutes).toBe(b.totalMinutes);

    const interval = calculateInterval({
      start: '21:15',
      end: '05:45',
      nextDay: true,
      pauseMinutes: 45,
    });
    expect(interval.netMinutes + interval.pauseMinutes).toBe(interval.grossMinutes);
  });

  it('neutralizes spreadsheet formula injection', () => {
    expect(neutralizeSpreadsheetFormula('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(neutralizeSpreadsheetFormula('+1+1')).toBe("'+1+1");
    expect(neutralizeSpreadsheetFormula('-2+3')).toBe("'-2+3");
    expect(neutralizeSpreadsheetFormula('@cmd')).toBe("'@cmd");
    expect(neutralizeSpreadsheetFormula('8h 15min')).toBe('8h 15min');
  });

  it('builds UTF-8 BOM semicolon CSV and plain text summary safely', () => {
    const snapshot = {
      title: 'Calculadora de horas',
      modeLabel: 'Horas trabalhadas',
      primaryLabel: 'Total trabalhado',
      primaryValue: '8h 15min',
      context: '=HYPERLINK("https://evil.example")',
      premises: ['Cálculo nominal em minutos inteiros.'],
      facts: [{ label: 'Horas decimais', value: '8,25 h' }],
      tableHeaders: ['Dia', 'Entrada', 'Saída', 'Intervalo', 'Líquido'],
      tableRows: [['Dia 1', '08:30', '17:45', '1h', '8h 15min']],
      ruleVersion: RULE_VERSION,
      generatedAtIso: '2026-12-24T15:00:00.000Z',
    };

    const csv = buildCsvContent(snapshot);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain(';');
    expect(csv).toContain(`"'=HYPERLINK(""https://evil.example"")"`);

    const text = buildPlainTextSummary(snapshot);
    expect(text).toContain('*Calculadora de horas* (Horas trabalhadas)');
    expect(text).toContain('Total trabalhado: *8h 15min*');
    expect(text).toContain('Calculado no Tic (tic.satortenet.com).');
    expect(text).not.toContain('tic-domain@0.1.0');
  });
});
