import type { CivilCalendarConfig, WeekdayFlags } from '@7venbox/tic-domain';

const EFFORT_HANDOFF_KEY = 'tic:handoff:effort';

export interface EffortHandoff {
  readonly minutes: number;
  readonly sourceLabel: string;
}

/**
 * Ephemeral, same-tab sessionStorage handoff for explicit Horas -> Prazos transfer.
 * Zero URL leakage and zero persistent localStorage storage.
 */
export function saveEffortHandoff(handoff: EffortHandoff): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(EFFORT_HANDOFF_KEY, JSON.stringify(handoff));
  } catch {
    // Ignore storage denial gracefully.
  }
}

export function readEffortHandoff(): EffortHandoff | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(EFFORT_HANDOFF_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'minutes' in parsed &&
      'sourceLabel' in parsed &&
      typeof parsed.minutes === 'number' &&
      Number.isInteger(parsed.minutes) &&
      parsed.minutes > 0 &&
      typeof parsed.sourceLabel === 'string'
    ) {
      return { minutes: parsed.minutes, sourceLabel: parsed.sourceLabel };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearEffortHandoff(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.removeItem(EFFORT_HANDOFF_KEY);
  } catch {
    // Ignore storage denial gracefully.
  }
}

const CAPACITY_HANDOFF_KEY = 'tic:handoff:capacity';
const SCHEDULE_HOURS_HANDOFF_KEY = 'tic:handoff:schedule-hours';

export interface CapacityHandoff {
  readonly needMinutes: number;
  readonly offerMinutes: number;
  readonly sourceLabel: string;
}

export interface ScheduleHoursHandoff {
  readonly plannedMinutes: number;
  readonly assignedPeople: number;
  readonly sourceLabel: string;
}

function writeSessionJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage denial gracefully.
  }
}

function removeSessionKey(key: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage denial gracefully.
  }
}

function readSessionJson(key: string): unknown {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function saveCapacityHandoff(handoff: CapacityHandoff): void {
  writeSessionJson(CAPACITY_HANDOFF_KEY, handoff);
}

export function readCapacityHandoff(): CapacityHandoff | null {
  const parsed = readSessionJson(CAPACITY_HANDOFF_KEY);
  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    'needMinutes' in parsed &&
    'offerMinutes' in parsed &&
    'sourceLabel' in parsed &&
    typeof parsed.needMinutes === 'number' &&
    Number.isInteger(parsed.needMinutes) &&
    parsed.needMinutes >= 0 &&
    typeof parsed.offerMinutes === 'number' &&
    Number.isInteger(parsed.offerMinutes) &&
    parsed.offerMinutes >= 0 &&
    typeof parsed.sourceLabel === 'string'
  ) {
    return {
      needMinutes: parsed.needMinutes,
      offerMinutes: parsed.offerMinutes,
      sourceLabel: parsed.sourceLabel,
    };
  }
  return null;
}

export function clearCapacityHandoff(): void {
  removeSessionKey(CAPACITY_HANDOFF_KEY);
}

export function saveScheduleHoursHandoff(handoff: ScheduleHoursHandoff): void {
  writeSessionJson(SCHEDULE_HOURS_HANDOFF_KEY, handoff);
}

export function readScheduleHoursHandoff(): ScheduleHoursHandoff | null {
  const parsed = readSessionJson(SCHEDULE_HOURS_HANDOFF_KEY);
  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    'plannedMinutes' in parsed &&
    'assignedPeople' in parsed &&
    'sourceLabel' in parsed &&
    typeof parsed.plannedMinutes === 'number' &&
    Number.isInteger(parsed.plannedMinutes) &&
    parsed.plannedMinutes > 0 &&
    typeof parsed.assignedPeople === 'number' &&
    Number.isInteger(parsed.assignedPeople) &&
    parsed.assignedPeople >= 0 &&
    typeof parsed.sourceLabel === 'string'
  ) {
    return {
      plannedMinutes: parsed.plannedMinutes,
      assignedPeople: parsed.assignedPeople,
      sourceLabel: parsed.sourceLabel,
    };
  }
  return null;
}

export function clearScheduleHoursHandoff(): void {
  removeSessionKey(SCHEDULE_HOURS_HANDOFF_KEY);
}

const CALENDAR_HANDOFF_KEY = 'tic:handoff:calendar';

export interface CalendarHandoff {
  readonly calendar: CivilCalendarConfig;
  readonly startDate?: string | undefined;
  readonly sourceLabel: string;
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isWeekdayFlags(value: unknown): value is WeekdayFlags {
  return (
    Array.isArray(value) && value.length === 7 && value.every((item) => typeof item === 'boolean')
  );
}

export function saveCalendarHandoff(handoff: CalendarHandoff): void {
  writeSessionJson(CALENDAR_HANDOFF_KEY, handoff);
}

export function readCalendarHandoff(): CalendarHandoff | null {
  const parsed = readSessionJson(CALENDAR_HANDOFF_KEY);
  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    'calendar' in parsed &&
    'sourceLabel' in parsed &&
    typeof parsed.sourceLabel === 'string' &&
    typeof parsed.calendar === 'object' &&
    parsed.calendar !== null &&
    'national' in parsed.calendar &&
    'weekdays' in parsed.calendar &&
    'excluded' in parsed.calendar &&
    typeof parsed.calendar.national === 'boolean' &&
    isWeekdayFlags(parsed.calendar.weekdays) &&
    isStringArray(parsed.calendar.excluded)
  ) {
    const startDate =
      'startDate' in parsed &&
      typeof parsed.startDate === 'string' &&
      parsed.startDate.trim() !== ''
        ? parsed.startDate
        : undefined;
    return {
      calendar: {
        national: parsed.calendar.national,
        weekdays: parsed.calendar.weekdays,
        excluded: parsed.calendar.excluded,
      },
      startDate,
      sourceLabel: parsed.sourceLabel,
    };
  }
  return null;
}

export function clearCalendarHandoff(): void {
  removeSessionKey(CALENDAR_HANDOFF_KEY);
}
