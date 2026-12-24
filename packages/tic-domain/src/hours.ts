import { DomainError } from './errors.ts';
import {
  MINUTES_PER_DAY,
  formatMinutes,
  formatMinutesAsDecimal,
  parseClock,
  parseDecimalHoursToMinutes,
  parseDuration,
} from './time.ts';

export const MAX_SUM_ROWS = 100;
export const MAX_WORK_DAYS = 10;

export type DurationOperator = '+' | '-';

export interface DurationRowInput {
  readonly operator: DurationOperator;
  readonly hours: string;
  readonly minutes: string;
}

export interface SumDurationsResult {
  readonly totalMinutes: number;
  readonly formatted: string;
  readonly decimalHours: string;
  readonly positiveForTransfer: number | null;
}

export interface IntervalInput {
  readonly start: string;
  readonly end: string;
  readonly nextDay: boolean;
  readonly pauseMinutes: number;
}

export interface IntervalResult {
  readonly grossMinutes: number;
  readonly pauseMinutes: number;
  readonly netMinutes: number;
  readonly grossFormatted: string;
  readonly pauseFormatted: string;
  readonly netFormatted: string;
  readonly decimalHours: string;
}

export type ConvertHoursInput =
  | {
      readonly direction: 'decimal-to-hm';
      readonly decimal: string;
    }
  | {
      readonly direction: 'hm-to-decimal';
      readonly hours: string;
      readonly minutes: string;
    };

export interface ConvertHoursResult {
  readonly totalMinutes: number;
  readonly formatted: string;
  readonly decimalHours: string;
}

export interface WorkDayInput {
  readonly start: string;
  readonly end: string;
  /** Optional HH:MM pause; empty string means 00:00. */
  readonly pause: string;
  readonly nextDay: boolean;
}

export interface WorkDayEvaluation {
  readonly index: number;
  readonly status: 'empty' | 'incomplete' | 'invalid' | 'valid';
  readonly error: string | null;
  readonly result: IntervalResult | null;
}

export interface WorkPeriodSummary {
  readonly dayCount: number;
  readonly grossMinutes: number;
  readonly pauseMinutes: number;
  readonly netMinutes: number;
  readonly grossFormatted: string;
  readonly pauseFormatted: string;
  readonly netFormatted: string;
  readonly decimalHours: string;
}

export interface WorkPeriodEvaluation {
  readonly rows: readonly WorkDayEvaluation[];
  /** Null whenever any row is empty, incomplete, or invalid to prevent stale totals. */
  readonly period: WorkPeriodSummary | null;
}

/**
 * T01: Sums and subtracts 1 to 100 non-negative durations.
 * The first row is always added; totals may be negative and exceed 24 hours.
 */
export function sumDurations(rows: readonly DurationRowInput[]): SumDurationsResult {
  if (rows.length === 0 || rows.length > MAX_SUM_ROWS) {
    throw new DomainError('INVALID_ROW_COUNT', `Informe de 1 a ${MAX_SUM_ROWS} durações.`);
  }

  let totalMinutes = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row) {
      continue;
    }
    const value = parseDuration(row.hours, row.minutes);
    const sign = i > 0 && row.operator === '-' ? -1 : 1;
    totalMinutes += sign * value;
  }

  return {
    totalMinutes,
    formatted: formatMinutes(totalMinutes),
    decimalHours: formatMinutesAsDecimal(totalMinutes),
    positiveForTransfer: totalMinutes > 0 ? totalMinutes : null,
  };
}

/**
 * T02: Calculates gross and net elapsed minutes between two nominal 24-hour clocks.
 * Overnight crossing requires explicit `nextDay: true` and cannot exceed 24 hours.
 */
export function calculateInterval(input: IntervalInput): IntervalResult {
  const startMinutes = parseClock(input.start);
  const endMinutes = parseClock(input.end) + (input.nextDay ? MINUTES_PER_DAY : 0);
  const grossMinutes = endMinutes - startMinutes;

  if (grossMinutes < 0) {
    throw new DomainError('NEXT_DAY_REQUIRED', 'Confirme se terminou no dia seguinte.');
  }
  if (grossMinutes > MINUTES_PER_DAY) {
    throw new DomainError('INTERVAL_TOO_LONG', 'Use um intervalo de até 24 horas.');
  }
  if (!Number.isInteger(input.pauseMinutes) || input.pauseMinutes < 0) {
    throw new DomainError('INVALID_DURATION', 'Informe uma pausa válida em minutos inteiros.');
  }
  if (input.pauseMinutes > grossMinutes) {
    throw new DomainError('PAUSE_EXCEEDS_GROSS', 'A pausa supera o tempo entre os horários.');
  }

  const netMinutes = grossMinutes - input.pauseMinutes;

  return {
    grossMinutes,
    pauseMinutes: input.pauseMinutes,
    netMinutes,
    grossFormatted: formatMinutes(grossMinutes),
    pauseFormatted: formatMinutes(input.pauseMinutes),
    netFormatted: formatMinutes(netMinutes),
    decimalHours: formatMinutesAsDecimal(netMinutes),
  };
}

/**
 * Bidirectional conversion between decimal hours (e.g. 7,30 h = 7h 18min) and HH:MM duration.
 */
export function convertHours(input: ConvertHoursInput): ConvertHoursResult {
  const totalMinutes =
    input.direction === 'decimal-to-hm'
      ? parseDecimalHoursToMinutes(input.decimal)
      : parseDuration(input.hours, input.minutes);

  return {
    totalMinutes,
    formatted: formatMinutes(totalMinutes),
    decimalHours: formatMinutesAsDecimal(totalMinutes),
  };
}

function parseOptionalPauseClock(pause: string): number {
  const trimmed = pause.trim();
  if (trimmed === '') {
    return 0;
  }
  return parseClock(trimmed);
}

/**
 * Tic V13 multi-day worked hours evaluation (1 to 10 days).
 * Each valid row uses the exact same T02 interval calculation.
 * Returns `period: null` if any row is empty, incomplete, or invalid.
 */
export function calculateWorkPeriod(rows: readonly WorkDayInput[]): WorkPeriodEvaluation {
  if (rows.length === 0 || rows.length > MAX_WORK_DAYS) {
    throw new DomainError('INVALID_ROW_COUNT', `Informe de 1 a ${MAX_WORK_DAYS} dias.`);
  }

  const evaluated: WorkDayEvaluation[] = [];
  let allValid = true;
  let grossTotal = 0;
  let pauseTotal = 0;
  let netTotal = 0;

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row) {
      allValid = false;
      continue;
    }

    const startTrimmed = row.start.trim();
    const endTrimmed = row.end.trim();
    const pauseTrimmed = row.pause.trim();

    if (startTrimmed === '' && endTrimmed === '' && pauseTrimmed === '') {
      allValid = false;
      evaluated.push({ index: i, status: 'empty', error: null, result: null });
      continue;
    }

    if (startTrimmed === '' || endTrimmed === '') {
      allValid = false;
      evaluated.push({ index: i, status: 'incomplete', error: null, result: null });
      continue;
    }

    try {
      const pauseMinutes = parseOptionalPauseClock(pauseTrimmed);
      const result = calculateInterval({
        start: startTrimmed,
        end: endTrimmed,
        nextDay: row.nextDay,
        pauseMinutes,
      });
      grossTotal += result.grossMinutes;
      pauseTotal += result.pauseMinutes;
      netTotal += result.netMinutes;
      evaluated.push({ index: i, status: 'valid', error: null, result });
    } catch (error) {
      allValid = false;
      const message =
        error instanceof DomainError ? error.message : 'Revise os horários deste dia.';
      evaluated.push({ index: i, status: 'invalid', error: message, result: null });
    }
  }

  if (!allValid) {
    return { rows: evaluated, period: null };
  }

  return {
    rows: evaluated,
    period: {
      dayCount: rows.length,
      grossMinutes: grossTotal,
      pauseMinutes: pauseTotal,
      netMinutes: netTotal,
      grossFormatted: formatMinutes(grossTotal),
      pauseFormatted: formatMinutes(pauseTotal),
      netFormatted: formatMinutes(netTotal),
      decimalHours: formatMinutesAsDecimal(netTotal),
    },
  };
}
