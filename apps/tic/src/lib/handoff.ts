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
