import { useEffect, useState, type FormEvent } from 'react';
import { Field } from '@7venbox/ui';
import {
  fetchIntegrations,
  fetchSession,
  grantIntegration,
  isApiAutoProbeEnabled,
  logoutAccount,
  logoutAllSessions,
  revokeIntegration,
  updateProfile,
  type AccountUser,
  type IntegrationCatalogItem,
  type IntegrationGrantItem,
} from '../lib/api.ts';

const PRODUCT_NAMES: Readonly<Record<string, string>> = {
  tic: 'Tic',
  festi: 'Festi',
  linka: 'Linka',
  myfitpenpal: 'MyFitPenPal',
  recipme: 'RecipMe',
  comchef: 'ComChef',
};

export function AccountDashboardApp() {
  const ticUrl = import.meta.env.PUBLIC_TIC_URL ?? 'https://tic.satortenet.com';
  const hubUrl = import.meta.env.PUBLIC_HUB_URL ?? 'https://satortenet.com';

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [catalog, setCatalog] = useState<readonly IntegrationCatalogItem[]>([]);
  const [grants, setGrants] = useState<readonly IntegrationGrantItem[]>([]);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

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

    const intRes = await fetchIntegrations();
    if (intRes.ok) {
      setCatalog(intRes.data.catalog);
      setGrants(intRes.data.grants);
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

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setStatus(null);
    const res = await updateProfile(displayName.trim());
    if (!res.ok) {
      setStatus({ kind: 'err', text: res.error });
      return;
    }
    setUser(res.data.user);
    setStatus({ kind: 'ok', text: 'Perfil atualizado.' });
  }

  async function handleGrant(item: IntegrationCatalogItem): Promise<void> {
    setStatus(null);
    const res = await grantIntegration(item.sourceProduct, item.targetProduct);
    if (!res.ok) {
      setStatus({ kind: 'err', text: res.error });
      return;
    }
    setStatus({ kind: 'ok', text: 'Integração ativada.' });
    await loadAll();
  }

  async function handleRevoke(grantId: string): Promise<void> {
    setStatus(null);
    const res = await revokeIntegration(grantId);
    if (!res.ok) {
      setStatus({ kind: 'err', text: res.error });
      return;
    }
    setStatus({ kind: 'ok', text: 'Integração revogada.' });
    await loadAll();
  }

  async function handleLogout(): Promise<void> {
    await logoutAccount();
    window.location.href = '/entrar';
  }

  async function handleLogoutAll(): Promise<void> {
    await logoutAllSessions();
    window.location.href = '/entrar';
  }

  if (loading) {
    return (
      <section className="acc-dashboard" aria-busy="true">
        <p className="acc-sub">Carregando sua conta...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="acc-auth-shell" aria-labelledby="acc-guest-title">
        <h1 id="acc-guest-title" className="acc-h1">
          Sua conta satortenet
        </h1>
        <p className="acc-sub">
          Entre para gerenciar seu perfil, seus aplicativos, permissões de integração e segurança da
          conta.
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
    );
  }

  return (
    <div className="acc-dashboard">
      <div>
        <h1 className="acc-h1">Olá, {user.displayName}</h1>
        <p className="acc-sub">
          {user.email} {user.emailVerified && <span className="acc-badge">E-mail verificado</span>}
        </p>
      </div>

      {status && (
        <p className={status.kind === 'ok' ? 'acc-notice' : 'acc-alert'} role="status">
          {status.text}
        </p>
      )}

      <section className="acc-section" aria-labelledby="sec-apps">
        <h2 id="sec-apps" className="acc-h2">
          Seus aplicativos
        </h2>
        <div className="acc-apps-grid">
          <div className="acc-app-row">
            <strong>Tic</strong>
            <span className="acc-sub">Horas, dias úteis, prazos, capacidade e escalas.</span>
            <a className="acc-link" href={ticUrl}>
              Abrir Tic
            </a>
          </div>
          <div className="acc-app-row">
            <strong>Portal satortenet</strong>
            <span className="acc-sub">Catálogo completo de ferramentas e lançamentos.</span>
            <a className="acc-link" href={hubUrl}>
              Abrir Portal
            </a>
          </div>
          <div className="acc-app-row">
            <strong>MyFitPenPal</strong>
            <span className="acc-sub">
              Acesso exclusivo para compradores (integração Kiwify na próxima etapa).
            </span>
          </div>
        </div>
      </section>

      <section className="acc-section" aria-labelledby="sec-profile">
        <h2 id="sec-profile" className="acc-h2">
          Perfil
        </h2>
        <form className="acc-profile-form" onSubmit={(e) => void handleSaveProfile(e)}>
          <Field
            id="acc-profile-name"
            label="Nome de exibição"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
          <div>
            <button type="submit" className="acc-btn acc-btn--secondary">
              Salvar perfil
            </button>
          </div>
        </form>
      </section>

      <section className="acc-section" aria-labelledby="sec-integrations">
        <h2 id="sec-integrations" className="acc-h2">
          Integrações entre aplicativos
        </h2>
        <p className="acc-sub">
          Desligadas por padrão. Ative apenas as conexões que você quiser autorizar.
        </p>
        <div className="acc-list">
          {catalog.map((item) => {
            const activeGrant = grants.find(
              (g) =>
                g.source_product === item.sourceProduct && g.target_product === item.targetProduct,
            );
            const title = `${PRODUCT_NAMES[item.sourceProduct] ?? item.sourceProduct} -> ${PRODUCT_NAMES[item.targetProduct] ?? item.targetProduct}`;
            return (
              <div className="acc-list__item" key={`${item.sourceProduct}-${item.targetProduct}`}>
                <div className="acc-list__meta">
                  <strong>{title}</strong>
                  <span className="acc-sub">{item.purpose}</span>
                </div>
                {activeGrant ? (
                  <button
                    type="button"
                    className="acc-btn acc-btn--secondary"
                    onClick={() => void handleRevoke(activeGrant.id)}
                  >
                    Revogar
                  </button>
                ) : item.available ? (
                  <button
                    type="button"
                    className="acc-btn acc-btn--primary"
                    onClick={() => void handleGrant(item)}
                  >
                    Ativar
                  </button>
                ) : (
                  <span className="acc-sub">Em breve</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="acc-section" aria-labelledby="sec-security">
        <h2 id="sec-security" className="acc-h2">
          Segurança e sessões
        </h2>
        <p className="acc-sub">
          Você pode encerrar sua sessão apenas aqui ou desconectar de todos os aplicativos e
          dispositivos.
        </p>
        <div className="acc-actions-row">
          <button
            type="button"
            className="acc-btn acc-btn--secondary"
            onClick={() => void handleLogout()}
          >
            Sair deste navegador
          </button>
          <button
            type="button"
            className="acc-btn acc-btn--secondary"
            onClick={() => void handleLogoutAll()}
          >
            Sair de todos os dispositivos
          </button>
        </div>
      </section>
    </div>
  );
}
