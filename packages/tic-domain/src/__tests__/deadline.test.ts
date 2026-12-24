import { describe, expect, it } from 'vitest';
import { DomainError, calculateDeadline, createDefaultCalendar } from '../index.ts';

describe('calculateDeadline (T05 / T06 / R12 oracles)', () => {
  const defaultCal = createDefaultCalendar();
  const base = {
    effortMinutes: 900,
    start: '2026-12-22',
    dailyMinutes: 240,
    limit: '2026-12-28',
    marginPercent: 0,
    calendar: defaultCal,
  };

  it('matches A01: 15h from 22/12 at 4h/day with limit 28/12', () => {
    const r = calculateDeadline(base);
    expect(r.plannedMinutes).toBe(900);
    expect(r.completion).toBe('2026-12-28');
    expect(r.completionLongPtBr).toBe('28 de dezembro de 2026');
    expect(r.capacityToLimit).toBe(960);
    expect(r.slackMinutes).toBe(60);
    expect(r.deficitMinutes).toBe(0);
    expect(r.limitCovered).toBe(true);
    expect(r.rows.reduce((sum, row) => sum + row.allocatedMinutes, 0)).toBe(900);

    // R12-A12: remaining before 28/12 is 180 min
    const dec27 = r.rows.find((row) => row.date === '2026-12-27');
    expect(dec27?.remainingMinutes).toBe(180);
    expect(dec27?.capacityMinutes).toBe(0);
  });

  it('matches A02: day override on 23/12 = 2h shifts completion to 29/12 with 1h deficit', () => {
    const r = calculateDeadline({
      ...base,
      overrides: { '2026-12-23': { minutes: 120, open: false } },
    });
    expect(r.completion).toBe('2026-12-29');
    expect(r.capacityToLimit).toBe(840);
    expect(r.deficitMinutes).toBe(60);
    expect(r.slackMinutes).toBe(0);
  });

  it('matches R12-A06: 10h + 10% margin = 11h, limit 23/12 -> 3h deficit, completion 24/12', () => {
    const r = calculateDeadline({
      ...base,
      effortMinutes: 600,
      marginPercent: 10,
      limit: '2026-12-23',
    });
    expect(r.plannedMinutes).toBe(660);
    expect(r.completion).toBe('2026-12-24');
    expect(r.capacityToLimit).toBe(480);
    expect(r.deficitMinutes).toBe(180);
  });

  it('matches R12-A07 and R12-A08: closed day limit and explicit override confirmation', () => {
    const christmasLimit = calculateDeadline({ ...base, limit: '2026-12-25' });
    expect(christmasLimit.capacityToLimit).toBe(720);
    expect(christmasLimit.deficitMinutes).toBe(180);

    expect(() => calculateDeadline({ ...base, limit: '2026-12-21' })).toThrow(DomainError);

    expect(() =>
      calculateDeadline({
        ...base,
        overrides: { '2026-12-25': { minutes: 180, open: false } },
      }),
    ).toThrow(/dia fechado/);

    const openedChristmas = calculateDeadline({
      ...base,
      overrides: { '2026-12-25': { minutes: 180, open: true } },
    });
    expect(openedChristmas.completion).toBe('2026-12-25');
  });

  it('matches A05: zero effort returns no completion date and zero daily reports impossible', () => {
    const zeroEffort = calculateDeadline({ ...base, effortMinutes: 0 });
    expect(zeroEffort.completion).toBeNull();
    expect(zeroEffort.plannedMinutes).toBe(0);
    expect(zeroEffort.rows).toEqual([]);

    const zeroDaily = calculateDeadline({ ...base, dailyMinutes: 0, limit: '2026-12-22' });
    expect(zeroDaily.completion).toBeNull();
    expect(zeroDaily.remainingMinutes).toBe(900);
    expect(zeroDaily.unavailableReason).toBeTruthy();

    const zeroDailyFutureOverride = calculateDeadline({
      ...base,
      effortMinutes: 120,
      dailyMinutes: 0,
      limit: '',
      overrides: { '2026-12-22': { minutes: 120, open: false } },
    });
    expect(zeroDailyFutureOverride.completion).toBe('2026-12-22');
  });

  it('marks limitCovered false when holiday dataset ends before limit date (R12-A09)', () => {
    const r = calculateDeadline({
      effortMinutes: 2400,
      start: '2027-12-29',
      dailyMinutes: 240,
      limit: '2028-01-10',
      calendar: defaultCal,
    });
    expect(r.completion).toBeNull();
    expect(r.limitCovered).toBe(false);
    expect(r.capacityToLimit).toBeNull();
    expect(r.slackMinutes).toBeNull();
    expect(r.deficitMinutes).toBeNull();
    expect(r.unavailableReason).toMatch(/2026 e 2027/);
  });

  it('supports variable weekly capacity profile and enforces invariants', () => {
    const r = calculateDeadline({
      effortMinutes: 600,
      start: '2026-12-21',
      dailyMinutes: 240,
      weeklyMinutes: [120, 240, 240, 120, 120, 0, 0],
      calendar: defaultCal,
    });
    // Mon 2h + Tue 4h + Wed 4h = 10h
    expect(r.completion).toBe('2026-12-23');
    expect(r.rows.reduce((sum, row) => sum + row.allocatedMinutes, 0)).toBe(r.plannedMinutes);
    for (const row of r.rows) {
      expect(row.allocatedMinutes).toBeLessThanOrEqual(row.capacityMinutes);
    }
  });
});
