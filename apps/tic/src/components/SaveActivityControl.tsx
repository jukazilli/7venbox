import { useState, type FormEvent } from 'react';
import { Field } from '@7venbox/ui';
import { createActivity } from '../lib/api.ts';

export interface SaveActivityControlProps {
  readonly toolId: 'horas' | 'dias' | 'prazos' | 'capacidade' | 'escalas';
  readonly ruleVersion: string;
  readonly defaultTitle: string;
  readonly snapshot: Record<string, unknown>;
  readonly privacyNote?: string;
}

/**
 * Manual opt-in control to save a valid calculation summary to the user's personal account.
 * Never auto-saves or blocks anonymous use.
 */
export function SaveActivityControl({
  toolId,
  ruleVersion,
  defaultTitle,
  snapshot,
  privacyNote,
}: SaveActivityControlProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(defaultTitle);
  const [saving, setSaving] = useState(false);
  const [savedTitle, setSavedTitle] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleOpen(): void {
    if (!open) {
      setTitle(defaultTitle);
      setSavedTitle(null);
      setNeedsLogin(false);
      setError(null);
    }
    setOpen((prev) => !prev);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 1 || trimmed.length > 160) {
      setError('Informe um título entre 1 e 160 caracteres.');
      return;
    }

    setSaving(true);
    setError(null);
    setNeedsLogin(false);
    const res = await createActivity({
      toolId,
      title: trimmed,
      ruleVersion,
      snapshot,
    });
    setSaving(false);

    if (!res.ok) {
      if (res.status === 401) {
        setNeedsLogin(true);
      } else {
        setError(res.error);
      }
      return;
    }

    setSavedTitle(trimmed);
    setOpen(false);
  }

  return (
    <div className="tic-save-activity">
      <div className="tic-save-activity__trigger">
        <button type="button" className="tic-btn tic-btn--secondary" onClick={toggleOpen}>
          {open ? 'Cancelar salvamento' : 'Salvar atividade'}
        </button>
        {savedTitle && (
          <span className="tic-save-activity__ok" role="status">
            Atividade &ldquo;{savedTitle}&rdquo; salva.{' '}
            <a className="tic-inline-link" href="/minhas-atividades">
              Ver minhas atividades
            </a>
          </span>
        )}
      </div>

      {open && (
        <form className="tic-save-activity__panel" onSubmit={(e) => void handleSave(e)}>
          {privacyNote && <p className="tic-premise">{privacyNote}</p>}
          <Field
            id={`save-title-${toolId}`}
            label="Nome da atividade"
            type="text"
            value={title}
            maxLength={160}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          {needsLogin && (
            <p className="tic-auth-error" role="alert">
              Entre na sua conta para salvar esta atividade. O resultado acima continua na tela.{' '}
              <a
                className="tic-inline-link"
                href={`/entrar?next=${encodeURIComponent(
                  typeof window !== 'undefined' ? window.location.pathname : '/',
                )}`}
              >
                Entrar agora
              </a>
            </p>
          )}
          {error && (
            <p className="tic-auth-error" role="alert">
              {error}
            </p>
          )}
          <div className="tic-inline-actions">
            <button type="submit" className="tic-btn tic-btn--primary" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar na minha conta'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
