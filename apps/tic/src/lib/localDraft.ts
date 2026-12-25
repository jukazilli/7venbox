const DRAFT_PREFIX = 'tic:draft:';

export type DraftToolId = 'horas' | 'dias' | 'prazos' | 'capacidade';

/**
 * Explicit opt-in localStorage draft persistence (S-EXP-02).
 * NEVER used for ScheduleWizardApp so collaborator names are never written to localStorage.
 */
export function saveLocalDraft<T>(toolId: DraftToolId, data: T): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    window.localStorage.setItem(
      `${DRAFT_PREFIX}${toolId}`,
      JSON.stringify({ savedAtIso: new Date().toISOString(), data }),
    );
    return true;
  } catch {
    return false;
  }
}

export function readLocalDraft<T>(
  toolId: DraftToolId,
): { readonly savedAtIso: string; readonly data: T } | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(`${DRAFT_PREFIX}${toolId}`);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'savedAtIso' in parsed &&
      'data' in parsed &&
      typeof parsed.savedAtIso === 'string' &&
      parsed.data !== null &&
      typeof parsed.data === 'object'
    ) {
      return { savedAtIso: parsed.savedAtIso, data: parsed.data as T };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLocalDraft(toolId: DraftToolId): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(`${DRAFT_PREFIX}${toolId}`);
  } catch {
    // Ignore storage denial gracefully.
  }
}
