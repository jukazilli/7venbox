import {
  MAX_DATE_SPAN_DAYS,
  formatCivilDateIso,
  formatCivilDateLongPtBr,
  formatCivilDatePtBr,
  getNonWorkingReasons,
  normalizeExcludedDates,
  parseCivilDate,
  type CivilCalendarConfig,
} from './calendar.ts';
import { DomainError } from './errors.ts';
import { parseInteger } from './time.ts';

export interface BlockedDayDetail {
  readonly date: string;
  readonly datePtBr: string;
  readonly reasons: readonly string[];
}

export interface CountDaysInput {
  readonly from: string;
  readonly to: string;
  readonly includeFrom: boolean;
  readonly includeTo: boolean;
  readonly calendar: CivilCalendarConfig;
}

export interface CountDaysResult {
  readonly from: string;
  readonly to: string;
  readonly totalDays: number;
  readonly usefulDays: number;
  readonly includeFrom: boolean;
  readonly includeTo: boolean;
  readonly blocked: readonly BlockedDayDetail[];
}

export type ShiftDirection = 'after' | 'before';
export type ShiftKind = 'useful' | 'calendar';

export interface ShiftDateInput {
  readonly date: string;
  readonly amount: string;
  readonly direction: ShiftDirection;
  readonly kind: ShiftKind;
  readonly calendar: CivilCalendarConfig;
}

export interface ShiftDateResult {
  readonly sourceDate: string;
  readonly resultDate: string;
  readonly resultDatePtBr: string;
  readonly resultDateLongPtBr: string;
  readonly amount: number;
  readonly direction: ShiftDirection;
  readonly kind: ShiftKind;
}

/**
 * T03: Counts calendar days and business days between two civil ISO dates.
 * Deduplicates blocked dates automatically and supports inclusive/exclusive endpoints.
 */
export function countDays(input: CountDaysInput): CountDaysResult {
  const startDay = parseCivilDate(input.from);
  const endDay = parseCivilDate(input.to);

  if (endDay < startDay) {
    throw new DomainError('INVALID_DATE_RANGE', 'A data final não pode ser anterior à inicial.');
  }
  if (endDay - startDay >= MAX_DATE_SPAN_DAYS) {
    throw new DomainError('DATE_RANGE_TOO_LONG', 'Use um intervalo de até 3.660 dias.');
  }

  const normalizedCalendar: CivilCalendarConfig = {
    ...input.calendar,
    excluded: normalizeExcludedDates(input.calendar.excluded),
  };

  const rangeStart = startDay + (input.includeFrom ? 0 : 1);
  const rangeEnd = endDay - (input.includeTo ? 0 : 1);

  let totalDays = 0;
  let usefulDays = 0;
  const blocked: BlockedDayDetail[] = [];

  for (let day = rangeStart; day <= rangeEnd; day += 1) {
    totalDays += 1;
    const reasons = getNonWorkingReasons(day, normalizedCalendar);
    if (reasons.length === 0) {
      usefulDays += 1;
    } else {
      const iso = formatCivilDateIso(day);
      blocked.push({
        date: iso,
        datePtBr: formatCivilDatePtBr(iso),
        reasons,
      });
    }
  }

  return {
    from: input.from.trim(),
    to: input.to.trim(),
    totalDays,
    usefulDays,
    includeFrom: input.includeFrom,
    includeTo: input.includeTo,
    blocked,
  };
}

/**
 * T04: Shifts a civil ISO date forward or backward by N calendar or business days.
 * N = 0 always returns the origin date unchanged, even if it is a closed day.
 */
export function shiftDate(input: ShiftDateInput): ShiftDateResult {
  const originDay = parseCivilDate(input.date);
  const amount = parseInteger(input.amount, 0, MAX_DATE_SPAN_DAYS, 'Dias');
  const originIso = input.date.trim();

  if (amount === 0) {
    return {
      sourceDate: originIso,
      resultDate: originIso,
      resultDatePtBr: formatCivilDatePtBr(originIso),
      resultDateLongPtBr: formatCivilDateLongPtBr(originIso),
      amount,
      direction: input.direction,
      kind: input.kind,
    };
  }

  const step = input.direction === 'before' ? -1 : 1;

  if (input.kind === 'calendar') {
    const targetIso = formatCivilDateIso(originDay + step * amount);
    parseCivilDate(targetIso);
    return {
      sourceDate: originIso,
      resultDate: targetIso,
      resultDatePtBr: formatCivilDatePtBr(targetIso),
      resultDateLongPtBr: formatCivilDateLongPtBr(targetIso),
      amount,
      direction: input.direction,
      kind: input.kind,
    };
  }

  if (!input.calendar.weekdays.some(Boolean)) {
    throw new DomainError('NO_USEFUL_WEEKDAY', 'Nenhum dia útil selecionado.');
  }

  const normalizedCalendar: CivilCalendarConfig = {
    ...input.calendar,
    excluded: normalizeExcludedDates(input.calendar.excluded),
  };

  let cursor = originDay;
  let remaining = amount;
  for (let i = 0; i < MAX_DATE_SPAN_DAYS; i += 1) {
    cursor += step;
    if (getNonWorkingReasons(cursor, normalizedCalendar).length === 0) {
      remaining -= 1;
      if (remaining === 0) {
        const resultIso = formatCivilDateIso(cursor);
        return {
          sourceDate: originIso,
          resultDate: resultIso,
          resultDatePtBr: formatCivilDatePtBr(resultIso),
          resultDateLongPtBr: formatCivilDateLongPtBr(resultIso),
          amount,
          direction: input.direction,
          kind: input.kind,
        };
      }
    }
  }

  throw new DomainError(
    'SHIFT_HORIZON_EXCEEDED',
    'Não foi possível encontrar a data dentro de 3.660 dias.',
  );
}
