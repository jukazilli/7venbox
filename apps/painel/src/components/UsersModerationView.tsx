import { useEffect, useState } from 'react';
import type { AdminRole } from '@7venbox/editorial-core';
import { Field } from '@7venbox/ui';
import {
  blockAdminUser,
  fetchAdminUsers,
  grantAdminEntitlement,
  revokeAdminEntitlement,
  revokeAdminUserSessions,
  unblockAdminUser,
  type AdminUserRecord,
  type UsersListResponse,
} from '../lib/adminApi.ts';

const STATUS_FILTERS: readonly (readonly [string, string])[] = [
  ['all', 'Todos'],
  ['active', 'Ativos'],
  ['blocked', 'Bloqueados'],
  ['unverified', 'Não verificados'],
];

function formatDatePtBr(iso: string | null): string {
  if (!iso) return 'Nunca';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(parsed);
}

export function UsersModerationView({
  role,
  currentAdminId,
}: {
  readonly role: AdminRole;
  readonly currentAdminId: string;
}) {
  const isOwner = role === 'owner';
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [data, setData] = useState<UsersListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [blockingUserId, setBlockingUserId] = useState<string | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load(q = query, st = statusFilter): Promise<void> {
    setLoading(true);
    setError(null);
    const res = await fetchAdminUsers({ q: q.trim(), status: st, limit: 50, offset: 0 });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setData(res.data);
  }

  useEffect(() => {
    void load('', 'all');
  }, []);

  async function handleSearch(): Promise<void> {
    setNotice(null);
    await load(query, statusFilter);
  }

  async function handleFilterChange(nextStatus: string): Promise<void> {
    setStatusFilter(nextStatus);
    setNotice(null);
    await load(query, nextStatus);
  }

  async function handleConfirmBlock(user: AdminUserRecord): Promise<void> {
    setBusyId(user.id);
    setError(null);
    setNotice(null);
    const res = await blockAdminUser(user.id, blockReason.trim());
    setBusyId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setBlockingUserId(null);
    setBlockReason('');
    setNotice(`Conta ${user.email} bloqueada (${res.data.revokedSessions} sessões encerradas).`);
    await load(query, statusFilter);
  }

  async function handleUnblock(user: AdminUserRecord): Promise<void> {
    setBusyId(user.id);
    setError(null);
    setNotice(null);
    const res = await unblockAdminUser(user.id);
    setBusyId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(`Conta ${user.email} desbloqueada.`);
    await load(query, statusFilter);
  }

  async function handleRevokeSessions(user: AdminUserRecord): Promise<void> {
    setBusyId(user.id);
    setError(null);
    setNotice(null);
    const res = await revokeAdminUserSessions(user.id);
    setBusyId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(`${res.data.revokedSessions} sessões encerradas para ${user.email}.`);
    await load(query, statusFilter);
  }

  async function handleGrantMfp(user: AdminUserRecord): Promise<void> {
    setBusyId(user.id);
    setError(null);
    setNotice(null);
    const res = await grantAdminEntitlement(user.id, 'myfitpenpal');
    setBusyId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(`Licença MyFitPenPal liberada manualmente para ${user.email}.`);
    await load(query, statusFilter);
  }

  async function handleRevokeMfp(user: AdminUserRecord): Promise<void> {
    setBusyId(user.id);
    setError(null);
    setNotice(null);
    const res = await revokeAdminEntitlement(user.id, 'myfitpenpal');
    setBusyId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(
      `Licença MyFitPenPal revogada para ${user.email} (${res.data.revokedSessions} sessões encerradas).`,
    );
    await load(query, statusFilter);
  }

  const summary = data?.summary;
  const users = data?.users ?? [];

  return (
    <section className="pn-section" aria-label="Moderação e métricas de usuários">
      <div className="pn-page-head">
        <div>
          <h1 className="tic-h1">Usuários</h1>
          <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
            Contas cadastradas, verificação de e-mail, uso das ferramentas e moderação de acesso.
          </p>
        </div>
      </div>

      <div className="pn-stats-grid" aria-label="Resumo de contas">
        <div className="pn-stat">
          <p className="pn-stat__value">{summary?.totalUsers ?? 0}</p>
          <p className="pn-stat__label">Total de contas</p>
        </div>
        <div className="pn-stat">
          <p className="pn-stat__value">{summary?.verifiedUsers ?? 0}</p>
          <p className="pn-stat__label">E-mails verificados</p>
        </div>
        <div className="pn-stat">
          <p className="pn-stat__value">{summary?.newUsers7d ?? 0}</p>
          <p className="pn-stat__label">Novas nos últimos 7 dias</p>
        </div>
        <div className="pn-stat">
          <p className="pn-stat__value">{summary?.blockedUsers ?? 0}</p>
          <p className="pn-stat__label">Bloqueadas</p>
        </div>
      </div>

      <div className="pn-users-toolbar">
        <form
          className="pn-users-search"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSearch();
          }}
        >
          <Field
            id="pn-users-query"
            label="Buscar por nome ou e-mail"
            type="search"
            value={query}
            placeholder="ex.: maria@exemplo.com"
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="tic-btn tic-btn--secondary">
            Buscar
          </button>
        </form>

        <div className="pn-subtabs" role="group" aria-label="Filtrar por status">
          {STATUS_FILTERS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="pn-subtab"
              aria-pressed={statusFilter === id}
              onClick={() => void handleFilterChange(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="pn-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="pn-status" role="status">
          {notice}
        </p>
      )}

      {loading ? (
        <p className="tic-premise" aria-live="polite">
          Carregando usuários...
        </p>
      ) : users.length === 0 ? (
        <p className="tic-premise">Nenhuma conta encontrada para este filtro.</p>
      ) : (
        <table className="pn-table">
          <thead>
            <tr>
              <th>Conta</th>
              <th>Status</th>
              <th>Uso</th>
              <th>Datas</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === currentAdminId;
              const isOtherOwner = u.admin_role === 'owner' && !isSelf;
              const canBlock = isOwner && !isSelf && !isOtherOwner && u.status === 'active';
              const canUnblock = isOwner && u.status === 'blocked';
              const hasMfpLicense = (u.active_entitlements ?? []).includes('myfitpenpal');
              const isBlockingThis = blockingUserId === u.id;

              return (
                <tr key={u.id}>
                  <td data-label="Conta">
                    <div className="pn-user-cell">
                      <strong>{u.display_name}</strong>
                      <span className="tic-premise">{u.email}</span>
                      {u.admin_role && <span className="pn-badge">{u.admin_role}</span>}
                    </div>
                  </td>
                  <td data-label="Status">
                    <div className="pn-user-cell">
                      {u.status === 'blocked' ? (
                        <span className="pn-badge pn-badge--danger">Bloqueado</span>
                      ) : (
                        <span className="pn-badge">Ativo</span>
                      )}
                      <span className="tic-premise">
                        {u.email_verified ? 'E-mail verificado' : 'Pendente de OTP'}
                      </span>
                      {u.blocked_reason && (
                        <span className="tic-premise">Motivo: {u.blocked_reason}</span>
                      )}
                    </div>
                  </td>
                  <td data-label="Uso">
                    <div className="pn-user-cell">
                      <span>{u.active_sessions_count} sessões ativas</span>
                      <span className="tic-premise">
                        {u.saved_activities_count} atividades salvas
                      </span>
                      {u.active_products.length > 0 && (
                        <span className="tic-premise">Apps: {u.active_products.join(', ')}</span>
                      )}
                      {hasMfpLicense && <span className="pn-badge">MyFitPenPal</span>}
                    </div>
                  </td>
                  <td data-label="Datas">
                    <div className="pn-user-cell">
                      <span className="tic-premise">Cadastro: {formatDatePtBr(u.created_at)}</span>
                      <span className="tic-premise">
                        Último acesso: {formatDatePtBr(u.last_login_at)}
                      </span>
                    </div>
                  </td>
                  <td data-label="Ações">
                    {!isOwner ? (
                      <span className="tic-premise">Somente leitura</span>
                    ) : isBlockingThis ? (
                      <div className="pn-block-form">
                        <Field
                          id={`block-reason-${u.id}`}
                          label="Motivo do bloqueio (opcional)"
                          type="text"
                          value={blockReason}
                          maxLength={500}
                          onChange={(e) => setBlockReason(e.target.value)}
                        />
                        <div className="pn-actions">
                          <button
                            type="button"
                            className="tic-btn tic-btn--primary"
                            disabled={busyId === u.id}
                            onClick={() => void handleConfirmBlock(u)}
                          >
                            Confirmar bloqueio
                          </button>
                          <button
                            type="button"
                            className="tic-btn tic-btn--secondary"
                            onClick={() => {
                              setBlockingUserId(null);
                              setBlockReason('');
                            }}
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pn-actions">
                        {canBlock && (
                          <button
                            type="button"
                            className="tic-btn tic-btn--secondary"
                            disabled={busyId === u.id}
                            onClick={() => {
                              setBlockingUserId(u.id);
                              setBlockReason('');
                            }}
                          >
                            Bloquear
                          </button>
                        )}
                        {canUnblock && (
                          <button
                            type="button"
                            className="tic-btn tic-btn--primary"
                            disabled={busyId === u.id}
                            onClick={() => void handleUnblock(u)}
                          >
                            Desbloquear
                          </button>
                        )}
                        {u.active_sessions_count > 0 && !isSelf && (
                          <button
                            type="button"
                            className="tic-btn tic-btn--secondary"
                            disabled={busyId === u.id}
                            onClick={() => void handleRevokeSessions(u)}
                          >
                            Encerrar sessões
                          </button>
                        )}
                        {hasMfpLicense ? (
                          <button
                            type="button"
                            className="tic-btn tic-btn--secondary"
                            disabled={busyId === u.id}
                            onClick={() => void handleRevokeMfp(u)}
                          >
                            Revogar MyFitPenPal
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="tic-btn tic-btn--secondary"
                            disabled={busyId === u.id}
                            onClick={() => void handleGrantMfp(u)}
                          >
                            Liberar MyFitPenPal
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
