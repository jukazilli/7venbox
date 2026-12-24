import { getWeekdayIndex, parseCivilDate } from './calendar.ts';
import { DomainError } from './errors.ts';
import { MINUTES_PER_DAY, formatClock, parseClock } from './time.ts';

export type ScheduleMode = 'special' | 'weekly' | 'coverage';
export type ScheduleRotation = 'alternate' | 'exclusive' | 'repeat';
export type SchedulePattern = 'none' | '5x2' | '12x36' | '4x2' | '2x2' | 'custom';
export type PauseMode = 'fixed' | 'auto';

export interface TimeWindow {
  readonly start: string;
  readonly end: string;
  readonly startNext?: boolean;
  readonly next?: boolean;
}

export interface ScheduleShiftInput {
  readonly id: string;
  readonly date: string;
  readonly start: string;
  readonly end: string;
  readonly startNext?: boolean;
  readonly next?: boolean;
  readonly pause: boolean;
  readonly pauseMode?: PauseMode;
  readonly pauseStart?: string;
  readonly pauseEnd?: string;
  readonly pauseMinutes?: number;
  readonly pauseFrom?: string;
  readonly pauseTo?: string;
  readonly count: number | null;
}

export interface ScheduleOperationInput {
  readonly date: string;
  readonly start: string;
  readonly end: string;
  readonly startNext?: boolean;
  readonly next?: boolean;
  readonly required: number;
}

export interface SchedulePersonInput {
  readonly id: string;
  readonly label: string;
  readonly availability?: Readonly<Record<string, boolean>>;
  readonly shiftAvailability?: Readonly<Record<string, boolean>>;
  readonly windows?: Readonly<Record<string, TimeWindow | null>>;
  readonly anchor?: string;
}

export interface ScheduleRulesInput {
  readonly maxDay: number;
  readonly maxWeek: number;
  readonly rest: number;
  readonly intraGap?: number;
  readonly multi?: boolean;
  readonly rotation?: ScheduleRotation;
  readonly pattern?: SchedulePattern;
  readonly cycleWork?: number;
  readonly cycleOff?: number;
  readonly anchor?: string;
  readonly distributeRest?: boolean;
}

export interface ScheduleInput {
  readonly mode: ScheduleMode;
  readonly dates: readonly string[];
  readonly shifts: readonly ScheduleShiftInput[];
  readonly operations?: readonly ScheduleOperationInput[];
  readonly people: readonly SchedulePersonInput[];
  readonly rules: ScheduleRulesInput;
}

export type PauseTuple = readonly [number, number];

export interface ScheduleAssignment {
  readonly personId: string;
  readonly shiftId: string;
  readonly pause: PauseTuple | null;
  readonly fixed: boolean;
}

export interface NormalizedShift extends ScheduleShiftInput {
  readonly a: number;
  readonly b: number;
  readonly pauses: readonly (PauseTuple | null)[];
}

export interface NormalizedOperation extends ScheduleOperationInput {
  readonly a: number;
  readonly b: number;
}

export interface NormalizedScheduleRules {
  readonly maxDay: number;
  readonly maxWeek: number;
  readonly rest: number;
  readonly intraGap: number;
  readonly multi: boolean;
  readonly rotation: ScheduleRotation;
  readonly pattern: SchedulePattern;
  readonly cycleWork?: number;
  readonly cycleOff?: number;
  readonly anchor?: string;
  readonly distributeRest: boolean;
}

export interface NormalizedSchedule {
  readonly mode: ScheduleMode;
  readonly dates: readonly string[];
  readonly shifts: readonly NormalizedShift[];
  readonly operations: readonly NormalizedOperation[];
  readonly people: readonly SchedulePersonInput[];
  readonly rules: NormalizedScheduleRules;
  readonly byShiftId: ReadonlyMap<string, NormalizedShift>;
  readonly byPersonId: ReadonlyMap<string, SchedulePersonInput>;
}

export interface ShiftReviewItem {
  readonly id: string;
  readonly date: string;
  readonly count: number;
  readonly missing: number;
  readonly totalMinutes: number;
}

export interface CoverageSegment {
  readonly a: number;
  readonly b: number;
  readonly n: number;
  readonly required: number;
  readonly lack: number;
}

export interface DateCoverageReview {
  readonly date: string;
  readonly rows: readonly CoverageSegment[];
  readonly deficitMinutes: number;
  readonly uncoveredMinutes: number;
}

export interface ScheduleReviewResult {
  readonly errors: readonly string[];
  readonly results: readonly ShiftReviewItem[];
  readonly coverage: readonly DateCoverageReview[];
  readonly deficitMinutes: number;
  readonly uncoveredMinutes: number;
  readonly missingSlots: number;
  readonly emptyShifts: number;
  readonly totalMinutes: number;
  readonly assignedPeople: number;
  readonly unassignedPersonIds: readonly string[];
}

export interface GeneratedScheduleResult {
  readonly assignments: readonly ScheduleAssignment[];
  readonly review: ScheduleReviewResult;
  readonly score: readonly number[];
  readonly method: 'bounded-heuristic';
  readonly limited: boolean;
}

export const MAX_SCHEDULE_PEOPLE = 20;
export const MAX_SCHEDULE_DATES = 7;
export const MAX_SCHEDULE_SPAN_DAYS = 31;
export const MAX_SCHEDULE_SHIFTS = 42;
export const MAX_SCHEDULE_ASSIGNMENTS = 140;

function fail(message: string): never {
  throw new DomainError('INVALID_SCHEDULE_INPUT', message);
}

function assertInt(value: number | undefined, min: number, max: number, label: string): number {
  if (value === undefined || !Number.isInteger(value) || value < min || value > max) {
    fail(`${label} deve estar entre ${min} e ${max}.`);
  }
  return value;
}

function formatDateBr(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function civilDayNumber(iso: string): number {
  return parseCivilDate(iso);
}

export function computeShiftSpan(dateIso: string, window: TimeWindow): readonly [number, number] {
  const day = civilDayNumber(dateIso);
  const startClock = parseClock(window.start);
  const endClock = parseClock(window.end);
  const a = day * MINUTES_PER_DAY + startClock + (window.startNext ? MINUTES_PER_DAY : 0);
  const b = day * MINUTES_PER_DAY + endClock + (window.next ? MINUTES_PER_DAY : 0);
  if (b <= a || b - a > MINUTES_PER_DAY) {
    fail('Revise a entrada, a saída e a virada de dia.');
  }
  return [a, b];
}

function alignClockToStart(clockText: string, shiftStart: number): number {
  const target = parseClock(clockText);
  const startBase = Math.floor(shiftStart / MINUTES_PER_DAY) * MINUTES_PER_DAY;
  const startMod = shiftStart % MINUTES_PER_DAY;
  return startBase + target + (target < startMod ? MINUTES_PER_DAY : 0);
}

function overlapMinutes(a: number, b: number, c: number, d: number): number {
  return Math.max(0, Math.min(b, d) - Math.max(a, c));
}

function buildPauseOptions(
  shift: ScheduleShiftInput,
  a: number,
  b: number,
): readonly (PauseTuple | null)[] {
  if (!shift.pause) {
    return [null];
  }
  if (shift.pauseMode === 'auto') {
    const duration = assertInt(shift.pauseMinutes, 1, 720, 'Duração da pausa');
    const lo = alignClockToStart(shift.pauseFrom ?? '', a);
    const hi = alignClockToStart(shift.pauseTo ?? '', a);
    if (lo < a || hi > b || hi - lo < duration || duration >= b - a) {
      fail('A janela da pausa deve caber na jornada.');
    }
    const result: PauseTuple[] = [];
    for (let t = lo; t <= hi - duration; t += 30) {
      result.push([t, t + duration]);
    }
    const last = result.at(-1);
    if (!last || last[0] !== hi - duration) {
      result.push([hi - duration, hi]);
    }
    return result;
  }

  const start = alignClockToStart(shift.pauseStart ?? '', a);
  const end = alignClockToStart(shift.pauseEnd ?? '', a);
  if (start < a || end > b || end <= start || end - start >= b - a) {
    fail('A pausa deve começar e terminar dentro da jornada.');
  }
  return [[start, end]];
}

export function normalizeShift(shift: ScheduleShiftInput): NormalizedShift {
  const [a, b] = computeShiftSpan(shift.date, shift);
  if (b - a > 720) {
    fail('Use jornadas de até 12 horas nesta prévia.');
  }
  if (b - a < 30) {
    fail('Use jornadas de pelo menos 30 minutos.');
  }
  const pauses = buildPauseOptions(shift, a, b);
  const count = shift.count === null ? null : assertInt(shift.count, 1, 20, 'Pessoas necessárias');
  return { ...shift, a, b, pauses, count };
}

export function calculateShiftNetMinutes(
  shift: Pick<NormalizedShift, 'a' | 'b'>,
  pause: PauseTuple | null,
): number {
  return shift.b - shift.a - (pause ? pause[1] - pause[0] : 0);
}

function activeSegments(
  shift: Pick<NormalizedShift, 'a' | 'b'>,
  pause: PauseTuple | null,
): readonly (readonly [number, number])[] {
  if (!pause) {
    return [[shift.a, shift.b]];
  }
  const segs: (readonly [number, number])[] = [];
  if (shift.a < pause[0]) {
    segs.push([shift.a, pause[0]]);
  }
  if (pause[1] < shift.b) {
    segs.push([pause[1], shift.b]);
  }
  return segs;
}

function computeMinuteBuckets(
  shift: NormalizedShift,
  pause: PauseTuple | null,
  weekly: boolean,
): Map<number, number> {
  const out = new Map<number, number>();
  for (const [segA, segB] of activeSegments(shift, pause)) {
    const startDay = Math.floor(segA / MINUTES_PER_DAY);
    const endDay = Math.floor((segB - 1) / MINUTES_PER_DAY);
    for (let d = startDay; d <= endDay; d += 1) {
      const key = weekly ? d - getWeekdayIndex(d) : d;
      out.set(
        key,
        (out.get(key) ?? 0) +
          overlapMinutes(segA, segB, d * MINUTES_PER_DAY, (d + 1) * MINUTES_PER_DAY),
      );
    }
  }
  return out;
}

export function isPersonAvailableForShift(
  person: SchedulePersonInput,
  shift: NormalizedShift,
): boolean {
  if (person.availability?.[shift.date] === false) {
    return false;
  }
  if (person.shiftAvailability?.[shift.id] === false) {
    return false;
  }
  const customWindow = person.windows?.[shift.date];
  if (customWindow) {
    const [a, b] = computeShiftSpan(shift.date, customWindow);
    if (shift.a < a || shift.b > b) {
      return false;
    }
  }
  return true;
}

/**
 * Normalizes and validates full schedule configuration according to R46 rules.
 */
export function normalizeScheduleInput(
  raw: ScheduleInput,
  options: { readonly requireTeam?: boolean } = {},
): NormalizedSchedule {
  const requireTeam = options.requireTeam ?? true;
  if (!['special', 'weekly', 'coverage'].includes(raw.mode)) {
    fail('Escolha o tipo de escala.');
  }
  if (raw.dates.length === 0 || raw.dates.length > MAX_SCHEDULE_DATES) {
    fail('Selecione de 1 a 7 datas.');
  }

  const dates = [...raw.dates].map((d) => {
    civilDayNumber(d);
    return d;
  });
  dates.sort((x, y) => x.localeCompare(y));
  if (new Set(dates).size !== dates.length) {
    fail('Não repita datas.');
  }
  const firstDate = dates[0];
  const lastDate = dates.at(-1);
  if (!firstDate || !lastDate) {
    fail('Selecione de 1 a 7 datas.');
  }
  if (civilDayNumber(lastDate) - civilDayNumber(firstDate) >= MAX_SCHEDULE_SPAN_DAYS) {
    fail('Selecione datas dentro de 31 dias.');
  }

  if (raw.shifts.length === 0 || raw.shifts.length > MAX_SCHEDULE_SHIFTS) {
    fail('Inclua de 1 a 42 jornadas.');
  }
  if (new Set(raw.shifts.map((s) => s.id)).size !== raw.shifts.length) {
    fail('Jornadas duplicadas.');
  }

  const normalizedShifts = raw.shifts
    .map((s) => {
      if (!dates.includes(s.date)) {
        fail('Jornada fora das datas selecionadas.');
      }
      try {
        return normalizeShift(s);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Revise a jornada.';
        fail(`${formatDateBr(s.date)} · ${msg}`);
      }
    })
    .sort((x, y) => x.a - y.a || x.b - y.b || x.id.localeCompare(y.id));

  for (const d of dates) {
    if (!normalizedShifts.some((s) => s.date === d)) {
      fail(`Crie pelo menos uma jornada para ${formatDateBr(d)}.`);
    }
  }

  const normalizedOperations: NormalizedOperation[] =
    raw.mode === 'coverage'
      ? dates.map((d) => {
          const op = raw.operations?.find((item) => item.date === d);
          if (!op) {
            fail('Informe o horário de funcionamento.');
          }
          const [a, b] = computeShiftSpan(d, op);
          return {
            ...op,
            a,
            b,
            required: assertInt(op.required, 1, 20, 'Pessoas ao mesmo tempo'),
          };
        })
      : [];

  if (raw.mode === 'coverage') {
    for (const s of normalizedShifts) {
      const op = normalizedOperations.find((item) => item.date === s.date);
      if (!op || s.a < op.a || s.b > op.b) {
        fail('Uma jornada está fora do horário de funcionamento.');
      }
    }
    for (let i = 1; i < normalizedOperations.length; i += 1) {
      const prevOp = normalizedOperations[i - 1];
      const currOp = normalizedOperations[i];
      if (prevOp && currOp && currOp.a < prevOp.b) {
        fail('Os horários de funcionamento de duas datas se sobrepõem.');
      }
    }
  }

  const r = raw.rules;
  const rotation: ScheduleRotation = r.rotation ?? 'alternate';
  const pattern: SchedulePattern = r.pattern ?? 'none';
  if (!['alternate', 'exclusive', 'repeat'].includes(rotation)) {
    fail('Escolha uma regra de repetição.');
  }

  const rules: NormalizedScheduleRules = {
    maxDay: assertInt(r.maxDay, 1, MINUTES_PER_DAY, 'Limite diário em minutos'),
    maxWeek: assertInt(r.maxWeek, 1, 10080, 'Limite semanal em minutos'),
    rest: assertInt(r.rest, 0, 2160, 'Descanso entre dias em minutos'),
    intraGap: assertInt(r.intraGap ?? 0, 0, 720, 'Intervalo entre jornadas no mesmo dia'),
    multi: Boolean(r.multi),
    rotation,
    pattern,
    distributeRest: r.distributeRest !== false,
    ...(r.cycleWork !== undefined ? { cycleWork: r.cycleWork } : {}),
    ...(r.cycleOff !== undefined ? { cycleOff: r.cycleOff } : {}),
    ...(r.anchor !== undefined ? { anchor: r.anchor } : {}),
  };

  if (
    raw.mode !== 'special' &&
    rules.pattern === '12x36' &&
    (rules.rest < 2160 || normalizedShifts.some((s) => s.b - s.a !== 720))
  ) {
    fail('Para o modelo 12x36, use jornadas de 12h e descanso de 36h.');
  }

  let finalRules = rules;
  if (raw.mode !== 'special' && ['4x2', '2x2', 'custom'].includes(rules.pattern)) {
    const cycleWork = assertInt(rules.cycleWork, 1, 31, 'Dias de trabalho');
    const cycleOff = assertInt(rules.cycleOff, 1, 31, 'Dias de descanso');
    if (!rules.anchor) {
      fail('Informe uma data de referência para o ciclo.');
    }
    civilDayNumber(rules.anchor);
    finalRules = { ...rules, cycleWork, cycleOff, anchor: rules.anchor };
  }

  if (requireTeam) {
    if (raw.people.length === 0 || raw.people.length > MAX_SCHEDULE_PEOPLE) {
      fail('Inclua de 1 a 20 pessoas.');
    }
    if (new Set(raw.people.map((p) => p.id)).size !== raw.people.length) {
      fail('Pessoas duplicadas.');
    }
    for (const p of raw.people) {
      if (p.label.trim() === '') {
        fail('Dê um nome a cada pessoa.');
      }
      if (p.windows) {
        for (const [d, w] of Object.entries(p.windows)) {
          if (dates.includes(d) && w) {
            computeShiftSpan(d, w);
          }
        }
      }
      if (p.anchor) {
        civilDayNumber(p.anchor);
      }
    }
  }

  return {
    mode: raw.mode,
    dates,
    shifts: normalizedShifts,
    operations: normalizedOperations,
    people: raw.people,
    rules: finalRules,
    byShiftId: new Map(normalizedShifts.map((s) => [s.id, s])),
    byPersonId: new Map(raw.people.map((p) => [p.id, p])),
  };
}

function samePause(a: PauseTuple | null, b: PauseTuple | null): boolean {
  if (a === null && b === null) {
    return true;
  }
  if (a === null || b === null) {
    return false;
  }
  return a[0] === b[0] && a[1] === b[1];
}

function getObstruction(
  m: NormalizedSchedule,
  person: SchedulePersonInput | undefined,
  shift: NormalizedShift | undefined,
  pause: PauseTuple | null,
  existing: readonly ScheduleAssignment[],
): string {
  if (!person || !shift) {
    return 'Pessoa ou jornada não encontrada.';
  }
  if (!isPersonAvailableForShift(person, shift)) {
    return `${person.label} não está disponível para a jornada completa.`;
  }
  if (!shift.pauses.some((candidate) => samePause(candidate, pause))) {
    return 'Revise a pausa da jornada.';
  }

  const r = m.rules;
  const samePerson = existing.filter((x) => x.personId === person.id);
  const sameShift = existing.filter((x) => x.shiftId === shift.id);

  if (shift.count !== null && sameShift.length >= shift.count) {
    return 'Todas as vagas desta jornada já estão preenchidas.';
  }
  if (samePerson.some((x) => x.shiftId === shift.id)) {
    return `${person.label} já está nesta jornada.`;
  }

  if (m.mode !== 'special' && ['4x2', '2x2', 'custom'].includes(r.pattern)) {
    const anchorIso = person.anchor ?? r.anchor;
    if (anchorIso && r.cycleWork !== undefined && r.cycleOff !== undefined) {
      const elapsed = civilDayNumber(shift.date) - civilDayNumber(anchorIso);
      const cycle = r.cycleWork + r.cycleOff;
      if (((elapsed % cycle) + cycle) % cycle >= r.cycleWork) {
        return `Dia de folga no ciclo de ${person.label}.`;
      }
    }
  }

  for (const assigned of samePerson) {
    const other = m.byShiftId.get(assigned.shiftId);
    if (!other) {
      return 'Jornada não encontrada.';
    }
    if (overlapMinutes(shift.a, shift.b, other.a, other.b) > 0) {
      return `Horários sobrepostos para ${person.label}.`;
    }
    const sameDay = shift.date === other.date;
    const gap = Math.max(shift.a - other.b, other.a - shift.b);
    if (sameDay && !r.multi) {
      return `${person.label} já tem uma jornada nesta data.`;
    }
    if (sameDay && gap < r.intraGap) {
      return `Intervalo insuficiente entre jornadas de ${person.label}.`;
    }
    if (!sameDay && gap < r.rest) {
      return `Descanso insuficiente entre dias de ${person.label}.`;
    }
    if (m.mode === 'special' && !sameDay) {
      if (r.rotation === 'exclusive') {
        return `${person.label} já trabalha em outra data especial.`;
      }
      if (
        r.rotation === 'alternate' &&
        Math.abs(m.dates.indexOf(shift.date) - m.dates.indexOf(other.date)) === 1
      ) {
        return `${person.label} já trabalha em uma data especial seguida.`;
      }
    }
  }

  if (m.mode !== 'special' && r.pattern === '5x2') {
    const d = civilDayNumber(shift.date);
    const weekStart = d - getWeekdayIndex(d);
    const activeDates = new Set(
      [shift.date, ...samePerson.map((x) => m.byShiftId.get(x.shiftId)?.date ?? '')].filter(
        (iso) => {
          if (!iso) {
            return false;
          }
          const n = civilDayNumber(iso);
          return n >= weekStart && n < weekStart + 7;
        },
      ),
    );
    if (activeDates.size > 5) {
      return 'Limite de dias do modelo 5x2 excedido.';
    }
  }

  for (const weekly of [false, true]) {
    const limit = weekly ? r.maxWeek : r.maxDay;
    for (const [bucketKey, minutes] of computeMinuteBuckets(shift, pause, weekly)) {
      let total = minutes;
      for (const assigned of samePerson) {
        const other = m.byShiftId.get(assigned.shiftId);
        if (other) {
          total += computeMinuteBuckets(other, assigned.pause, weekly).get(bucketKey) ?? 0;
        }
      }
      if (total > limit) {
        return `Limite ${weekly ? 'semanal' : 'diário'} de ${person.label} excedido.`;
      }
    }
  }

  return '';
}

function evaluateCoverage(
  m: NormalizedSchedule,
  assignments: readonly ScheduleAssignment[],
): readonly DateCoverageReview[] {
  const all: DateCoverageReview[] = [];
  for (const op of m.operations) {
    const points = new Set<number>([op.a, op.b]);
    const ranges: { readonly a: number; readonly b: number; readonly p: string }[] = [];

    for (const assigned of assignments) {
      const shift = m.byShiftId.get(assigned.shiftId);
      if (!shift) {
        continue;
      }
      for (const [segA, segB] of activeSegments(shift, assigned.pause)) {
        if (overlapMinutes(segA, segB, op.a, op.b) > 0) {
          const l = Math.max(segA, op.a);
          const r = Math.min(segB, op.b);
          points.add(l);
          points.add(r);
          ranges.push({ a: l, b: r, p: assigned.personId });
        }
      }
    }

    const sortedPoints = [...points].sort((x, y) => x - y);
    const rows: CoverageSegment[] = [];
    let deficitMinutes = 0;
    let uncoveredMinutes = 0;

    for (let i = 0; i < sortedPoints.length - 1; i += 1) {
      const l = sortedPoints[i];
      const r = sortedPoints[i + 1];
      if (l === undefined || r === undefined || r <= l) {
        continue;
      }
      const presentPeople = new Set(ranges.filter((x) => x.a <= l && x.b >= r).map((x) => x.p));
      const n = presentPeople.size;
      const lack = Math.max(0, op.required - n);
      deficitMinutes += lack * (r - l);
      if (lack > 0) {
        uncoveredMinutes += r - l;
      }
      const prev = rows.at(-1);
      if (prev && prev.n === n) {
        rows[rows.length - 1] = { ...prev, b: r };
      } else {
        rows.push({ a: l, b: r, n, required: op.required, lack });
      }
    }

    all.push({ date: op.date, rows, deficitMinutes, uncoveredMinutes });
  }
  return all;
}

function compareScoreLex(a: readonly number[], b: readonly number[]): boolean {
  for (let i = 0; i < a.length; i += 1) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av !== bv) {
      return av < bv;
    }
  }
  return false;
}

function coverageGain(
  shift: NormalizedShift,
  pause: PauseTuple | null,
  cov: readonly DateCoverageReview[],
): number {
  let gain = 0;
  for (const dateCov of cov) {
    for (const seg of dateCov.rows) {
      if (seg.lack > 0) {
        for (const [segA, segB] of activeSegments(shift, pause)) {
          gain += overlapMinutes(segA, segB, seg.a, seg.b);
        }
      }
    }
  }
  return gain;
}

/**
 * Validates any set of assignments against R46 constraints and coverage targets.
 */
export function reviewSchedule(
  raw: ScheduleInput,
  assignments: readonly ScheduleAssignment[],
): ScheduleReviewResult {
  const m = normalizeScheduleInput(raw);
  const accepted: ScheduleAssignment[] = [];
  const errors: string[] = [];

  if (assignments.length > MAX_SCHEDULE_ASSIGNMENTS) {
    errors.push('Limite de 140 atribuições.');
  }

  for (const assigned of assignments) {
    const person = m.byPersonId.get(assigned.personId);
    const shift = m.byShiftId.get(assigned.shiftId);
    const obstruction = getObstruction(m, person, shift, assigned.pause, accepted);
    if (obstruction) {
      errors.push(obstruction);
    } else {
      accepted.push(assigned);
    }
  }

  const results: ShiftReviewItem[] = m.shifts.map((shift) => {
    const assigned = accepted.filter((x) => x.shiftId === shift.id);
    const totalMinutes = assigned.reduce(
      (sum, item) => sum + calculateShiftNetMinutes(shift, item.pause),
      0,
    );
    return {
      id: shift.id,
      date: shift.date,
      count: assigned.length,
      missing: shift.count === null ? 0 : Math.max(0, shift.count - assigned.length),
      totalMinutes,
    };
  });

  const coverage = evaluateCoverage(m, accepted);
  const assignedIds = new Set(accepted.map((x) => x.personId));

  return {
    errors,
    results,
    coverage,
    deficitMinutes: coverage.reduce((sum, item) => sum + item.deficitMinutes, 0),
    uncoveredMinutes: coverage.reduce((sum, item) => sum + item.uncoveredMinutes, 0),
    missingSlots: results.reduce((sum, item) => sum + item.missing, 0),
    emptyShifts: results.filter((item) => item.count === 0).length,
    totalMinutes: results.reduce((sum, item) => sum + item.totalMinutes, 0),
    assignedPeople: assignedIds.size,
    unassignedPersonIds: m.people.filter((p) => !assignedIds.has(p.id)).map((p) => p.id),
  };
}

/**
 * Deterministic bounded multi-start greedy scheduler (R46).
 * Preserves locked assignments and never claims mathematical optimality or legal compliance.
 */
export function generateSchedule(
  raw: ScheduleInput,
  locks: readonly ScheduleAssignment[] = [],
  previous: readonly ScheduleAssignment[] = [],
): GeneratedScheduleResult {
  const m = normalizeScheduleInput(raw);
  const fixed: readonly ScheduleAssignment[] = locks.map((x) => ({
    ...x,
    pause: x.pause ? [x.pause[0], x.pause[1]] : null,
    fixed: true,
  }));

  const lockedReview = reviewSchedule(raw, fixed);
  if (lockedReview.errors.length > 0) {
    throw new DomainError(
      'SCHEDULE_LOCK_CONFLICT',
      `Revise pessoas fixadas: ${lockedReview.errors[0]}`,
    );
  }

  const possibleShiftsByPerson = new Map(
    m.people.map((p) => [p.id, m.shifts.filter((s) => isPersonAvailableForShift(p, s)).length]),
  );
  const prevKeys = new Set(previous.map((x) => `${x.personId}|${x.shiftId}`));

  let bestResult: GeneratedScheduleResult | null = null;

  for (let variant = 0; variant < 3; variant += 1) {
    const xs: ScheduleAssignment[] = fixed.map((x) => ({ ...x }));
    let iterations = 0;

    while (xs.length < MAX_SCHEDULE_ASSIGNMENTS && iterations < MAX_SCHEDULE_ASSIGNMENTS) {
      iterations += 1;
      const byShift = new Map<string, number>(m.shifts.map((s) => [s.id, 0]));
      const byDate = new Map<string, number>(m.dates.map((d) => [d, 0]));
      const personLoads = new Map<string, number>(m.people.map((p) => [p.id, 0]));
      const personDates = new Map<string, Set<string>>(m.people.map((p) => [p.id, new Set()]));

      for (const assigned of xs) {
        const shift = m.byShiftId.get(assigned.shiftId);
        if (!shift) {
          continue;
        }
        byShift.set(shift.id, (byShift.get(shift.id) ?? 0) + 1);
        byDate.set(shift.date, (byDate.get(shift.date) ?? 0) + 1);
        personLoads.set(
          assigned.personId,
          (personLoads.get(assigned.personId) ?? 0) +
            calculateShiftNetMinutes(shift, assigned.pause),
        );
        personDates.get(assigned.personId)?.add(shift.date);
      }

      const cov = evaluateCoverage(m, xs);
      const coverOpen = cov.some((item) => item.deficitMinutes > 0);
      let bestCandidate: {
        readonly key: readonly number[];
        readonly x: ScheduleAssignment;
      } | null = null;

      for (let si = 0; si < m.shifts.length; si += 1) {
        const shift = m.shifts[si];
        if (!shift) {
          continue;
        }
        const n = byShift.get(shift.id) ?? 0;
        const explicit = shift.count !== null && n < shift.count;
        if (shift.count !== null && n >= shift.count) {
          continue;
        }

        for (let pi = 0; pi < m.people.length; pi += 1) {
          const person = m.people[pi];
          if (!person || !isPersonAvailableForShift(person, shift)) {
            continue;
          }
          const used = (personLoads.get(person.id) ?? 0) > 0;
          const usedDate = personDates.get(person.id)?.has(shift.date) ?? false;
          const autoEligible =
            shift.count === null &&
            (n === 0 || (m.mode === 'special' ? !used : !usedDate)) &&
            (m.mode !== 'coverage' || m.rules.distributeRest || n === 0);

          if (!explicit && !autoEligible && m.mode !== 'coverage') {
            continue;
          }

          for (const pause of shift.pauses) {
            const g = m.mode === 'coverage' && coverOpen ? coverageGain(shift, pause, cov) : 0;
            if (!explicit && g === 0 && !autoEligible) {
              continue;
            }
            if (m.mode === 'coverage' && g === 0 && !explicit && !m.rules.distributeRest) {
              continue;
            }
            if (getObstruction(m, person, shift, pause, xs) !== '') {
              continue;
            }

            const dateLoad = byDate.get(shift.date) ?? 0;
            const scarcity = possibleShiftsByPerson.get(person.id) ?? 0;
            const pauseOverlap = pause
              ? xs
                  .filter((item) => item.shiftId === shift.id && item.pause !== null)
                  .reduce(
                    (sum, item) =>
                      sum +
                      (item.pause
                        ? overlapMinutes(pause[0], pause[1], item.pause[0], item.pause[1])
                        : 0),
                    0,
                  )
              : 0;

            const key: readonly number[] = [
              explicit ? -1 : 0,
              -g,
              dateLoad === 0 ? -1 : 0,
              n === 0 ? -1 : 0,
              used ? 0 : -1,
              variant === 1 ? scarcity : dateLoad,
              variant === 1 ? dateLoad : scarcity,
              n,
              personLoads.get(person.id) ?? 0,
              prevKeys.has(`${person.id}|${shift.id}`) ? -1 : 0,
              variant === 2 ? -si : si,
              pi,
              pauseOverlap,
              pause ? Math.abs(pause[0] + pause[1] - shift.a - shift.b) : 0,
            ];

            if (!bestCandidate || compareScoreLex(key, bestCandidate.key)) {
              bestCandidate = {
                key,
                x: {
                  personId: person.id,
                  shiftId: shift.id,
                  pause: pause ? [pause[0], pause[1]] : null,
                  fixed: false,
                },
              };
            }
          }
        }
      }

      if (!bestCandidate) {
        break;
      }
      xs.push(bestCandidate.x);
    }

    const review = reviewSchedule(raw, xs);
    if (review.errors.length > 0) {
      fail(`Revise a escala: ${review.errors[0]}`);
    }

    const shiftCounts = review.results.map((item) => item.count);
    const dateCounts = m.dates.map((d) =>
      review.results.filter((item) => item.date === d).reduce((sum, item) => sum + item.count, 0),
    );
    const loads = m.people.map((p) =>
      xs
        .filter((x) => x.personId === p.id)
        .reduce((sum, x) => {
          const shift = m.byShiftId.get(x.shiftId);
          return sum + (shift ? calculateShiftNetMinutes(shift, x.pause) : 0);
        }, 0),
    );

    const score: readonly number[] = [
      review.missingSlots,
      review.deficitMinutes,
      dateCounts.filter((n) => n === 0).length,
      review.emptyShifts,
      -review.assignedPeople,
      dateCounts.reduce((sum, n) => sum + n * n, 0),
      shiftCounts.reduce((sum, n) => sum + n * n, 0),
      loads.reduce((sum, n) => sum + n * n, 0),
      xs.filter((x) => !prevKeys.has(`${x.personId}|${x.shiftId}`)).length,
    ];

    if (!bestResult || compareScoreLex(score, bestResult.score)) {
      bestResult = {
        assignments: xs,
        review,
        score,
        method: 'bounded-heuristic',
        limited: xs.length >= MAX_SCHEDULE_ASSIGNMENTS,
      };
    }
  }

  if (!bestResult) {
    fail('Não foi possível montar a escala com os parâmetros atuais.');
  }
  return bestResult;
}

/**
 * Adds a single manual assignment validating all R46 constraints.
 */
export function addScheduleAssignment(
  raw: ScheduleInput,
  assignments: readonly ScheduleAssignment[],
  personId: string,
  shiftId: string,
  pause: PauseTuple | null = null,
  fixed = true,
): readonly ScheduleAssignment[] {
  const m = normalizeScheduleInput(raw);
  const person = m.byPersonId.get(personId);
  const shift = m.byShiftId.get(shiftId);
  if (!person || !shift) {
    fail('Escolha uma pessoa e uma jornada.');
  }
  if (assignments.length >= MAX_SCHEDULE_ASSIGNMENTS) {
    fail('Limite de 140 atribuições.');
  }

  const options = pause === null ? shift.pauses : [pause];
  let lastReason = '';
  for (const candidate of options) {
    const reason = getObstruction(m, person, shift, candidate, assignments);
    if (reason === '') {
      return [...assignments, { personId, shiftId, pause: candidate, fixed }];
    }
    lastReason = reason;
  }

  throw new DomainError(
    'SCHEDULE_ASSIGNMENT_REJECTED',
    lastReason || 'Não foi possível incluir a pessoa.',
  );
}

/**
 * Slices a coverage operating span into equal-or-bounded shift blocks of up to 8 hours (480 min).
 */
export function suggestCoverageShifts(
  date: string,
  window: TimeWindow,
  idPrefix = 'cov',
): readonly ScheduleShiftInput[] {
  const [a, b] = computeShiftSpan(date, window);
  const total = b - a;
  const blockCount = Math.max(1, Math.ceil(total / 480));
  const baseBlock = Math.floor(total / blockCount);
  const dayStart = civilDayNumber(date) * MINUTES_PER_DAY;
  const result: ScheduleShiftInput[] = [];

  let cursor = a;
  for (let i = 0; i < blockCount; i += 1) {
    const nextCursor = i === blockCount - 1 ? b : cursor + baseBlock;
    const startNext = cursor - dayStart >= MINUTES_PER_DAY;
    const endNext = nextCursor - dayStart >= MINUTES_PER_DAY;
    const duration = nextCursor - cursor;
    const includePause = duration >= 360;

    result.push({
      id: `${idPrefix}-${date}-${i + 1}`,
      date,
      start: formatClock(cursor - dayStart),
      end: formatClock(nextCursor - dayStart),
      startNext,
      next: endNext,
      pause: includePause,
      pauseMode: 'auto',
      pauseMinutes: includePause ? 60 : 30,
      pauseFrom: formatClock(cursor - dayStart + 60),
      pauseTo: formatClock(nextCursor - dayStart - 60),
      count: null,
    });
    cursor = nextCursor;
  }

  return result;
}

/**
 * Adds visible numeric suffixes (`Ana (2)`) when duplicate names exist while preserving unique IDs.
 */
export function deduplicatePersonNames(
  people: readonly SchedulePersonInput[],
): readonly SchedulePersonInput[] {
  const counts = new Map<string, number>();
  const seen = new Map<string, number>();

  const normalizeKey = (label: string): string => label.trim().replace(/\s+/g, ' ').toLowerCase();

  for (const person of people) {
    const key = normalizeKey(person.label);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return people.map((person) => {
    const base = person.label.trim().replace(/\s+/g, ' ');
    const key = normalizeKey(base);
    const total = counts.get(key) ?? 0;
    if (total <= 1) {
      return { ...person, label: base };
    }
    const next = (seen.get(key) ?? 0) + 1;
    seen.set(key, next);
    return { ...person, label: `${base} (${next})` };
  });
}
