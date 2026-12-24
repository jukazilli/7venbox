import { describe, expect, it } from 'vitest';
import {
  DomainError,
  addScheduleAssignment,
  calculateShiftNetMinutes,
  deduplicatePersonNames,
  formatClock,
  generateSchedule,
  normalizeScheduleInput,
  normalizeShift,
  parseCivilDate,
  parseClock,
  formatCivilDateIso,
  suggestCoverageShifts,
  type ScheduleInput,
  type SchedulePersonInput,
  type ScheduleShiftInput,
} from '../index.ts';

const d1 = '2026-12-24';
const d2 = '2026-12-31';
const d3 = '2027-01-02';
const defaultDates = [d1, d2] as const;

function makePeople(n: number): SchedulePersonInput[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i}`,
    label: `Pessoa ${i + 1}`,
    availability: {},
    windows: {},
  }));
}

function makeShift(
  id: string,
  date: string,
  start = '08:00',
  end = '12:00',
  patch: Partial<ScheduleShiftInput> = {},
): ScheduleShiftInput {
  return {
    id,
    date,
    start,
    end,
    next: false,
    pause: true,
    pauseMode: 'fixed',
    pauseStart: '10:30',
    pauseEnd: '11:00',
    count: null,
    ...patch,
  };
}

const morning = (d: string, i: number, patch: Partial<ScheduleShiftInput> = {}) =>
  makeShift(`m${i}`, d, '08:00', '12:00', patch);

const afternoon = (d: string, i: number, patch: Partial<ScheduleShiftInput> = {}) =>
  makeShift(`a${i}`, d, '13:30', '18:00', { pauseStart: '15:30', pauseEnd: '16:00', ...patch });

function baseInput(n = 16, patch: Partial<ScheduleInput> = {}): ScheduleInput {
  return {
    mode: 'special',
    dates: defaultDates,
    shifts: defaultDates.flatMap((d, i) => [morning(d, i), afternoon(d, i)]),
    people: makePeople(n),
    rules: {
      multi: false,
      rotation: 'alternate',
      maxDay: 480,
      maxWeek: 2400,
      rest: 660,
      intraGap: 0,
      pattern: 'none',
      distributeRest: true,
    },
    ...patch,
  };
}

function coverageInput(need = 2, flex = true): ScheduleInput {
  const date = d1;
  const rows: readonly [string, string, string, string][] = [
    ['00:00', '08:00', '01:00', '07:00'],
    ['08:00', '16:00', '09:00', '15:00'],
    ['16:00', '00:00', '17:00', '23:00'],
  ];
  const shifts = rows.map(([start, end, from, to], i) =>
    makeShift(`t${i}`, date, start, end, {
      next: i === 2,
      pauseMode: flex ? 'auto' : 'fixed',
      pauseMinutes: 60,
      pauseFrom: from,
      pauseTo: to,
      pauseStart: from,
      pauseEnd: formatClock(parseClock(from) + 60),
      count: null,
    }),
  );
  return baseInput(10, {
    mode: 'coverage',
    dates: [date],
    shifts,
    operations: [{ date, start: '00:00', end: '00:00', next: true, required: need }],
  });
}

describe('schedule domain engine (all 13 R46 reference scenarios)', () => {
  it('A01/A14: 16 people, 4 shifts, 4 each, 60h net, deterministic', () => {
    const r = generateSchedule(baseInput());
    expect(r.review.results.map((x) => x.count)).toEqual([4, 4, 4, 4]);
    expect(r.review.assignedPeople).toBe(16);
    expect(r.review.totalMinutes).toBe(3600);
    expect(r.method).toBe('bounded-heuristic');
    expect(generateSchedule(baseInput())).toEqual(r);
  });

  it('A02: 2 people, 2 dates, one per date with and without pause', () => {
    const noPause = baseInput(2, {
      shifts: defaultDates.map((d, i) => morning(d, i, { pause: false })),
    });
    const r1 = generateSchedule(noPause);
    expect(r1.review.results.map((x) => x.count)).toEqual([1, 1]);
    expect(r1.review.totalMinutes).toBe(480);

    const withPause = baseInput(2, {
      shifts: defaultDates.map((d, i) => morning(d, i, { pause: true })),
    });
    expect(generateSchedule(withPause).review.totalMinutes).toBe(420);
  });

  it('A03: disabled pause preserves saved values and does not deduct time', () => {
    const s = morning(d1, 0);
    const normWithPause = normalizeShift(s);
    expect(calculateShiftNetMinutes(normWithPause, normWithPause.pauses[0] ?? null)).toBe(210);

    const disabled: ScheduleShiftInput = { ...s, pause: false };
    const normWithoutPause = normalizeShift(disabled);
    expect(calculateShiftNetMinutes(normWithoutPause, null)).toBe(240);
    expect(disabled.pauseStart).toBe('10:30');
  });

  it('A04: split shift same day toggle, daily cap and intra-day gap', () => {
    const base = baseInput(1, {
      dates: [d1],
      shifts: [morning(d1, 0, { count: 1 }), afternoon(d1, 0, { count: 1 })],
    });

    const multiOn = generateSchedule({ ...base, rules: { ...base.rules, multi: true } });
    expect(multiOn.review.totalMinutes).toBe(450);
    expect(multiOn.review.missingSlots).toBe(0);

    const multiOff = generateSchedule({ ...base, rules: { ...base.rules, multi: false } });
    expect(multiOff.review.missingSlots).toBe(1);

    const capped = generateSchedule({
      ...base,
      rules: { ...base.rules, multi: true, maxDay: 400 },
    });
    expect(capped.review.missingSlots).toBe(1);

    const gapped = generateSchedule({
      ...base,
      rules: { ...base.rules, multi: true, maxDay: 480, intraGap: 100 },
    });
    expect(gapped.review.missingSlots).toBe(1);
  });

  it('A05: alternate, exclusive and repeat rotations across special dates', () => {
    const dates = [d1, d2, d3] as const;
    const alt = generateSchedule(
      baseInput(2, {
        dates,
        shifts: dates.map((d, i) => morning(d, i, { count: 1 })),
      }),
    );
    expect(alt.review.missingSlots).toBe(0);
    const byShift = Object.fromEntries(alt.assignments.map((x) => [x.shiftId, x.personId]));
    expect(byShift.m0).toBe(byShift.m2);
    expect(byShift.m0).not.toBe(byShift.m1);

    const exclusive = generateSchedule(
      baseInput(2, {
        dates,
        shifts: dates.map((d, i) => morning(d, i, { count: 1 })),
        rules: { ...baseInput().rules, rotation: 'exclusive' },
      }),
    );
    expect(exclusive.review.missingSlots).toBe(1);

    const repeat = generateSchedule(
      baseInput(2, {
        dates,
        shifts: dates.map((d, i) => morning(d, i, { count: 1 })),
        rules: { ...baseInput().rules, rotation: 'repeat' },
      }),
    );
    expect(repeat.review.missingSlots).toBe(0);
  });

  it('A06: 3 people for 5 slots reports 2 missing slots', () => {
    const m = baseInput(3, { dates: [d1], shifts: [morning(d1, 0, { count: 5 })] });
    expect(generateSchedule(m).review.missingSlots).toBe(2);
  });

  it('A07: overlapping presence rejected even when pauses differ', () => {
    const m = baseInput(2, {
      dates: [d1],
      shifts: [
        morning(d1, 0, { count: 1 }),
        makeShift('o', d1, '10:00', '14:00', { pauseStart: '12:00', pauseEnd: '12:30', count: 1 }),
      ],
      rules: { ...baseInput().rules, multi: true },
    });
    const r = generateSchedule(m);
    expect(r.review.missingSlots).toBe(0);
    expect(r.review.assignedPeople).toBe(2);
    const first = r.assignments[0];
    if (!first) {
      throw new Error('Expected assignment');
    }
    expect(() => addScheduleAssignment(m, [first], first.personId, 'o')).toThrow(
      /sobrepostos|já está/,
    );
  });

  it('A08: availability matrix and custom windows enforced without implicit call-in', () => {
    const people: SchedulePersonInput[] = [
      { id: 'p0', label: 'Pessoa 1', availability: { [d2]: false }, windows: {} },
      {
        id: 'p1',
        label: 'Pessoa 2',
        availability: {},
        windows: { [d1]: { start: '15:00', end: '18:00', next: false } },
      },
    ];
    const m = baseInput(2, {
      people,
      shifts: defaultDates.map((d, i) => morning(d, i, { count: 1 })),
    });
    const r = generateSchedule(m);
    expect(r.review.missingSlots).toBe(0);
    expect(r.assignments.find((x) => x.shiftId === 'm0')?.personId).toBe('p0');
    expect(() => addScheduleAssignment(m, [], 'p1', 'm0')).toThrow(/disponível/);
  });

  it('A09: overnight 22-06 with pause 02-03 yields 7h net and respects inter-day rest', () => {
    const night = makeShift('n', d1, '22:00', '06:00', {
      next: true,
      pauseStart: '02:00',
      pauseEnd: '03:00',
      count: 1,
    });
    const nextShift = makeShift('next', '2026-12-25', '16:00', '20:00', { pause: false, count: 1 });
    const m = baseInput(1, {
      dates: [d1, '2026-12-25'],
      shifts: [night, nextShift],
      rules: { ...baseInput().rules, rotation: 'repeat' },
    });
    expect(generateSchedule(m).review.missingSlots).toBe(1);
    const normNight = normalizeShift(night);
    expect(calculateShiftNetMinutes(normNight, normNight.pauses[0] ?? null)).toBe(420);

    const relaxed = baseInput(1, {
      dates: [d1, '2026-12-25'],
      shifts: [night, { ...nextShift, start: '17:00' }],
      rules: { ...baseInput().rules, rotation: 'repeat' },
    });
    expect(generateSchedule(relaxed).review.missingSlots).toBe(0);
  });

  it('A10: 24h coverage, 10 people, flexible pauses -> 70h net and 2 simultaneous', () => {
    const r = generateSchedule(coverageInput(2, true));
    expect(r.review.totalMinutes).toBe(4200);
    expect(r.review.deficitMinutes).toBe(0);
    expect(r.review.assignedPeople).toBe(10);
    expect(generateSchedule(coverageInput(3, true)).review.deficitMinutes).toBeGreaterThanOrEqual(
      120,
    );
    expect(generateSchedule(coverageInput(2, false)).review.deficitMinutes).toBeGreaterThan(0);
  });

  it('A11: locked assignments preserved and invalid lock rejected', () => {
    const m = baseInput(4);
    const r = generateSchedule(m);
    const first = r.assignments[0];
    if (!first) {
      throw new Error('Expected assignment');
    }
    const lock = { ...first, fixed: true };
    const regenerated = generateSchedule(m, [lock]);
    expect(regenerated.assignments.some((y) => JSON.stringify(y) === JSON.stringify(lock))).toBe(
      true,
    );

    const blockedPeople = m.people.map((p) =>
      p.id === lock.personId ? { ...p, availability: { [d1]: false, [d2]: false } } : p,
    );
    expect(() => generateSchedule({ ...m, people: blockedPeople }, [lock])).toThrow(/fixadas/);
  });

  it('A13: validates duplicate dates, empty shifts, invalid pauses and full unavailability', () => {
    const m = baseInput();
    expect(() => normalizeScheduleInput({ ...m, dates: [d1, d1] })).toThrow(/repita/);
    expect(() => normalizeScheduleInput({ ...m, shifts: [] })).toThrow(/jornadas/);
    expect(() => normalizeShift(morning(d1, 0, { pauseEnd: '14:00' }))).toThrow(/pausa/);
    expect(() => normalizeShift(morning(d1, 0, { end: '08:00' }))).toThrow(/virada/);

    const nobodyAvailable = m.people.map((p) => ({
      ...p,
      availability: { [d1]: false, [d2]: false },
    }));
    expect(generateSchedule({ ...m, people: nobodyAvailable }).review.emptyShifts).toBe(4);
  });

  it('Weekly: 5x2, 2x2 cycle and 12x36 enforcement', () => {
    const startDay = parseCivilDate('2026-12-21');
    const dates = Array.from({ length: 7 }, (_, i) => formatCivilDateIso(startDay + i));
    const people: SchedulePersonInput[] = [
      {
        id: 'p0',
        label: 'Pessoa 1',
        availability: Object.fromEntries(dates.map((d, i) => [d, [0, 2, 4].includes(i)])),
        windows: {},
      },
      { id: 'p1', label: 'Pessoa 2', availability: {}, windows: {} },
      { id: 'p2', label: 'Pessoa 3', availability: {}, windows: {} },
    ];

    const weekly5x2 = generateSchedule(
      baseInput(3, {
        mode: 'weekly',
        dates,
        people,
        shifts: dates.map((d, i) => morning(d, i, { pause: false })),
        rules: { ...baseInput().rules, pattern: '5x2' },
      }),
    );
    expect(weekly5x2.assignments.filter((x) => x.personId === 'p0').length).toBe(3);
    expect(weekly5x2.assignments.filter((x) => x.personId === 'p1').length).toBeLessThanOrEqual(5);

    const weekly2x2 = generateSchedule(
      baseInput(3, {
        mode: 'weekly',
        dates,
        people,
        shifts: dates.map((d, i) => morning(d, i, { pause: false })),
        rules: {
          ...baseInput().rules,
          pattern: '2x2',
          cycleWork: 2,
          cycleOff: 2,
          anchor: dates[0] ?? '2026-12-21',
        },
      }),
    );
    expect(
      weekly2x2.assignments.every((x) => [0, 1, 4, 5].includes(Number(x.shiftId.slice(1)))),
    ).toBe(true);

    expect(() =>
      normalizeScheduleInput(
        baseInput(2, {
          mode: 'weekly',
          dates: [d1],
          shifts: [morning(d1, 0, { pause: false })],
          rules: { ...baseInput().rules, pattern: '12x36', rest: 660 },
        }),
      ),
    ).toThrow(DomainError);
  });

  it('provides UI helpers for coverage shift suggestions and duplicate person labels', () => {
    const blocks = suggestCoverageShifts(d1, { start: '00:00', end: '00:00', next: true });
    expect(blocks.length).toBe(3);
    expect(blocks[0]?.start).toBe('00:00');
    expect(blocks[2]?.end).toBe('00:00');
    expect(blocks[2]?.next).toBe(true);

    const dedup = deduplicatePersonNames([
      { id: '1', label: 'Ana' },
      { id: '2', label: ' ana ' },
      { id: '3', label: 'Bruno' },
    ]);
    expect(dedup.map((p) => p.label)).toEqual(['Ana (1)', 'ana (2)', 'Bruno']);
  });
});
