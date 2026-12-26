import { DomainError } from './errors.ts';

export const MIN_CIVIL_YEAR = 1900;
export const MAX_CIVIL_YEAR = 2100;
export const MAX_DATE_SPAN_DAYS = 3660;

const MS_PER_DAY = 86_400_000;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const WEEKDAY_SHORT_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;

export const WEEKDAY_FULL_LABELS = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
] as const;

const PT_BR_MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

export type WeekdayFlags = readonly [boolean, boolean, boolean, boolean, boolean, boolean, boolean];

export interface HolidayDataset {
  readonly id: string;
  readonly version: string;
  readonly coveredYears: readonly [number, number];
  readonly legalSources: readonly string[];
  readonly fixedByMonthDay: Readonly<Record<string, string>>;
}

/**
 * Explicit, versioned dataset of the 9 fixed Brazilian national holidays
 * verified for 2026 and 2027 (mobile/state/municipal holidays remain manual).
 */
export const BRAZIL_FIXED_HOLIDAYS_DATASET: HolidayDataset = {
  id: 'br-national-fixed-2026-2027',
  version: '2026.1',
  coveredYears: [2026, 2027],
  legalSources: ['Lei 662/1949', 'Lei 6.802/1980', 'Lei 14.759/2023'],
  fixedByMonthDay: {
    '01-01': 'Confraternização Universal',
    '04-21': 'Tiradentes',
    '05-01': 'Dia do Trabalho',
    '09-07': 'Independência',
    '10-12': 'Nossa Senhora Aparecida',
    '11-02': 'Finados',
    '11-15': 'Proclamação da República',
    '11-20': 'Consciência Negra',
    '12-25': 'Natal',
  },
};

export interface CivilCalendarConfig {
  readonly national: boolean;
  readonly weekdays: WeekdayFlags;
  readonly excluded: readonly string[];
}

export function createDefaultCalendar(): CivilCalendarConfig {
  return {
    national: true,
    weekdays: [true, true, true, true, true, false, false],
    excluded: [],
  };
}

/**
 * Parses a civil ISO date (YYYY-MM-DD) within [1900, 2100] into an integer UTC day index,
 * completely immune to local timezones and daylight saving shifts.
 */
export function parseCivilDate(iso: string): number {
  const trimmed = iso.trim();
  if (!ISO_DATE_PATTERN.test(trimmed)) {
    throw new DomainError('INVALID_DATE', 'Informe uma data válida.');
  }

  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (year < MIN_CIVIL_YEAR || year > MAX_CIVIL_YEAR) {
    throw new DomainError(
      'DATE_OUT_OF_RANGE',
      `Use datas entre ${MIN_CIVIL_YEAR} e ${MAX_CIVIL_YEAR}.`,
    );
  }

  const utcMs = Date.UTC(year, month - 1, day);
  if (new Date(utcMs).toISOString().slice(0, 10) !== trimmed) {
    throw new DomainError('INVALID_DATE', 'Informe uma data válida.');
  }

  return utcMs / MS_PER_DAY;
}

export function formatCivilDateIso(dayIndex: number): string {
  return new Date(dayIndex * MS_PER_DAY).toISOString().slice(0, 10);
}

export function formatCivilDatePtBr(iso: string): string {
  const trimmed = iso.trim();
  parseCivilDate(trimmed);
  const [year, month, day] = trimmed.split('-');
  return `${day}/${month}/${year}`;
}

export function formatCivilDateLongPtBr(iso: string): string {
  const trimmed = iso.trim();
  parseCivilDate(trimmed);
  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const monthName = PT_BR_MONTHS[Number(monthStr) - 1] ?? '';
  return `${Number(dayStr)} de ${monthName} de ${yearStr}`;
}

/**
 * Returns weekday index where 0 = Monday (Seg) and 6 = Sunday (Dom).
 */
export function getWeekdayIndex(dayIndex: number): number {
  return (new Date(dayIndex * MS_PER_DAY).getUTCDay() + 6) % 7;
}

/**
 * Returns the full Portuguese weekday label for a civil ISO date (YYYY-MM-DD).
 */
export function getWeekdayFullLabel(iso: string): string {
  const dayIndex = parseCivilDate(iso);
  return WEEKDAY_FULL_LABELS[getWeekdayIndex(dayIndex)] ?? '';
}

/**
 * Formats the weekday and date for the same month/day in the following year,
 * e.g. '2026-12-25' -> 'Sábado (25/12/2027)'. Returns null for Feb 29 on non-leap next years
 * or dates exceeding MAX_CIVIL_YEAR.
 */
export function formatNextYearHolidayWeekday(iso: string): string | null {
  const trimmed = iso.trim();
  parseCivilDate(trimmed);
  const year = Number(trimmed.slice(0, 4)) + 1;
  if (year > MAX_CIVIL_YEAR) {
    return null;
  }
  const nextIso = `${String(year).padStart(4, '0')}${trimmed.slice(4)}`;
  try {
    const weekday = getWeekdayFullLabel(nextIso);
    return `${weekday} (${formatCivilDatePtBr(nextIso)})`;
  } catch {
    return null;
  }
}

/**
 * Validates, deduplicates and sorts manual blocked ISO dates chronologically.
 */
export function normalizeExcludedDates(dates: readonly string[]): string[] {
  const unique = new Set<string>();
  for (const raw of dates) {
    const trimmed = raw.trim();
    if (trimmed === '') {
      continue;
    }
    parseCivilDate(trimmed);
    unique.add(trimmed);
  }
  return [...unique].sort();
}

/**
 * Returns all reasons why a civil day is non-working under `calendar`.
 * Throws when `calendar.national` is active outside the verified dataset coverage (2026-2027).
 */
export function getNonWorkingReasons(dayIndex: number, calendar: CivilCalendarConfig): string[] {
  const iso = formatCivilDateIso(dayIndex);
  parseCivilDate(iso);

  const year = Number(iso.slice(0, 4));
  const [minYear, maxYear] = BRAZIL_FIXED_HOLIDAYS_DATASET.coveredYears;
  if (calendar.national && (year < minYear || year > maxYear)) {
    throw new DomainError(
      'HOLIDAY_COVERAGE_UNAVAILABLE',
      'Feriados nacionais verificados apenas em 2026 e 2027. Desative esse calendário para calcular outras datas manualmente.',
    );
  }

  const reasons: string[] = [];
  const weekday = getWeekdayIndex(dayIndex);
  if (!calendar.weekdays[weekday]) {
    reasons.push('Dia não selecionado');
  }

  const holidayName = BRAZIL_FIXED_HOLIDAYS_DATASET.fixedByMonthDay[iso.slice(5)];
  if (calendar.national && holidayName) {
    reasons.push(holidayName);
  }

  if (calendar.excluded.includes(iso)) {
    reasons.push('Data bloqueada');
  }

  return reasons;
}

export function summarizeCalendarPremise(calendar: CivilCalendarConfig): string {
  const activeDays = WEEKDAY_SHORT_LABELS.filter((_, index) => calendar.weekdays[index]);
  const dayLabel = activeDays.length > 0 ? activeDays.join(', ') : 'Nenhum dia útil selecionado';
  const holidayLabel = calendar.national
    ? 'Feriados nacionais fixos (2026 e 2027)'
    : 'Sem feriados automáticos';
  const blockedCount = normalizeExcludedDates(calendar.excluded).length;
  const blockedLabel =
    blockedCount > 0
      ? ` · ${blockedCount} ${blockedCount === 1 ? 'data extra bloqueada' : 'datas extras bloqueadas'}`
      : '';

  return `${dayLabel} · ${holidayLabel}${blockedLabel}`;
}
