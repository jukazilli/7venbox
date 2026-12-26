import { useEffect, useState } from 'react';
import {
  deleteActivity,
  fetchSession,
  listActivities,
  type AuthUser,
  type SavedActivityItem,
} from '../lib/api.ts';

const TOOL_LABELS: Readonly<Record<string, string>> = {
  horas: 'Calculadora de horas',
  dias: 'Contador de dias',
  prazos: 'Planejador de prazos',
  capacidade: 'Capacidade de equipe',
  escalas: 'Planejador de escalas',
};

function formatDatePtBr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function summarizeSnapshot(snapshot: Record<string, unknown>): string | null {
  if (typeof snapshot.summary === 'string' && snapshot.summary.trim() !== '') {
    return snapshot.summary;
  }
  if (typeof snapshot.headline === 'string' && snapshot.headline.trim() !== '') {
    return snapshot.headline;
  }
  return null;
}

export function ActivitiesApp() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activities, setActivities] = useState<readonly SavedActivityItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load(): Promise<void> {
      const sessionRes = await fetchSession();
      if (!active) {
        return;
      }
      if (!sessionRes.ok) {
        setError(sessionRes.error);
        setLoading(false);
        return;
      }
      if (!sessionRes.data.authenticated || !sessionRes.data.user) {
        setUser(null);
        setLoading(false);
        return;
      }
      setUser(sessionRes.data.user);

      const listRes = await listActivities();
      if (!active) {
        return;
      }
      if (!listRes.ok) {
        setError(listRes.error);
      } else {
        setActivities(listRes.data.activities);
      }
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(id: string): Promise<void> {
    setError(null);
    setDeletingId(id);
    const res = await deleteActivity(id);
    setDeletingId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setActivities((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <section className="tic-activities" aria-labelledby="activities-heading">
      <div className="tic-section__head" style={{ marginBottom: 'var(--space-4)' }}>
        <div>
          <h1 id="activities-heading" className="tic-h1">
            Minhas atividades
          </h1>
          <p className="tic-premise" style={{ marginTop: 'var(--space-2)' }}>
            Registros salvos manualmente por você nas calculadoras do Tic, isolados na sua conta
            pessoal.
          </p>
        </div>
      </div>

      {loading && (
        <p className="tic-premise" aria-live="polite">
          Carregando suas atividades...
        </p>
      )}

      {!loading && error && (
        <p className="tic-auth-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !user && (
        <div className="tic-activities-empty">
          <h2 className="tic-h2">Entre para ver suas atividades salvas</h2>
          <p className="tic-premise">
            O cadastro é opcional. Você pode continuar usando todas as calculadoras e exportações
            locais sem criar conta.
          </p>
          <div className="tic-inline-actions">
            <a className="tic-btn tic-btn--primary" href="/entrar?next=/minhas-atividades">
              Entrar
            </a>
            <a className="tic-btn tic-btn--secondary" href="/criar-conta?next=/minhas-atividades">
              Criar conta
            </a>
          </div>
        </div>
      )}

      {!loading && user && (
        <>
          <p className="tic-premise" style={{ marginBottom: 'var(--space-6)' }}>
            Sessão ativa como <strong>{user.displayName}</strong> ({user.email}).{' '}
            <a
              className="tic-inline-link"
              href={import.meta.env.PUBLIC_ACCOUNT_URL?.trim() || 'https://account.satortenet.com'}
            >
              Gerenciar perfil, apps e integrações
            </a>
          </p>

          {activities.length === 0 ? (
            <div className="tic-activities-empty">
              <h2 className="tic-h2">Nenhuma atividade salva ainda</h2>
              <p className="tic-premise">
                Faça um cálculo em qualquer ferramenta e clique em &ldquo;Salvar atividade&rdquo;
                para guardar o resumo aqui.
              </p>
              <a className="tic-btn tic-btn--primary" href="/calculadora-de-horas">
                Abrir calculadora de horas
              </a>
            </div>
          ) : (
            <ul className="tic-activities-list">
              {activities.map((item) => {
                const summary = summarizeSnapshot(item.snapshot);
                return (
                  <li key={item.id} className="tic-activity-card">
                    <div className="tic-activity-card__body">
                      <p className="tic-activity-card__meta">
                        {TOOL_LABELS[item.tool_id] ?? item.tool_id} ·{' '}
                        {formatDatePtBr(item.created_at)}
                      </p>
                      <h2 className="tic-h3">{item.title}</h2>
                      {summary && <p className="tic-premise">{summary}</p>}
                    </div>
                    <button
                      type="button"
                      className="tic-btn tic-btn--secondary"
                      disabled={deletingId === item.id}
                      onClick={() => void handleDelete(item.id)}
                    >
                      {deletingId === item.id ? 'Excluindo...' : 'Excluir'}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
