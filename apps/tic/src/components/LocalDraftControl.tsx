import { useState } from 'react';
import {
  clearLocalDraft,
  readLocalDraft,
  saveLocalDraft,
  type DraftToolId,
} from '../lib/localDraft.ts';

export interface LocalDraftControlProps<T> {
  readonly toolId: DraftToolId;
  readonly getSnapshot: () => T;
  readonly onRestore: (data: T) => void;
}

/**
 * Explicit opt-in device draft banner/buttons (S-EXP-02).
 * Zero automatic writes to localStorage; always warns about shared devices.
 */
export function LocalDraftControl<T>({
  toolId,
  getSnapshot,
  onRestore,
}: LocalDraftControlProps<T>) {
  const [hasDraft, setHasDraft] = useState<boolean>(() => readLocalDraft<T>(toolId) !== null);
  const [restoreOffered, setRestoreOffered] = useState<boolean>(
    () => readLocalDraft<T>(toolId) !== null,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function handleSave(): void {
    const ok = saveLocalDraft(toolId, getSnapshot());
    if (ok) {
      setHasDraft(true);
      setRestoreOffered(false);
      setStatusMessage('Rascunho salvo neste dispositivo.');
    } else {
      setStatusMessage('Não foi possível salvar neste navegador.');
    }
  }

  function handleRestore(): void {
    const draft = readLocalDraft<T>(toolId);
    if (!draft) {
      setHasDraft(false);
      setRestoreOffered(false);
      return;
    }
    onRestore(draft.data);
    setRestoreOffered(false);
    setStatusMessage('Rascunho restaurado.');
  }

  function handleDelete(): void {
    clearLocalDraft(toolId);
    setHasDraft(false);
    setRestoreOffered(false);
    setStatusMessage('Rascunho apagado deste dispositivo.');
  }

  return (
    <div className="tic-draft" aria-label="Rascunho neste dispositivo">
      <div className="tic-draft__row">
        {restoreOffered ? (
          <>
            <button type="button" className="tic-btn tic-btn--secondary" onClick={handleRestore}>
              Restaurar rascunho salvo
            </button>
            <button type="button" className="tic-btn tic-btn--tertiary" onClick={handleDelete}>
              Apagar rascunho
            </button>
          </>
        ) : (
          <>
            <button type="button" className="tic-btn tic-btn--tertiary" onClick={handleSave}>
              Salvar rascunho neste dispositivo
            </button>
            {hasDraft && (
              <button type="button" className="tic-btn tic-btn--tertiary" onClick={handleDelete}>
                Apagar rascunho
              </button>
            )}
          </>
        )}
        {statusMessage && (
          <span className="tic-draft__note" role="status">
            {statusMessage}
          </span>
        )}
      </div>
      <p className="tic-draft__note">
        Salva apenas neste navegador quando você clicar. Não use em computador compartilhado.
      </p>
    </div>
  );
}
