import { EditorialError } from './types.ts';

export const DEFAULT_EDITORIAL_TIMEZONE = 'America/Sao_Paulo';

const LOCAL_DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

function getTimeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(new Date(utcMs));
  const map = new Map<string, number>();
  for (const part of parts) {
    if (part.type !== 'literal') {
      map.set(part.type, Number(part.value));
    }
  }
  const asUtc = Date.UTC(
    map.get('year') ?? 1970,
    (map.get('month') ?? 1) - 1,
    map.get('day') ?? 1,
    map.get('hour') ?? 0,
    map.get('minute') ?? 0,
    map.get('second') ?? 0,
  );
  return asUtc - utcMs;
}

/**
 * Converts a wall-clock `YYYY-MM-DDTHH:mm` string in an IANA timezone (default America/Sao_Paulo)
 * into a canonical UTC ISO-8601 timestamp, independent of the runtime host timezone.
 */
export function localDateTimeToUtcIso(
  localIso: string,
  timeZone = DEFAULT_EDITORIAL_TIMEZONE,
): string {
  const match = LOCAL_DATETIME_PATTERN.exec(localIso.trim());
  if (!match) {
    throw new EditorialError(
      'INVALID_LOCAL_DATETIME',
      'Use o formato AAAA-MM-DDTHH:mm para agendar a publicação.',
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    throw new EditorialError('INVALID_LOCAL_DATETIME', 'Data ou hora de agendamento inválida.');
  }

  const guessUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0);
  const firstOffset = getTimeZoneOffsetMs(guessUtcMs, timeZone);
  const adjustedUtcMs = guessUtcMs - firstOffset;
  // Second pass handles rare DST transitions accurately.
  const secondOffset = getTimeZoneOffsetMs(adjustedUtcMs, timeZone);
  const finalUtcMs = guessUtcMs - secondOffset;

  return new Date(finalUtcMs).toISOString();
}

export function formatUtcInTimezonePtBr(
  utcIso: string,
  timeZone = DEFAULT_EDITORIAL_TIMEZONE,
): string {
  const date = new Date(utcIso);
  if (Number.isNaN(date.getTime())) {
    return utcIso;
  }
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone,
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}
