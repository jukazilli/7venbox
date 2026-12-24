import { describe, expect, it } from 'vitest';
import {
  BRAZIL_FIXED_HOLIDAYS_DATASET,
  DomainError,
  countDays,
  createDefaultCalendar,
  formatCivilDateLongPtBr,
  formatCivilDatePtBr,
  normalizeExcludedDates,
  parseCivilDate,
  shiftDate,
  summarizeCalendarPremise,
} from '../index.ts';

describe('civil calendar primitives (R12 / R40)', () => {
  it('validates real civil dates and leap years', () => {
    expect(parseCivilDate('2024-02-29')).toBeGreaterThan(0);
    expect(parseCivilDate('2028-02-29')).toBeGreaterThan(0);
    expect(() => parseCivilDate('2027-02-29')).toThrow(DomainError);
    expect(() => parseCivilDate('1899-12-31')).toThrow(DomainError);
    expect(() => parseCivilDate('2101-01-01')).toThrow(DomainError);
    expect(() => parseCivilDate('24/12/2026')).toThrow(DomainError);
  });

  it('formats dates in pt-BR without timezone drift', () => {
    expect(formatCivilDatePtBr('2026-12-28')).toBe('28/12/2026');
    expect(formatCivilDateLongPtBr('2026-12-28')).toBe('28 de dezembro de 2026');
    expect(formatCivilDateLongPtBr('2027-01-01')).toBe('1 de janeiro de 2027');
  });

  it('exposes the 9 fixed Brazilian national holidays for 2026 and 2027', () => {
    expect(Object.keys(BRAZIL_FIXED_HOLIDAYS_DATASET.fixedByMonthDay)).toHaveLength(9);
    expect(BRAZIL_FIXED_HOLIDAYS_DATASET.coveredYears).toEqual([2026, 2027]);
  });

  it('deduplicates and sorts excluded dates', () => {
    expect(normalizeExcludedDates(['2026-12-28', '2026-12-25', '2026-12-25', ''])).toEqual([
      '2026-12-25',
      '2026-12-28',
    ]);
  });

  it('summarizes calendar premises without em-dashes', () => {
    const summary = summarizeCalendarPremise(createDefaultCalendar());
    expect(summary).toContain('Seg, Ter, Qua, Qui, Sex');
    expect(summary).toContain('2026 e 2027');
    expect(summary).not.toContain('\u2014');
    expect(summary).not.toContain('\u2013');
  });
});

describe('countDays (T03 / A06 / T-A10 / R12-A04)', () => {
  const defaultCal = createDefaultCalendar();
  const manualCal = { ...defaultCal, national: false };

  it('matches A06: 24/12 to 28/12 inclusive with Christmas holiday', () => {
    const r = countDays({
      from: '2026-12-24',
      to: '2026-12-28',
      includeFrom: true,
      includeTo: true,
      calendar: defaultCal,
    });
    expect(r.totalDays).toBe(5);
    expect(r.usefulDays).toBe(2);
    expect(r.blocked).toHaveLength(3);
  });

  it('handles excluding endpoints (A06 / R12-A04)', () => {
    const exclStart = countDays({
      from: '2026-12-24',
      to: '2026-12-28',
      includeFrom: false,
      includeTo: true,
      calendar: defaultCal,
    });
    expect(exclStart.totalDays).toBe(4);
    expect(exclStart.usefulDays).toBe(1);

    const exclBoth = countDays({
      from: '2026-12-24',
      to: '2026-12-28',
      includeFrom: false,
      includeTo: false,
      calendar: defaultCal,
    });
    expect(exclBoth.totalDays).toBe(3);
    expect(exclBoth.usefulDays).toBe(0);

    const sameDayIncl = countDays({
      from: '2026-12-24',
      to: '2026-12-24',
      includeFrom: true,
      includeTo: true,
      calendar: defaultCal,
    });
    expect(sameDayIncl.totalDays).toBe(1);
    expect(sameDayIncl.usefulDays).toBe(1);

    const sameDayExcl = countDays({
      from: '2026-12-24',
      to: '2026-12-24',
      includeFrom: false,
      includeTo: true,
      calendar: defaultCal,
    });
    expect(sameDayExcl.totalDays).toBe(0);
    expect(sameDayExcl.usefulDays).toBe(0);
  });

  it('does not double count a blocked date that is already a national holiday', () => {
    const r = countDays({
      from: '2026-12-25',
      to: '2026-12-25',
      includeFrom: true,
      includeTo: true,
      calendar: { ...defaultCal, excluded: ['2026-12-25', '2026-12-25'] },
    });
    expect(r.totalDays).toBe(1);
    expect(r.usefulDays).toBe(0);
    expect(r.blocked).toHaveLength(1);
    expect(r.blocked[0]?.reasons).toEqual(['Natal', 'Data bloqueada']);
  });

  it('handles leap years when national holiday dataset is disabled (T-A10)', () => {
    const r2024 = countDays({
      from: '2024-02-28',
      to: '2024-03-01',
      includeFrom: true,
      includeTo: true,
      calendar: manualCal,
    });
    expect(r2024.totalDays).toBe(3);

    const r2028 = countDays({
      from: '2028-02-28',
      to: '2028-03-01',
      includeFrom: true,
      includeTo: true,
      calendar: manualCal,
    });
    expect(r2028.totalDays).toBe(3);
  });

  it('rejects inverted ranges, excessive span and uncovered holiday years', () => {
    expect(() =>
      countDays({
        from: '2026-12-28',
        to: '2026-12-24',
        includeFrom: true,
        includeTo: true,
        calendar: defaultCal,
      }),
    ).toThrow(/anterior/);

    expect(() =>
      countDays({
        from: '2028-02-28',
        to: '2028-03-01',
        includeFrom: true,
        includeTo: true,
        calendar: defaultCal,
      }),
    ).toThrow(/2026 e 2027/);

    expect(() =>
      countDays({
        from: '2026-01-01',
        to: '2036-02-01',
        includeFrom: true,
        includeTo: true,
        calendar: manualCal,
      }),
    ).toThrow(/3\.660/);
  });
});

describe('shiftDate (T04 / T-A09 / R12-A05 / R12-A09 / R12-A13)', () => {
  const defaultCal = createDefaultCalendar();

  it('shifts forward and backward by business days across Christmas and New Year', () => {
    expect(
      shiftDate({
        date: '2026-12-24',
        amount: '1',
        direction: 'after',
        kind: 'useful',
        calendar: defaultCal,
      }).resultDate,
    ).toBe('2026-12-28');

    expect(
      shiftDate({
        date: '2026-12-24',
        amount: '1',
        direction: 'before',
        kind: 'useful',
        calendar: defaultCal,
      }).resultDate,
    ).toBe('2026-12-23');

    expect(
      shiftDate({
        date: '2026-12-31',
        amount: '1',
        direction: 'after',
        kind: 'useful',
        calendar: defaultCal,
      }).resultDate,
    ).toBe('2027-01-04');
  });

  it('returns the origin date when shifting by zero, even on a closed day', () => {
    expect(
      shiftDate({
        date: '2027-01-01',
        amount: '0',
        direction: 'before',
        kind: 'useful',
        calendar: defaultCal,
      }).resultDate,
    ).toBe('2027-01-01');
  });

  it('ignores calendar when shifting by calendar days (R12-A09)', () => {
    expect(
      shiftDate({
        date: '2026-12-30',
        amount: '2',
        direction: 'after',
        kind: 'calendar',
        calendar: defaultCal,
      }).resultDate,
    ).toBe('2027-01-01');
  });

  it('rejects shifts outside holiday coverage or with zero selected weekdays', () => {
    expect(() =>
      shiftDate({
        date: '2027-12-31',
        amount: '1',
        direction: 'after',
        kind: 'useful',
        calendar: defaultCal,
      }),
    ).toThrow(/2026 e 2027/);

    expect(() =>
      shiftDate({
        date: '2026-12-24',
        amount: '1',
        direction: 'after',
        kind: 'useful',
        calendar: {
          ...defaultCal,
          weekdays: [false, false, false, false, false, false, false],
        },
      }),
    ).toThrow(/Nenhum dia útil/);
  });

  it('satisfies forward/backward roundtrip invariant for useful days', () => {
    const forward = shiftDate({
      date: '2026-12-10',
      amount: '10',
      direction: 'after',
      kind: 'useful',
      calendar: defaultCal,
    });
    const back = shiftDate({
      date: forward.resultDate,
      amount: '10',
      direction: 'before',
      kind: 'useful',
      calendar: defaultCal,
    });
    expect(back.resultDate).toBe('2026-12-10');
  });
});
