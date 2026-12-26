import { useEffect, useState } from 'react';
import { PANEL_VISIBLE_PRODUCTS } from '@7venbox/auth-core';
import type { AdminRole } from '@7venbox/editorial-core';
import { AllowedIcon, Field, type AllowedIconName } from '@7venbox/ui';
import {
  blockAdminUser,
  fetchAdminUsers,
  grantAdminEntitlement,
  revokeAdminEntitlement,
  revokeAdminUserSessions,
  unblockAdminUser,
  type AdminUserEntitlementDetail,
  type AdminUserRecord,
  type UsersListResponse,
} from '../lib/adminApi.ts';

const STATUS_FILTERS: readonly (readonly [string, string])[] = [
  ['all', 'Todos'],
  ['active', 'Ativos'],
  ['blocked', 'Bloqueados'],
  ['unverified', 'Não verificados'],
];

function computeInitials(displayName: string, email: string): string {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0]) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const local = email.split('@')[0]?.trim() ?? '';
  return (local.slice(0, 2) || 'SN').toUpperCase();
}

function formatDateTimePtBr(iso: string | null): string {
  if (!iso) return 'Nunca';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(parsed);
}

function formatDatePtBr(iso: string | null): string {
  if (!iso) return 'N/D';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(parsed);
}

function getEntitlementDetail(
  user: AdminUserRecord,
  productId: string,
): AdminUserEntitlementDetail | undefined {
  return (user.entitlements_detail ?? []).find((item) => item.product_id === productId);
}

function isEntitlementActive(detail: AdminUserEntitlementDetail | undefined): boolean {
  if (!detail || detail.status !== 'active') return false;
  if (!detail.expires_at) return true;
  return Date.parse(detail.expires_at) > Date.now();
}

function productIconName(icon: string): AllowedIconName {
  if (icon === 'dumbbell') return 'Dumbbell';
  if (icon === 'link') return 'Link2';
  if (icon === 'flag') return 'Flag';
  return 'CalendarClock';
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

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [draftEntitlements, setDraftEntitlements] = useState<Record<string, boolean>>({});
  const [licenseDays, setLicenseDays] = useState<string>('365');
  const [showBlockForm, setShowBlockForm] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  async function load(q = query, st = statusFilter): Promise<UsersListResponse | null> {
    setLoading(true);
    setError(null);
    const res = await fetchAdminUsers({ q: q.trim(), status: st, limit: 50, offset: 0 });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return null;
    }
    setData(res.data);
    return res.data;
  }

  useEffect(() => {
    void load('', 'all');
  }, []);

  const selectedUser = data?.users.find((u) => u.id === selectedUserId) ?? null;

  function openUserModal(user: AdminUserRecord): void {
    const initialDraft: Record<string, boolean> = {};
    for (const product of PANEL_VISIBLE_PRODUCTS) {
      if (product.supportsEntitlement) {
        const detail = getEntitlementDetail(user, product.id);
        initialDraft[product.id] =
          isEntitlementActive(detail) || (user.active_entitlements ?? []).includes(product.id);
      }
    }
    setDraftEntitlements(initialDraft);
    setLicenseDays('365');
    setShowBlockForm(false);
    setBlockReason('');
    setModalError(null);
    setSelectedUserId(user.id);
  }

  function closeModal(): void {
    if (modalBusy) return;
    setSelectedUserId(null);
    setShowBlockForm(false);
    setModalError(null);
  }

  useEffect(() => {
    if (!selectedUser) return;
    function onKeyDown(ev: KeyboardEvent): void {
      if (ev.key === 'Escape') {
        closeModal();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedUser, modalBusy]);

  async function handleFilterChange(nextStatus: string): Promise<void> {
    setStatusFilter(nextStatus);
    setNotice(null);
    await load(query, nextStatus);
  }

  async function handleSaveModalChanges(): Promise<void> {
    if (!selectedUser || !isOwner) {
      closeModal();
      return;
    }
    setModalBusy(true);
    setModalError(null);
    const expiresInDays = licenseDays === 'never' ? null : Number(licenseDays);

    for (const product of PANEL_VISIBLE_PRODUCTS) {
      if (!product.supportsEntitlement) continue;
      const detail = getEntitlementDetail(selectedUser, product.id);
      const currentlyActive =
        isEntitlementActive(detail) ||
        (selectedUser.active_entitlements ?? []).includes(product.id);
      const nextActive = Boolean(draftEntitlements[product.id]);

      if (nextActive && !currentlyActive) {
        const res = await grantAdminEntitlement(selectedUser.id, product.id, expiresInDays);
        if (!res.ok) {
          setModalBusy(false);
          setModalError(res.error);
          return;
        }
      } else if (!nextActive && currentlyActive) {
        const res = await revokeAdminEntitlement(selectedUser.id, product.id);
        if (!res.ok) {
          setModalBusy(false);
          setModalError(res.error);
          return;
        }
      }
    }

    setModalBusy(false);
    setNotice(`Alterações salvas para ${selectedUser.email}.`);
    setSelectedUserId(null);
    await load(query, statusFilter);
  }

  async function handleConfirmBlock(): Promise<void> {
    if (!selectedUser) return;
    setModalBusy(true);
    setModalError(null);
    const res = await blockAdminUser(selectedUser.id, blockReason.trim());
    setModalBusy(false);
    if (!res.ok) {
      setModalError(res.error);
      return;
    }
    setShowBlockForm(false);
    setBlockReason('');
    setNotice(
      `Conta ${selectedUser.email} bloqueada (${res.data.revokedSessions} sessões encerradas).`,
    );
    await load(query, statusFilter);
  }

  async function handleUnblock(): Promise<void> {
    if (!selectedUser) return;
    setModalBusy(true);
    setModalError(null);
    const res = await unblockAdminUser(selectedUser.id);
    setModalBusy(false);
    if (!res.ok) {
      setModalError(res.error);
      return;
    }
    setNotice(`Conta ${selectedUser.email} desbloqueada.`);
    await load(query, statusFilter);
  }

  async function handleRevokeSessions(): Promise<void> {
    if (!selectedUser) return;
    setModalBusy(true);
    setModalError(null);
    const res = await revokeAdminUserSessions(selectedUser.id);
    setModalBusy(false);
    if (!res.ok) {
      setModalError(res.error);
      return;
    }
    setNotice(`${res.data.revokedSessions} sessões encerradas para ${selectedUser.email}.`);
    await load(query, statusFilter);
  }

  const summary = data?.summary;
  const users = data?.users ?? [];

  const hasPendingEntitlementChanges = selectedUser
    ? PANEL_VISIBLE_PRODUCTS.some((product) => {
        if (!product.supportsEntitlement) return false;
        const detail = getEntitlementDetail(selectedUser, product.id);
        const currentlyActive =
          isEntitlementActive(detail) ||
          (selectedUser.active_entitlements ?? []).includes(product.id);
        return Boolean(draftEntitlements[product.id]) !== currentlyActive;
      })
    : false;

  const showValidityPicker = selectedUser
    ? PANEL_VISIBLE_PRODUCTS.some((product) => {
        if (!product.supportsEntitlement) return false;
        const detail = getEntitlementDetail(selectedUser, product.id);
        const currentlyActive =
          isEntitlementActive(detail) ||
          (selectedUser.active_entitlements ?? []).includes(product.id);
        return Boolean(draftEntitlements[product.id]) && !currentlyActive;
      })
    : false;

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

      <div className="pn-kpi-grid" aria-label="Resumo de contas">
        <div className="pn-kpi">
          <p className="pn-kpi__value">{summary?.totalUsers ?? 0}</p>
          <p className="pn-kpi__label">Total de contas</p>
        </div>
        <div className="pn-kpi">
          <p className="pn-kpi__value">{summary?.verifiedUsers ?? 0}</p>
          <p className="pn-kpi__label">E-mails verificados</p>
        </div>
        <div className="pn-kpi">
          <p className="pn-kpi__value">{summary?.newUsers7d ?? 0}</p>
          <p className="pn-kpi__label">Novos nos últimos 7 dias</p>
        </div>
        <div className="pn-kpi">
          <p className="pn-kpi__value">{summary?.blockedUsers ?? 0}</p>
          <p className="pn-kpi__label">Bloqueadas</p>
        </div>
      </div>

      <div className="pn-toolbar">
        <div className="pn-pills" role="group" aria-label="Filtrar por status">
          {STATUS_FILTERS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="pn-pill"
              aria-pressed={statusFilter === id}
              onClick={() => void handleFilterChange(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          className="pn-search"
          onSubmit={(e) => {
            e.preventDefault();
            setNotice(null);
            void load(query, statusFilter);
          }}
        >
          <AllowedIcon name="Search" size={16} className="pn-search__icon" />
          <input
            id="pn-users-query"
            className="pn-search__input"
            type="search"
            aria-label="Buscar por nome ou e-mail"
            placeholder="Buscar por nome ou e-mail..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>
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
        <div className="pn-card">
          <p className="tic-premise">Nenhuma conta encontrada para este filtro.</p>
        </div>
      ) : (
        <div className="pn-table-card">
          <table className="pn-table">
            <thead>
              <tr>
                <th>Conta</th>
                <th>Status</th>
                <th>Último acesso</th>
                <th className="pn-col-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const initials = computeInitials(u.display_name, u.email);
                const statusBadge =
                  u.status === 'blocked' ? (
                    <span className="pn-badge pn-badge--danger">Bloqueado</span>
                  ) : !u.email_verified ? (
                    <span className="pn-badge pn-badge--warn">Não verificado</span>
                  ) : (
                    <span className="pn-badge pn-badge--success">Ativo</span>
                  );

                return (
                  <tr key={u.id}>
                    <td data-label="Conta">
                      <div className="pn-user-row">
                        <div className="pn-avatar" aria-hidden="true">
                          {initials}
                        </div>
                        <div className="pn-user-cell">
                          <div className="pn-user-meta__row">
                            <strong>{u.display_name}</strong>
                            {u.admin_role && (
                              <span className="pn-badge pn-badge--upper">{u.admin_role}</span>
                            )}
                          </div>
                          <span className="tic-premise">{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Status">{statusBadge}</td>
                    <td data-label="Último acesso">
                      <span className="tic-premise">{formatDateTimePtBr(u.last_login_at)}</span>
                    </td>
                    <td data-label="Ações" className="pn-col-right">
                      <button
                        type="button"
                        className="pn-btn-outline"
                        onClick={() => openUserModal(u)}
                      >
                        <AllowedIcon name="Eye" size={16} />
                        <span>Detalhes</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedUser && (
        <div
          className="pn-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            className="pn-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pn-user-modal-title"
          >
            <div className="pn-modal__head">
              <h2 id="pn-user-modal-title" className="tic-h2">
                Detalhes do Usuário
              </h2>
              <button
                type="button"
                className="pn-icon-btn"
                aria-label="Fechar detalhes"
                onClick={closeModal}
              >
                <AllowedIcon name="X" size={18} />
              </button>
            </div>

            <div className="pn-modal__body">
              <div className="pn-modal-identity">
                <div className="pn-avatar pn-avatar--lg" aria-hidden="true">
                  {computeInitials(selectedUser.display_name, selectedUser.email)}
                </div>
                <div className="pn-user-cell">
                  <strong className="pn-modal-identity__name">{selectedUser.display_name}</strong>
                  <div className="pn-user-meta__row">
                    <span className="tic-premise">{selectedUser.email}</span>
                    {selectedUser.status === 'blocked' ? (
                      <span className="pn-badge pn-badge--danger">Bloqueado</span>
                    ) : (
                      <span className="pn-badge pn-badge--success">Ativo</span>
                    )}
                    {selectedUser.email_verified ? (
                      <span className="pn-badge pn-badge--success">
                        <AllowedIcon name="CheckCircle2" size={13} />
                        <span>E-mail verificado</span>
                      </span>
                    ) : (
                      <span className="pn-badge pn-badge--warn">Pendente de OTP</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pn-modal-stats">
                <div>
                  <span className="pn-modal-stats__label">Cadastro</span>
                  <strong>{formatDatePtBr(selectedUser.created_at)}</strong>
                </div>
                <div>
                  <span className="pn-modal-stats__label">Último acesso</span>
                  <strong>{formatDateTimePtBr(selectedUser.last_login_at)}</strong>
                </div>
                <div>
                  <span className="pn-modal-stats__label">Sessões / Atividades</span>
                  <strong>
                    {selectedUser.active_sessions_count} ativa(s) ·{' '}
                    {selectedUser.saved_activities_count} salva(s)
                  </strong>
                </div>
              </div>

              <div className="pn-modal-section">
                <div>
                  <h3 className="tic-h3">Acesso aos Aplicativos</h3>
                  <p className="tic-premise">Gerencie quais produtos esta conta pode acessar.</p>
                </div>

                <div className="pn-app-list">
                  <div className="pn-app-row">
                    <div className="pn-app-row__left">
                      <span className="pn-app-row__icon">
                        <AllowedIcon name="Home" size={18} />
                      </span>
                      <div className="pn-user-cell">
                        <strong>Hub / Account</strong>
                        <span className="tic-premise">Acesso padrão</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked="true"
                      aria-label="Acesso ao Hub e Account"
                      className="pn-switch pn-switch--on"
                      disabled
                    >
                      <span className="pn-switch__thumb" />
                    </button>
                  </div>

                  {PANEL_VISIBLE_PRODUCTS.map((product) => {
                    const isPaid = product.supportsEntitlement;
                    const detail = getEntitlementDetail(selectedUser, product.id);
                    const isChecked = isPaid
                      ? Boolean(draftEntitlements[product.id])
                      : product.status === 'active';

                    let subtitle = 'Em breve';
                    if (isPaid) {
                      if (detail && isEntitlementActive(detail)) {
                        const origin = detail.provider === 'kiwify' ? 'Kiwify' : 'Manual';
                        const exp = detail.expires_at
                          ? `até ${formatDatePtBr(detail.expires_at)}`
                          : 'sem expiração';
                        subtitle = `Ativo (${origin} · ${exp})`;
                      } else if (draftEntitlements[product.id]) {
                        subtitle = 'Será liberado ao salvar';
                      } else {
                        subtitle = 'Liberação manual / Kiwify';
                      }
                    } else if (product.status === 'active') {
                      subtitle = 'Gratuito / Ativo';
                    }

                    const disabled = !isPaid || !isOwner || modalBusy;

                    return (
                      <div className="pn-app-row" key={product.id}>
                        <div className="pn-app-row__left">
                          <span className="pn-app-row__icon">
                            <AllowedIcon name={productIconName(product.icon)} size={18} />
                          </span>
                          <div className="pn-user-cell">
                            <strong>{product.name}</strong>
                            <span className="tic-premise">{subtitle}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isChecked}
                          aria-label={`Acesso ao ${product.name}`}
                          className={isChecked ? 'pn-switch pn-switch--on' : 'pn-switch'}
                          disabled={disabled}
                          onClick={() =>
                            setDraftEntitlements((prev) => ({
                              ...prev,
                              [product.id]: !prev[product.id],
                            }))
                          }
                        >
                          <span className="pn-switch__thumb" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {showValidityPicker && (
                  <div className="pn-validity-row">
                    <label className="tic-field__label" htmlFor="pn-license-days">
                      Validade da liberação manual
                    </label>
                    <select
                      id="pn-license-days"
                      className="tic-select"
                      value={licenseDays}
                      onChange={(e) => setLicenseDays(e.target.value)}
                    >
                      <option value="365">365 dias (1 ano)</option>
                      <option value="30">30 dias</option>
                      <option value="never">Sem expiração (cortesia / owner)</option>
                    </select>
                  </div>
                )}
              </div>

              {isOwner && (
                <div className="pn-modal-section">
                  <h3 className="tic-h3">Segurança e Moderação</h3>
                  {showBlockForm ? (
                    <div className="pn-block-form">
                      <Field
                        id="pn-modal-block-reason"
                        label="Motivo do bloqueio (opcional)"
                        type="text"
                        value={blockReason}
                        maxLength={500}
                        onChange={(e) => setBlockReason(e.target.value)}
                      />
                      <div className="pn-actions">
                        <button
                          type="button"
                          className="pn-btn-danger"
                          disabled={modalBusy}
                          onClick={() => void handleConfirmBlock()}
                        >
                          Confirmar bloqueio
                        </button>
                        <button
                          type="button"
                          className="pn-btn-outline"
                          disabled={modalBusy}
                          onClick={() => {
                            setShowBlockForm(false);
                            setBlockReason('');
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pn-mod-grid">
                      <button
                        type="button"
                        className="pn-btn-outline"
                        disabled={
                          modalBusy ||
                          selectedUser.active_sessions_count === 0 ||
                          selectedUser.id === currentAdminId
                        }
                        onClick={() => void handleRevokeSessions()}
                      >
                        <AllowedIcon name="LogOut" size={16} />
                        <span>Encerrar sessões ({selectedUser.active_sessions_count})</span>
                      </button>

                      {selectedUser.status === 'blocked' ? (
                        <button
                          type="button"
                          className="tic-btn tic-btn--primary"
                          disabled={modalBusy}
                          onClick={() => void handleUnblock()}
                        >
                          Desbloquear conta
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="pn-btn-danger"
                          disabled={
                            modalBusy ||
                            selectedUser.id === currentAdminId ||
                            selectedUser.admin_role === 'owner'
                          }
                          onClick={() => setShowBlockForm(true)}
                        >
                          <AllowedIcon name="Ban" size={16} />
                          <span>Bloquear conta</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {modalError && (
                <p className="pn-error" role="alert">
                  {modalError}
                </p>
              )}
            </div>

            <div className="pn-modal__foot">
              <button
                type="button"
                className="pn-btn-outline"
                disabled={modalBusy}
                onClick={closeModal}
              >
                Fechar
              </button>
              <button
                type="button"
                className="tic-btn tic-btn--primary"
                disabled={modalBusy || (!hasPendingEntitlementChanges && !isOwner)}
                onClick={() => void handleSaveModalChanges()}
              >
                {modalBusy ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
