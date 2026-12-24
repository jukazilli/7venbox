import { DomainError } from './errors.ts';

export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 1440;
export const MAX_DURATION_HOURS = 100_000;
export const MINUS_SIGN = '\u2212';

const INTEGER_PATTERN = /^\d+$/;
const CLOCK_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidInt(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

/**
 * Parses a strictly non-negative integer string within [min, max].
 * Empty strings are rejected so missing values are never silently treated as zero.
 */
export function parseInteger(value: string, min: number, max: number, label: string): number {
  const trimmed = value.trim();
  if (!INTEGER_PATTERN.test(trimmed)) {
    throw new DomainError('INVALID_INTEGER', `${label} deve estar entre ${min} e ${max}.`);
  }
  const parsed = Number(trimmed);
  if (!isValidInt(parsed, min, max)) {
    throw new DomainError('INVALID_INTEGER', `${label} deve estar entre ${min} e ${max}.`);
  }
  return parsed;
}

/**
 * Parses Brazilian or dot-decimal non-negative hours (up to `maxDecimals` places)
 * and rounds once, half-up, to the nearest integer minute using exact integer math.
 */
export function parseDecimalHoursToMinutes(
  value: string,
  maxHours = MAX_DURATION_HOURS,
  maxDecimals = 4,
): number {
  const trimmed = value.trim();
  const pattern = new RegExp(`^(\\d{1,6})(?:[,.](\\d{1,${maxDecimals}}))?$`);
  const match = pattern.exec(trimmed);
  if (!match) {
    throw new DomainError('INVALID_DECIMAL', `Informe um número de 0 a ${maxHours}.`);
  }

  const intPart = match[1] ?? '0';
  const fracPart = match[2] ?? '';
  const scale = 10 ** fracPart.length;
  const scaled = Number(intPart) * scale + (fracPart.length > 0 ? Number(fracPart) : 0);

  if (scaled > maxHours * scale) {
    throw new DomainError('INVALID_DECIMAL', `Informe um número de 0 a ${maxHours}.`);
  }

  // Exact half-up rounding to nearest integer minute without IEEE-754 drift.
  return Math.floor((scaled * MINUTES_PER_HOUR + scale / 2) / scale);
}

/**
 * Parses a duration given as separate integer hour and minute fields.
 */
export function parseDuration(hours: string, minutes: string): number {
  const h = parseInteger(hours, 0, MAX_DURATION_HOURS, 'Horas');
  const m = parseInteger(minutes, 0, 59, 'Minutos');
  return h * MINUTES_PER_HOUR + m;
}

/**
 * Parses a 24-hour clock string (HH:MM, 00:00 to 23:59) into minutes from midnight.
 */
export function parseClock(value: string): number {
  const trimmed = value.trim();
  if (!CLOCK_PATTERN.test(trimmed)) {
    throw new DomainError('INVALID_CLOCK', 'Use horários no formato HH:MM.');
  }
  const [hoursStr, minutesStr] = trimmed.split(':');
  return Number(hoursStr) * MINUTES_PER_HOUR + Number(minutesStr);
}

/**
 * Formats integer minutes into pt-BR human duration (e.g. "27h 10min", "−2h", "0h").
 */
export function formatMinutes(minutes: number): string {
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / MINUTES_PER_HOUR);
  const m = abs % MINUTES_PER_HOUR;
  const sign = minutes < 0 ? MINUS_SIGN : '';
  return `${sign}${h}h${m > 0 ? ` ${m}min` : ''}`;
}

/**
 * Formats integer minutes as decimal hours with two places and pt-BR comma (display only).
 */
export function formatMinutesAsDecimal(minutes: number): string {
  const abs = Math.abs(minutes);
  const sign = minutes < 0 ? MINUS_SIGN : '';
  return `${sign}${(abs / MINUTES_PER_HOUR).toFixed(2).replace('.', ',')}`;
}

/**
 * Formats minutes since midnight as HH:MM.
 */
export function formatClock(minutes: number): string {
  const normalized = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const h = String(Math.floor(normalized / MINUTES_PER_HOUR)).padStart(2, '0');
  const m = String(normalized % MINUTES_PER_HOUR).padStart(2, '0');
  return `${h}:${m}`;
}
