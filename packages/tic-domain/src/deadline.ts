import {
  MAX_DATE_SPAN_DAYS,
  createDefaultCalendar,
  formatCivilDateIso,
  formatCivilDateLongPtBr,
  formatCivilDatePtBr,
  getNonWorkingReasons,
  getWeekdayIndex,
  normalizeExcludedDates,
  parseCivilDate,
  type CivilCalendarConfig,
} from './calendar.ts';
import { DomainError } from './errors.ts';
import { MINUTES_PER_DAY } from './time.ts';

export const MAX_EFFORT_MINUTES = 6_000_000;

export interface DayOverride {
  readonly minutes: number;
  readonly open: boolean;
}

export type WeeklyMinutesProfile = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface DeadlineAllocationRow {
  readonly date: string;
  readonly datePtBr: string;
  readonly capacityMinutes: number;
  readonly allocatedMinutes: number;
  readonly remainingMinutes: number;
  readonly reason: string;
}

export interface CalculateDeadlineInput {
  readonly effortMinutes: number;
  readonly start: string;
  readonly dailyMinutes: number;
  readonly limit?: string;
  readonly marginPercent?: number;
  readonly calendar?: CivilCalendarConfig;
  readonly overrides?: Readonly<Record<string, DayOverride>>;
  readonly weeklyMinutes?: WeeklyMinutesProfile | null;
}

export interface CalculateDeadlineResult {
  readonly plannedMinutes: number;
  readonly completion: string | null;
  readonly completionPtBr: string | null;
  readonly completionLongPtBr: string | null;
  readonly remainingMinutes: number;
  readonly capacityToLimit: number | null;
  readonly slackMinutes: number | null;
  readonly deficitMinutes: number | null;
  readonly limitCovered: boolean;
  readonly rows: readonly DeadlineAllocationRow[];
  readonly unavailableReason: string | null;
}

function isIntInRange(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

/**
 * T05 / T06: Allocates planned effort (effort + ceil(effort * margin / 100))
 * chronologically across civil days respecting calendar rules, optional weekly
 * capacity profile and explicit per-day overrides.
 */
export function calculateDeadline(input: CalculateDeadlineInput): CalculateDeadlineResult {
  const startIso = input.start.trim();
  const startDay = parseCivilDate(startIso);
  const limitIso = input.limit?.trim() ?? '';
  const limitDay = limitIso !== '' ? parseCivilDate(limitIso) : null;

  if (limitDay !== null && (limitDay < startDay || limitDay - startDay >= MAX_DATE_SPAN_DAYS)) {
    throw new DomainError(
      'INVALID_DATE_RANGE',
      'Informe uma data limite entre o início e os próximos 3.659 dias.',
    );
  }

  const marginPercent = input.marginPercent ?? 0;
  if (
    !isIntInRange(input.effortMinutes, 0, MAX_EFFORT_MINUTES) ||
    !isIntInRange(input.dailyMinutes, 0, MINUTES_PER_DAY) ||
    !isIntInRange(marginPercent, 0, 100)
  ) {
    throw new DomainError('INVALID_DEADLINE_INPUT', 'Revise esforço, disponibilidade e margem.');
  }

  if (input.weeklyMinutes) {
    for (const dayMin of input.weeklyMinutes) {
      if (!isIntInRange(dayMin, 0, MINUTES_PER_DAY)) {
        throw new DomainError('INVALID_DEADLINE_INPUT', 'Revise horas por dia.');
      }
    }
  }

  const baseCalendar = input.calendar ?? createDefaultCalendar();
  const calendar: CivilCalendarConfig = {
    ...baseCalendar,
    excluded: normalizeExcludedDates(baseCalendar.excluded),
  };
  const overrides = input.overrides ?? {};

  const plannedMinutes =
    input.effortMinutes + Math.ceil((input.effortMinutes * marginPercent) / 100);

  if (plannedMinutes === 0) {
    return {
      plannedMinutes: 0,
      completion: null,
      completionPtBr: null,
      completionLongPtBr: null,
      remainingMinutes: 0,
      capacityToLimit: limitDay === null ? null : 0,
      slackMinutes: limitDay === null ? null : 0,
      deficitMinutes: limitDay === null ? null : 0,
      limitCovered: true,
      rows: [],
      unavailableReason: null,
    };
  }

  const hasRecurringCapacity = input.weeklyMinutes
    ? input.weeklyMinutes.some((m) => m > 0)
    : input.dailyMinutes > 0;
  const overrideDates = Object.keys(overrides);

  let remaining = plannedMinutes;
  let completion: string | null = null;
  let capacityToLimit = 0;
  let unavailableReason: string | null = null;
  const rows: DeadlineAllocationRow[] = [];

  for (let i = 0; i < MAX_DATE_SPAN_DAYS; i += 1) {
    const day = startDay + i;
    const iso = formatCivilDateIso(day);

    let reasons: string[];
    try {
      reasons = getNonWorkingReasons(day, calendar);
    } catch (error) {
      unavailableReason =
        error instanceof DomainError
          ? error.message
          : 'Não foi possível validar o calendário neste período.';
      break;
    }

    const isClosed = reasons.length > 0;
    const baseCapacity = isClosed
      ? 0
      : input.weeklyMinutes
        ? (input.weeklyMinutes[getWeekdayIndex(day)] ?? 0)
        : input.dailyMinutes;

    let capacity = baseCapacity;
    const override = overrides[iso];
    if (override) {
      if (!isIntInRange(override.minutes, 0, MINUTES_PER_DAY)) {
        throw new DomainError('INVALID_DEADLINE_INPUT', 'Use até 24 horas por dia.');
      }
      if (!isClosed || override.open || override.minutes === 0) {
        capacity = override.minutes;
      } else {
        throw new DomainError(
          'CLOSED_DAY_OVERRIDE_REQUIRED',
          'Confirme a disponibilidade excepcional num dia fechado.',
        );
      }
    }

    if (!isIntInRange(capacity, 0, MINUTES_PER_DAY)) {
      throw new DomainError('INVALID_DEADLINE_INPUT', 'Revise horas por dia.');
    }

    if (limitDay !== null && day <= limitDay) {
      capacityToLimit += capacity;
    }

    const allocated = Math.min(remaining, capacity);
    remaining -= allocated;

    rows.push({
      date: iso,
      datePtBr: formatCivilDatePtBr(iso),
      capacityMinutes: capacity,
      allocatedMinutes: allocated,
      remainingMinutes: remaining,
      reason: override ? 'Ajuste do dia' : reasons.join(', '),
    });

    if (remaining === 0 && completion === null) {
      completion = iso;
    }

    if (completion !== null && (limitDay === null || day >= limitDay)) {
      break;
    }

    if (
      !hasRecurringCapacity &&
      !overrideDates.some((d) => d > iso) &&
      (limitDay === null || day >= limitDay)
    ) {
      break;
    }
  }

  const limitCovered = limitDay === null || rows.some((row) => row.date === limitIso);

  return {
    plannedMinutes,
    completion,
    completionPtBr: completion ? formatCivilDatePtBr(completion) : null,
    completionLongPtBr: completion ? formatCivilDateLongPtBr(completion) : null,
    remainingMinutes: remaining,
    capacityToLimit: limitDay === null || !limitCovered ? null : capacityToLimit,
    slackMinutes:
      limitDay === null || !limitCovered ? null : Math.max(capacityToLimit - plannedMinutes, 0),
    deficitMinutes:
      limitDay === null || !limitCovered ? null : Math.max(plannedMinutes - capacityToLimit, 0),
    limitCovered,
    rows,
    unavailableReason:
      unavailableReason ??
      (completion === null ? 'Não há disponibilidade suficiente no horizonte.' : null),
  };
}
