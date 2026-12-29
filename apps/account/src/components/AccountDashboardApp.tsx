import { useEffect, useState, type FormEvent } from 'react';
import { PRODUCT_NAMES } from '@7venbox/auth-core';
import { AllowedIcon, Field, type AllowedIconName } from '@7venbox/ui';
import {
  fetchDownloads,
  fetchEntitlements,
  fetchIntegrations,
  fetchSession,
  grantIntegration,
  isApiAutoProbeEnabled,
  logoutAccount,
  logoutAllSessions,
  revokeIntegration,
  updateProfile,
  type AccountDownloadItem,
  type AccountEntitlementItem,
  type AccountUser,
  type IntegrationCatalogItem,
  type IntegrationGrantItem,
} from '../lib/api.ts';

type AccountSectionId = 'overview' | 'apps' | 'profile' | 'security' | 'billing';

const NAV_ITEMS: readonly {
  readonly id: AccountSectionId;
  readonly label: string;
  readonly icon: AllowedIconName;
}[] = [
  { id: 'overview', label: 'Visão Geral', icon: 'Home' },
  { id: 'apps', label: 'Meus Aplicativos', icon: 'LayoutGrid' },
  { id: 'profile', label: 'Dados Pessoais', icon: 'User' },
  { id: 'security', label: 'Segurança e Login', icon: 'Lock' },
  { id: 'billing', label: 'Assinaturas', icon: 'CreditCard' },
];

export function computeInitials(displayName: string, email: string): string {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length >= 2) {
    const first = parts[0]?.[0] ?? '';
    const last = parts[parts.length - 1]?.[0] ?? '';
    return `${first}${last}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0]) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const localPart = email.split('@')[0]?.trim() ?? '';
  if (localPart.length > 0) {
    return localPart.slice(0, 2).toUpperCase();
  }
  return 'SN';
}

function SatorEmeraldMark() {
  return (
    <svg className="acc-mark" aria-hidden="true" viewBox="0 0 49 49">
      <rect x="20" y="0" width="9" height="9" fill="#176B58" />
      <rect x="20" y="10" width="9" height="9" fill="#176B58" />
      <rect x="0" y="20" width="9" height="9" fill="#176B58" />
      <rect x="10" y="20" width="9" height="9" fill="#176B58" />
      <rect x="20" y="20" width="9" height="9" fill="#0D4438" />
      <rect x="30" y="20" width="9" height="9" fill="#176B58" />
      <rect x="40" y="20" width="9" height="9" fill="#176B58" />
      <rect x="20" y="30" width="9" height="9" fill="#176B58" />
      <rect x="20" y="40" width="9" height="9" fill="#176B58" />
    </svg>
  );
}

export function AccountDashboardApp() {
  const ticUrl = import.meta.env.PUBLIC_TIC_URL ?? 'https://tic.satortenet.com';
  const festiUrl = import.meta.env.PUBLIC_FESTI_URL ?? 'https://festi.satortenet.com';
  const likifyUrl = import.meta.env.PUBLIC_LIKIFY_URL ?? 'https://likify.satortenet.com';
  const hubUrl = import.meta.env.PUBLIC_HUB_URL ?? 'https://satortenet.com';
  const myfitpenpalUrl =
    import.meta.env.PUBLIC_MYFITPENPAL_URL ?? 'https://myfitpenpal.satortenet.com';

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [section, setSection] = useState<AccountSectionId>('overview');
  const [displayName, setDisplayName] = useState('');
  const [catalog, setCatalog] = useState<readonly IntegrationCatalogItem[]>([]);
  const [grants, setGrants] = useState<readonly IntegrationGrantItem[]>([]);
  const [entitlements, setEntitlements] = useState<readonly AccountEntitlementItem[]>([]);
  const [downloads, setDownloads] = useState<readonly AccountDownloadItem[]>([]);
  const [ticIntegrationsOpen, setTicIntegrationsOpen] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  async function refreshIntegrationsOnly(): Promise<void> {
    const intRes = await fetchIntegrations();
    if (intRes.ok) {
      setCatalog(intRes.data.catalog);
      setGrants(intRes.data.grants);
    }
  }

  async function loadAll(): Promise<void> {
    setLoading(true);
    const sessionRes = await fetchSession();
    if (!sessionRes.ok || !sessionRes.data.authenticated || !sessionRes.data.user) {
      setUser(null);
      setLoading(false);
      return;
    }
    setUser(sessionRes.data.user);
    setDisplayName(sessionRes.data.user.displayName);
    const [, entRes, dlRes] = await Promise.all([
      refreshIntegrationsOnly(),
      fetchEntitlements(),
      fetchDownloads(),
    ]);
    if (entRes.ok) {
      setEntitlements(entRes.data.entitlements);
    }
    if (dlRes.ok) {
      setDownloads(dlRes.data.downloads);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (!isApiAutoProbeEnabled()) {
      setLoading(false);
      return;
    }
    void loadAll();
  }, []);

  function openProfileEditor(): void {
    setStatus(null);
    setSection('profile');
    window.requestAnimationFrame(() => {
      document.getElementById('acc-profile-name')?.focus();
    });
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmed = displayName.trim();
    if (trimmed.length < 1 || trimmed.length > 120) {
      setStatus({ kind: 'err', text: 'Informe um nome entre 1 e 120 caracteres.' });
      return;
    }
    setSavingProfile(true);
    setStatus(null);
    const res = await updateProfile(trimmed);
    setSavingProfile(false);
    if (!res.ok) {
      setStatus({ kind: 'err', text: res.error });
      return;
    }
    setUser(res.data.user);
    setDisplayName(res.data.user.displayName);
    setStatus({ kind: 'ok', text: 'Perfil atualizado.' });
  }

  async function handleToggleIntegration(item: IntegrationCatalogItem): Promise<void> {
    const key = `${item.sourceProduct}-${item.targetProduct}`;
    const activeGrant = grants.find(
      (g) => g.source_product === item.sourceProduct && g.target_product === item.targetProduct,
    );
    setBusyKey(key);
    setStatus(null);

    const res = activeGrant
      ? await revokeIntegration(activeGrant.id)
      : await grantIntegration(item.sourceProduct, item.targetProduct);

    setBusyKey(null);
    if (!res.ok) {
      setStatus({ kind: 'err', text: res.error });
      return;
    }
    setStatus({
      kind: 'ok',
      text: activeGrant ? 'Integração desativada.' : 'Integração ativada.',
    });
    await refreshIntegrationsOnly();
  }

  async function handleLogout(): Promise<void> {
    setLoggingOut(true);
    await logoutAccount();
    window.location.href = '/entrar';
  }

  async function handleLogoutAll(): Promise<void> {
    setLoggingOut(true);
    await logoutAllSessions();
    window.location.href = '/entrar';
  }

  const header = (
    <header className="acc-header">
      <div className="acc-header__inner acc-header__inner--wide">
        <a className="acc-brand" href="/" aria-label="satortenet account, início">
          <SatorEmeraldMark />
          <span>
            satortenet<span className="acc-brand__sub"> account</span>
          </span>
        </a>
        <div className="acc-header__actions">
          <a className="acc-nav__portal" href={hubUrl}>
            <AllowedIcon name="ArrowLeft" size={16} />
            <span>Voltar ao portal</span>
          </a>
          {user && (
            <button
              type="button"
              className="acc-header__logout"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
            >
              <AllowedIcon name="LogOut" size={16} />
              <span>{loggingOut ? 'Saindo...' : 'Sair'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );

  const footer = (
    <footer className="acc-footer">
      <div className="acc-footer__inner acc-footer__inner--wide">
        <p>satortenet account · Identidade única e acesso seguro</p>
        <div className="acc-footer__links">
          <a href={`${hubUrl}/privacidade`}>Privacidade</a>
          <a href={`${hubUrl}/termos`}>Termos</a>
          <a href={`${hubUrl}/contato`}>Contato</a>
        </div>
      </div>
    </footer>
  );

  if (loading) {
    return (
      <>
        {header}
        <main id="main-content" className="acc-main" tabIndex={-1} aria-busy="true">
          <p className="acc-sub">Carregando sua conta...</p>
        </main>
        {footer}
      </>
    );
  }

  if (!user) {
    return (
      <>
        {header}
        <main id="main-content" className="acc-main" tabIndex={-1}>
          <section className="acc-auth-shell" aria-labelledby="acc-guest-title">
            <h1 id="acc-guest-title" className="acc-h1">
              Sua conta satortenet
            </h1>
            <p className="acc-sub">
              Entre para gerenciar seu perfil, seus aplicativos, permissões de integração e
              segurança da conta.
            </p>
            <div className="acc-actions-row">
              <a className="acc-btn acc-btn--primary" href="/entrar">
                Entrar
              </a>
              <a className="acc-btn acc-btn--secondary" href="/criar-conta">
                Criar conta
              </a>
            </div>
            <a className="acc-link" href="/recuperar-senha">
              Esqueci minha senha
            </a>
          </section>
        </main>
        {footer}
      </>
    );
  }

  const ticIntegrations = catalog.filter((item) => item.sourceProduct === 'tic');
  const avatarInitials = computeInitials(user.displayName, user.email);
  const previewInitials = computeInitials(displayName || user.displayName, user.email);
  const mfpEntitlement = entitlements.find((item) => item.product_id === 'myfitpenpal');
  const hasActiveMfp = Boolean(
    mfpEntitlement &&
    mfpEntitlement.status === 'active' &&
    (!mfpEntitlement.expires_at || Date.parse(mfpEntitlement.expires_at) > Date.now()),
  );

  function formatDatePtBr(iso: string | null): string {
    if (!iso) return 'Sem expiração';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(d);
  }

  function entitlementBadgeLabel(statusValue: AccountEntitlementItem['status']): {
    readonly text: string;
    readonly cls: string;
  } {
    if (statusValue === 'active') return { text: 'Ativo', cls: 'acc-badge acc-badge--active' };
    if (statusValue === 'past_due')
      return { text: 'Pagamento pendente', cls: 'acc-badge acc-badge--soon' };
    if (statusValue === 'expired') return { text: 'Expirado', cls: 'acc-badge acc-badge--soon' };
    return { text: 'Revogado', cls: 'acc-badge acc-badge--soon' };
  }

  function renderAppsGrid(showPlugToggle: boolean) {
    return (
      <div className="acc-apps-grid">
        <article className="acc-app-card" aria-labelledby="app-tic-title">
          <div className="acc-app-card__top">
            <span className="acc-icon-box">
              <AllowedIcon name="CalendarClock" size={20} />
            </span>
            <div className="acc-app-card__meta">
              <span className="acc-badge acc-badge--active">Ativo</span>
              {showPlugToggle && ticIntegrations.length > 0 && (
                <button
                  type="button"
                  className={
                    ticIntegrationsOpen ? 'acc-plug-btn acc-plug-btn--active' : 'acc-plug-btn'
                  }
                  aria-label="Integrações do Tic"
                  aria-expanded={ticIntegrationsOpen}
                  aria-controls="tic-integrations-panel"
                  onClick={() => setTicIntegrationsOpen((prev) => !prev)}
                >
                  <AllowedIcon name="Plug" size={16} />
                </button>
              )}
            </div>
          </div>
          <div className="acc-app-card__body">
            <h3 id="app-tic-title" className="acc-app-card__title">
              Tic
            </h3>
            <p className="acc-app-card__desc">Horas, dias úteis, prazos, capacidade e escalas.</p>
          </div>
          <a className="acc-btn acc-btn--primary acc-app-card__cta" href={ticUrl}>
            <span>Abrir Tic</span>
            <AllowedIcon name="ExternalLink" size={15} />
          </a>
        </article>

        <article className="acc-app-card" aria-labelledby="app-festi-title">
          <div className="acc-app-card__top">
            <span className="acc-icon-box">
              <AllowedIcon name="Flag" size={20} />
            </span>
            <span className="acc-badge acc-badge--active">Ativo</span>
          </div>
          <div className="acc-app-card__body">
            <h3 id="app-festi-title" className="acc-app-card__title">
              Festi
            </h3>
            <p className="acc-app-card__desc">
              Planeje festas e eventos: calculadora, lista de compras, convites e recepção QR.
            </p>
          </div>
          <a className="acc-btn acc-btn--primary acc-app-card__cta" href={festiUrl}>
            <span>Abrir Festi</span>
            <AllowedIcon name="ExternalLink" size={15} />
          </a>
        </article>

        <article className="acc-app-card" aria-labelledby="app-likify-title">
          <div className="acc-app-card__top">
            <span className="acc-icon-box">
              <AllowedIcon name="Link2" size={20} />
            </span>
            <span className="acc-badge acc-badge--active">Ativo</span>
          </div>
          <div className="acc-app-card__body">
            <h3 id="app-likify-title" className="acc-app-card__title">
              Likify
            </h3>
            <p className="acc-app-card__desc">
              QR Codes estáticos e dinâmicos, links para WhatsApp, cartões digitais e link na bio.
            </p>
          </div>
          <a className="acc-btn acc-btn--primary acc-app-card__cta" href={likifyUrl}>
            <span>Abrir Likify</span>
            <AllowedIcon name="ExternalLink" size={15} />
          </a>
        </article>

        <article className="acc-app-card" aria-labelledby="app-hub-title">
          <div className="acc-app-card__top">
            <span className="acc-icon-box">
              <AllowedIcon name="Compass" size={20} />
            </span>
            <span className="acc-badge acc-badge--free">Gratuito</span>
          </div>
          <div className="acc-app-card__body">
            <h3 id="app-hub-title" className="acc-app-card__title">
              Portal satortenet
            </h3>
            <p className="acc-app-card__desc">Catálogo completo de ferramentas e lançamentos.</p>
          </div>
          <a className="acc-btn acc-btn--secondary acc-app-card__cta" href={hubUrl}>
            <span>Abrir Portal</span>
            <AllowedIcon name="ExternalLink" size={15} />
          </a>
        </article>

        <article
          className={hasActiveMfp ? 'acc-app-card' : 'acc-app-card acc-app-card--muted'}
          aria-labelledby="app-mfp-title"
        >
          <div className="acc-app-card__top">
            <span className={hasActiveMfp ? 'acc-icon-box' : 'acc-icon-box acc-icon-box--muted'}>
              <AllowedIcon name="Dumbbell" size={20} />
            </span>
            <div className="acc-app-card__meta">
              {hasActiveMfp ? (
                <span className="acc-badge acc-badge--active">Ativo</span>
              ) : (
                <span className="acc-badge acc-badge--soon">Licença paga</span>
              )}
              <span className="acc-plug-btn acc-plug-btn--disabled" aria-hidden="true">
                <AllowedIcon name="Plug" size={16} />
              </span>
            </div>
          </div>
          <div className="acc-app-card__body">
            <h3 id="app-mfp-title" className="acc-app-card__title">
              MyFitPenPal
            </h3>
            <p className="acc-app-card__desc">
              {hasActiveMfp
                ? 'Acompanhamento nutricional e treinos. Sua licença está ativa.'
                : 'Acompanhamento nutricional e treinos. Exclusivo para compradores via Kiwify.'}
            </p>
          </div>
          <a
            className={
              hasActiveMfp
                ? 'acc-btn acc-btn--primary acc-app-card__cta'
                : 'acc-btn acc-btn--secondary acc-app-card__cta'
            }
            href={myfitpenpalUrl}
          >
            <span>{hasActiveMfp ? 'Abrir MyFitPenPal' : 'Acessar MyFitPenPal'}</span>
            <AllowedIcon name="ExternalLink" size={15} />
          </a>
        </article>
      </div>
    );
  }

  function renderIntegrationRow(item: IntegrationCatalogItem, targetOnlyLabel: boolean) {
    const key = `${item.sourceProduct}-${item.targetProduct}`;
    const activeGrant = grants.find(
      (g) => g.source_product === item.sourceProduct && g.target_product === item.targetProduct,
    );
    const isChecked = Boolean(activeGrant);
    const isBusy = busyKey === key;
    const sourceLabel = PRODUCT_NAMES[item.sourceProduct] ?? item.sourceProduct;
    const targetLabel = PRODUCT_NAMES[item.targetProduct] ?? item.targetProduct;
    const title = targetOnlyLabel ? targetLabel : `${sourceLabel} para ${targetLabel}`;

    return (
      <div className="acc-int-row" key={key}>
        <div className="acc-int-row__left">
          <span className="acc-int-row__icon">
            <AllowedIcon name="CalendarCheck" size={18} />
          </span>
          <div className="acc-int-row__text">
            <strong>{title}</strong>
            <span>{item.purpose}</span>
          </div>
        </div>
        <div className="acc-int-row__control">
          {item.available ? (
            <>
              <button
                type="button"
                role="switch"
                aria-checked={isChecked}
                aria-label={`Integração ${title}`}
                className={isChecked ? 'acc-switch acc-switch--on' : 'acc-switch'}
                disabled={isBusy}
                onClick={() => void handleToggleIntegration(item)}
              >
                <span className="acc-switch__thumb" />
              </button>
              <span
                className={isChecked ? 'acc-switch-label acc-switch-label--on' : 'acc-switch-label'}
              >
                {isChecked ? 'Ativado' : 'Desativado'}
              </span>
            </>
          ) : (
            <span className="acc-badge acc-badge--soon">Em breve</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {header}
      <div className="acc-shell">
        <aside className="acc-sidebar" aria-label="Menu da conta">
          <nav className="acc-sidebar__nav">
            {NAV_ITEMS.map((item) => {
              const isCurrent = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={
                    isCurrent ? 'acc-sidebar__btn acc-sidebar__btn--active' : 'acc-sidebar__btn'
                  }
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => {
                    setStatus(null);
                    setSection(item.id);
                  }}
                >
                  <AllowedIcon name={item.icon} size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main id="main-content" className="acc-content" tabIndex={-1}>
          {status && (
            <p
              className={status.kind === 'ok' ? 'acc-notice' : 'acc-alert'}
              role={status.kind === 'ok' ? 'status' : 'alert'}
            >
              {status.text}
            </p>
          )}

          {section === 'overview' && (
            <div className="acc-pane">
              <div className="acc-pane__head">
                <h1 className="acc-h1">Visão Geral</h1>
                <p className="acc-sub">Gerencie sua conta e aplicativos</p>
              </div>

              <section className="acc-profile-card" aria-label="Resumo do perfil">
                <div className="acc-profile-card__identity">
                  <div className="acc-avatar" aria-hidden="true">
                    {avatarInitials}
                  </div>
                  <div className="acc-profile-card__meta">
                    <p className="acc-profile-card__name">{user.displayName}</p>
                    <p className="acc-profile-card__email">{user.email}</p>
                    {user.emailVerified ? (
                      <span className="acc-badge acc-badge--active">
                        <AllowedIcon name="CheckCircle2" size={14} />
                        <span>E-mail verificado</span>
                      </span>
                    ) : (
                      <span className="acc-badge acc-badge--soon">Verificação pendente</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="acc-btn acc-btn--secondary"
                  onClick={openProfileEditor}
                >
                  <AllowedIcon name="Pencil" size={15} />
                  <span>Editar perfil</span>
                </button>
              </section>

              <section className="acc-block" aria-labelledby="sec-apps-overview">
                <h2 id="sec-apps-overview" className="acc-h2">
                  Seus aplicativos
                </h2>
                {renderAppsGrid(true)}
                {ticIntegrationsOpen && ticIntegrations.length > 0 && (
                  <div
                    id="tic-integrations-panel"
                    className="acc-integrations-card acc-integrations-card--compact"
                    aria-labelledby="tic-int-heading"
                  >
                    <h3 id="tic-int-heading" className="acc-integrations-card__title">
                      Integrações do Tic
                    </h3>
                    <div className="acc-int-list">
                      {ticIntegrations.map((item) => renderIntegrationRow(item, true))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {section === 'apps' && (
            <div className="acc-pane">
              <div className="acc-pane__head">
                <h1 className="acc-h1">Meus Aplicativos</h1>
                <p className="acc-sub">
                  Acesse seus produtos ativos e gerencie permissões de integração.
                </p>
              </div>

              {renderAppsGrid(false)}

              <section className="acc-integrations-card" aria-labelledby="all-int-heading">
                <div>
                  <h2 id="all-int-heading" className="acc-integrations-card__title">
                    Integrações entre aplicativos
                  </h2>
                  <p className="acc-sub">
                    Desligadas por padrão. Ative apenas as conexões que você quiser autorizar.
                  </p>
                </div>
                <div className="acc-int-list">
                  {catalog.map((item) => renderIntegrationRow(item, false))}
                </div>
              </section>
            </div>
          )}

          {section === 'profile' && (
            <div className="acc-pane">
              <div className="acc-pane__head">
                <h1 className="acc-h1">Dados Pessoais</h1>
                <p className="acc-sub">Atualize como seu nome aparece no ecossistema satortenet.</p>
              </div>

              <section className="acc-panel-card" aria-label="Avatar por iniciais">
                <div className="acc-profile-card__identity">
                  <div className="acc-avatar acc-avatar--lg" aria-hidden="true">
                    {previewInitials}
                  </div>
                  <div className="acc-profile-card__meta">
                    <strong>Avatar por iniciais</strong>
                    <p className="acc-sub">
                      Seu avatar é formado automaticamente pelas iniciais do seu nome. Não
                      utilizamos fotos de perfil.
                    </p>
                  </div>
                </div>

                <form
                  className="acc-profile-form"
                  onSubmit={(e) => void handleSaveProfile(e)}
                  noValidate
                >
                  <Field
                    id="acc-profile-name"
                    label="Nome de exibição"
                    type="text"
                    value={displayName}
                    maxLength={120}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                  />
                  <div className="acc-readonly-row">
                    <span className="acc-readonly-row__label">E-mail</span>
                    <div className="acc-readonly-row__value">
                      <span>{user.email}</span>
                      {user.emailVerified ? (
                        <span className="acc-badge acc-badge--active">
                          <AllowedIcon name="CheckCircle2" size={14} />
                          <span>E-mail verificado</span>
                        </span>
                      ) : (
                        <span className="acc-badge acc-badge--soon">Verificação pendente</span>
                      )}
                    </div>
                  </div>
                  <div className="acc-actions-row">
                    <button
                      type="submit"
                      className="acc-btn acc-btn--primary"
                      disabled={savingProfile}
                    >
                      {savingProfile ? 'Salvando...' : 'Salvar alterações'}
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}

          {section === 'security' && (
            <div className="acc-pane">
              <div className="acc-pane__head">
                <h1 className="acc-h1">Segurança e Login</h1>
                <p className="acc-sub">Controle sua senha e sessões conectadas.</p>
              </div>

              <section className="acc-panel-card" aria-labelledby="sec-password-heading">
                <div className="acc-panel-card__head">
                  <span className="acc-icon-box">
                    <AllowedIcon name="ShieldCheck" size={20} />
                  </span>
                  <div>
                    <h2 id="sec-password-heading" className="acc-h2">
                      Senha e verificação por código
                    </h2>
                    <p className="acc-sub">
                      Para trocar sua senha, enviamos um código único de 6 dígitos para o seu e-mail
                      e encerramos sessões anteriores.
                    </p>
                  </div>
                </div>
                <div>
                  <a className="acc-btn acc-btn--secondary" href="/recuperar-senha">
                    Redefinir senha via código no e-mail
                  </a>
                </div>
              </section>

              <section className="acc-panel-card" aria-labelledby="sec-sessions-heading">
                <div>
                  <h2 id="sec-sessions-heading" className="acc-h2">
                    Sessões ativas
                  </h2>
                  <p className="acc-sub">
                    Cada aplicativo satortenet mantém uma sessão isolada por segurança. Você pode
                    sair apenas deste navegador ou desconectar tudo.
                  </p>
                </div>
                <div className="acc-actions-row">
                  <button
                    type="button"
                    className="acc-btn acc-btn--secondary"
                    disabled={loggingOut}
                    onClick={() => void handleLogout()}
                  >
                    <AllowedIcon name="LogOut" size={16} />
                    <span>Sair deste navegador</span>
                  </button>
                  <button
                    type="button"
                    className="acc-btn acc-btn--danger"
                    disabled={loggingOut}
                    onClick={() => void handleLogoutAll()}
                  >
                    Sair de todos os dispositivos
                  </button>
                </div>
              </section>
            </div>
          )}

          {section === 'billing' && (
            <div className="acc-pane">
              <div className="acc-pane__head">
                <h1 className="acc-h1">Assinaturas</h1>
                <p className="acc-sub">Licenças de aplicativos pagos vinculados ao seu e-mail.</p>
              </div>

              {entitlements.length === 0 ? (
                <section className="acc-panel-card" aria-labelledby="sec-billing-heading">
                  <div className="acc-panel-card__head">
                    <span className="acc-icon-box acc-icon-box--muted">
                      <AllowedIcon name="CreditCard" size={20} />
                    </span>
                    <div>
                      <h2 id="sec-billing-heading" className="acc-h2">
                        Nenhuma licença paga ativa
                      </h2>
                      <p className="acc-sub">
                        Todas as ferramentas do Tic e do Portal satortenet continuam gratuitas.
                        Futuras compras de aplicativos pagos feitas com o e-mail{' '}
                        <strong>{user.email}</strong> (como o MyFitPenPal via Kiwify) aparecerão
                        aqui automaticamente.
                      </p>
                    </div>
                  </div>
                </section>
              ) : (
                <section className="acc-panel-card" aria-label="Suas licenças">
                  <div className="acc-int-list">
                    {entitlements.map((ent) => {
                      const badge = entitlementBadgeLabel(ent.status);
                      const label = PRODUCT_NAMES[ent.product_id] ?? ent.product_id;
                      const isActiveEnt =
                        ent.status === 'active' &&
                        (!ent.expires_at || Date.parse(ent.expires_at) > Date.now());
                      return (
                        <div className="acc-int-row" key={ent.id}>
                          <div className="acc-int-row__left">
                            <span className="acc-icon-box">
                              <AllowedIcon name="Dumbbell" size={18} />
                            </span>
                            <div className="acc-int-row__text">
                              <strong>{label}</strong>
                              <span>
                                Origem: {ent.provider === 'kiwify' ? 'Kiwify' : 'Cortesia'} ·
                                Liberado em {formatDatePtBr(ent.granted_at)} · Validade:{' '}
                                {formatDatePtBr(ent.expires_at)}
                              </span>
                            </div>
                          </div>
                          <div className="acc-int-row__control">
                            <span className={badge.cls}>{badge.text}</span>
                            {isActiveEnt && ent.product_id === 'myfitpenpal' && (
                              <a className="acc-btn acc-btn--primary" href={myfitpenpalUrl}>
                                <span>Abrir</span>
                                <AllowedIcon name="ExternalLink" size={14} />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section className="acc-panel-card" aria-labelledby="sec-downloads-heading">
                <div className="acc-panel-card__head">
                  <span className="acc-icon-box acc-icon-box--muted">
                    <AllowedIcon name="Download" size={20} />
                  </span>
                  <div>
                    <h2 id="sec-downloads-heading" className="acc-h2">
                      Materiais complementares (PDF)
                    </h2>
                    <p className="acc-sub">
                      {downloads.length === 0
                        ? 'Coleções opcionais em PDF adquiridas pela Kiwify aparecerão aqui para download seguro.'
                        : 'Baixe suas coleções adquiridas diretamente pela sua conta autenticada.'}
                    </p>
                  </div>
                </div>
                {downloads.length > 0 && (
                  <div className="acc-int-list">
                    {downloads.map((dl) => (
                      <div className="acc-int-row" key={dl.slug}>
                        <div className="acc-int-row__left">
                          <span className="acc-icon-box">
                            <AllowedIcon name="FileText" size={18} />
                          </span>
                          <div className="acc-int-row__text">
                            <strong>{dl.title}</strong>
                            <span>
                              {dl.description || PRODUCT_NAMES[dl.product_id] || dl.product_id}
                            </span>
                          </div>
                        </div>
                        <div className="acc-int-row__control">
                          <a className="acc-btn acc-btn--secondary" href={dl.downloadUrl}>
                            <AllowedIcon name="Download" size={15} />
                            <span>Baixar PDF</span>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {footer}
        </main>
      </div>
    </>
  );
}
