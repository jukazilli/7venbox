import { useEffect, useState } from 'react';
import { PANEL_VISIBLE_PRODUCTS, getProductById } from '@7venbox/auth-core';
import type { EditorialProductId } from '@7venbox/editorial-core';
import { AllowedIcon, type AllowedIconName } from '@7venbox/ui';
import {
  adminLogout,
  fetchAdminSession,
  fetchOverview,
  type AdminUser,
  type OverviewData,
} from '../lib/adminApi.ts';
import { AdminLoginView } from './AdminLoginView.tsx';
import { ArticlesWorkspace } from './ArticlesWorkspace.tsx';
import {
  AuditAndSeoView,
  McpTokensView,
  MediaLibraryView,
  RatingsTriageView,
} from './SecondaryViews.tsx';
import { UsersModerationView } from './UsersModerationView.tsx';

type SectionId = 'overview' | 'users' | 'articles' | 'media' | 'ratings' | 'mcp' | 'audit';

const NAV_ITEMS: readonly {
  readonly id: SectionId;
  readonly label: string;
  readonly icon: AllowedIconName;
}[] = [
  { id: 'overview', label: 'Visão geral', icon: 'LayoutGrid' },
  { id: 'users', label: 'Usuários', icon: 'Users' },
  { id: 'articles', label: 'Artigos', icon: 'FileText' },
  { id: 'media', label: 'Mídia R2', icon: 'Image' },
  { id: 'ratings', label: 'Avaliações', icon: 'MessageSquare' },
  { id: 'mcp', label: 'Tokens MCP', icon: 'KeyRound' },
  { id: 'audit', label: 'Auditoria', icon: 'Shield' },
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

function SatorEmeraldMark() {
  return (
    <svg className="pn-brand__mark" aria-hidden="true" viewBox="0 0 49 49">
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

function productIconName(icon: string | undefined): AllowedIconName {
  if (icon === 'dumbbell') return 'Dumbbell';
  if (icon === 'link') return 'Link2';
  if (icon === 'flag') return 'Flag';
  return 'CalendarClock';
}

export function PainelApp() {
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState('owner_session');
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [productId, setProductId] = useState<EditorialProductId>('tic');
  const [section, setSection] = useState<SectionId>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const selectedProduct = getProductById(productId) ?? PANEL_VISIBLE_PRODUCTS[0];
  const productName = selectedProduct?.name ?? productId;

  useEffect(() => {
    void fetchAdminSession().then((res) => {
      if (res.ok) {
        setAuthMode(res.data.authMode);
        setAdmin(res.data.authenticated ? res.data.admin : null);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!admin) return;
    void fetchOverview(productId).then((res) => {
      if (res.ok) setOverview(res.data);
    });
  }, [admin, productId, section]);

  async function handleLogout(): Promise<void> {
    await adminLogout();
    setAdmin(null);
    setOverview(null);
    setMobileMenuOpen(false);
  }

  if (loading) {
    return (
      <main className="pn-center">
        <p className="tic-premise" aria-live="polite">
          Verificando sessão administrativa.
        </p>
      </main>
    );
  }

  if (!admin) {
    return <AdminLoginView authMode={authMode} onAuthenticated={(user) => setAdmin(user)} />;
  }

  const adminInitials = computeInitials(admin.displayName, admin.email);
  const entStats = overview?.entitlementStats;

  return (
    <div className="pn-shell">
      <aside className="pn-sidebar" aria-label="Navegação administrativa">
        <div className="pn-sidebar__top">
          <div className="pn-brand">
            <SatorEmeraldMark />
            <div className="pn-brand__text">
              <strong>satortenet</strong>
              <span>painel</span>
            </div>
          </div>
          <button
            type="button"
            className="pn-menu-toggle"
            aria-expanded={mobileMenuOpen}
            aria-controls="pn-sidebar-body"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <AllowedIcon name={mobileMenuOpen ? 'X' : 'Menu'} size={18} />
            <span>{mobileMenuOpen ? 'Fechar' : 'Menu'}</span>
          </button>
        </div>

        <div
          id="pn-sidebar-body"
          className={
            mobileMenuOpen ? 'pn-sidebar__body pn-sidebar__body--open' : 'pn-sidebar__body'
          }
        >
          <div className="pn-product-picker">
            <label htmlFor="pn-product-select" className="pn-product-picker__label">
              Produto
            </label>
            <div className="pn-product-select-wrap">
              <span className="pn-product-select-icon" aria-hidden="true">
                <AllowedIcon name={productIconName(selectedProduct?.icon)} size={16} />
              </span>
              <select
                id="pn-product-select"
                className="pn-product-select"
                value={productId}
                onChange={(e) => setProductId(e.target.value as EditorialProductId)}
              >
                {PANEL_VISIBLE_PRODUCTS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <nav className="pn-nav" aria-label="Seções do painel">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="pn-nav__item"
                aria-current={section === item.id ? 'page' : undefined}
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                }}
              >
                <AllowedIcon name={item.icon} size={18} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="pn-sidebar__footer">
            <div className="pn-footer-profile">
              <div className="pn-avatar pn-avatar--sm" aria-hidden="true">
                {adminInitials}
              </div>
              <div className="pn-user-meta">
                <div className="pn-user-meta__row">
                  <strong className="pn-user-name">{admin.displayName}</strong>
                  <span className="pn-badge pn-badge--upper">{admin.role}</span>
                </div>
                <p className="pn-user-email" title={admin.email}>
                  {admin.email}
                </p>
              </div>
              <button
                type="button"
                className="pn-icon-btn"
                aria-label="Sair"
                title="Sair"
                onClick={() => void handleLogout()}
              >
                <AllowedIcon name="LogOut" size={18} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main className="pn-main">
        {section === 'overview' && (
          <section className="pn-section" aria-label="Visão geral do produto">
            <div className="pn-page-head">
              <div>
                <div className="pn-title-row">
                  <h1 className="tic-h1">Visão geral ({productName})</h1>
                  <span className="pn-badge pn-badge--muted">
                    {selectedProduct?.accessModel === 'paid_license'
                      ? `Licença paga · ${selectedProduct.defaultLicenseDays ?? 365} dias`
                      : 'Gratuito'}
                  </span>
                </div>
                <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
                  {selectedProduct?.description ??
                    'Acompanhamento de artigos, mídia, avaliações e canais oficiais de busca.'}
                </p>
              </div>
              <div className="pn-actions">
                {selectedProduct?.defaultUrl && (
                  <a
                    className="tic-btn tic-btn--secondary"
                    href={selectedProduct.defaultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir {productName}
                  </a>
                )}
                <button
                  type="button"
                  className="tic-btn tic-btn--primary"
                  onClick={() => setSection('articles')}
                >
                  Gerenciar artigos
                </button>
              </div>
            </div>

            {selectedProduct?.supportsEntitlement && (
              <div className="pn-card">
                <div className="pn-page-head pn-page-head--inline">
                  <div>
                    <h2 className="tic-h2">Licenças ({productName})</h2>
                    <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
                      Controle de acessos pagos via Kiwify e liberações manuais do proprietário.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="tic-btn tic-btn--secondary"
                    onClick={() => setSection('users')}
                  >
                    Gerenciar acessos
                  </button>
                </div>
                <div className="pn-kpi-grid" aria-label={`Métricas de licenças do ${productName}`}>
                  <div className="pn-kpi">
                    <p className="pn-kpi__value">{entStats?.active ?? 0}</p>
                    <p className="pn-kpi__label">Licenças ativas</p>
                  </div>
                  <div className="pn-kpi">
                    <p className="pn-kpi__value">{entStats?.kiwifyActive ?? 0}</p>
                    <p className="pn-kpi__label">Via Kiwify</p>
                  </div>
                  <div className="pn-kpi">
                    <p className="pn-kpi__value">{entStats?.manualActive ?? 0}</p>
                    <p className="pn-kpi__label">Liberação manual</p>
                  </div>
                  <div className="pn-kpi">
                    <p className="pn-kpi__value">
                      {(entStats?.expired ?? 0) + (entStats?.revoked ?? 0)}
                    </p>
                    <p className="pn-kpi__label">Expiradas / revogadas</p>
                  </div>
                </div>
              </div>
            )}

            <div className="pn-kpi-grid" aria-label="Resumo editorial">
              <div className="pn-kpi">
                <p className="pn-kpi__value">{overview?.articles.total ?? 0}</p>
                <p className="pn-kpi__label">Artigos cadastrados</p>
              </div>
              <div className="pn-kpi">
                <p className="pn-kpi__value">{overview?.scheduledCount ?? 0}</p>
                <p className="pn-kpi__label">Publicações agendadas</p>
              </div>
              <div className="pn-kpi">
                <p className="pn-kpi__value">{overview?.mediaAssetsCount ?? 0}</p>
                <p className="pn-kpi__label">Imagens em R2</p>
              </div>
              <div className="pn-kpi">
                <p className="pn-kpi__value">{overview?.activeRatingsCount ?? 0}</p>
                <p className="pn-kpi__label">Avaliações ativas</p>
              </div>
            </div>

            <div className="pn-block">
              <div className="pn-page-head pn-page-head--inline">
                <div>
                  <h2 className="tic-h2">Contas e uso do ecossistema</h2>
                  <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
                    Dados reais de cadastro, sessões ativas, atividades salvas e links
                    compartilhados.
                  </p>
                </div>
                <button
                  type="button"
                  className="tic-btn tic-btn--secondary"
                  onClick={() => setSection('users')}
                >
                  Gerenciar usuários
                </button>
              </div>
              <div className="pn-kpi-grid" aria-label="Métricas de usuários e uso">
                <div className="pn-kpi">
                  <p className="pn-kpi__value">{overview?.ecosystemMetrics?.totalUsers ?? 0}</p>
                  <p className="pn-kpi__label">Contas cadastradas</p>
                </div>
                <div className="pn-kpi">
                  <p className="pn-kpi__value">{overview?.ecosystemMetrics?.newUsers7d ?? 0}</p>
                  <p className="pn-kpi__label">Novas em 7 dias</p>
                </div>
                <div className="pn-kpi">
                  <p className="pn-kpi__value">
                    {overview?.ecosystemMetrics?.activeSessionsTotal ?? 0}
                  </p>
                  <p className="pn-kpi__label">Sessões ativas</p>
                </div>
                <div className="pn-kpi">
                  <p className="pn-kpi__value">
                    {overview?.ecosystemMetrics?.savedActivitiesTotal ?? 0}
                  </p>
                  <p className="pn-kpi__label">Atividades salvas</p>
                </div>
              </div>
              <div className="pn-link-list">
                <div className="pn-ext-row">
                  <strong>E-mails verificados / bloqueados</strong>
                  <span className="tic-premise">
                    {overview?.ecosystemMetrics?.verifiedUsers ?? 0} verificados,{' '}
                    {overview?.ecosystemMetrics?.unverifiedUsers ?? 0} pendentes,{' '}
                    {overview?.ecosystemMetrics?.blockedUsers ?? 0} bloqueados
                  </span>
                </div>
                <div className="pn-ext-row">
                  <strong>Sessões por aplicativo</strong>
                  <span className="tic-premise">
                    {Object.entries(overview?.ecosystemMetrics?.activeSessionsByProduct ?? {})
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(', ') || 'Nenhuma sessão ativa'}
                  </span>
                </div>
                <div className="pn-ext-row">
                  <strong>Atividades salvas por ferramenta</strong>
                  <span className="tic-premise">
                    {Object.entries(overview?.ecosystemMetrics?.savedActivitiesByTool ?? {})
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(', ') || 'Nenhuma atividade salva'}
                  </span>
                </div>
                <div className="pn-ext-row">
                  <strong>Links compartilhados ativos (WhatsApp)</strong>
                  <span className="tic-premise">
                    {overview?.ecosystemMetrics?.activeSharedResults ?? 0} links ativos
                  </span>
                </div>
              </div>
            </div>

            <div className="pn-block">
              <div>
                <h2 className="tic-h2">Ferramentas externas de SEO e métricas</h2>
                <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
                  Sem API externa integrada neste ambiente. Consulte os painéis oficiais.
                </p>
              </div>
              <div className="pn-link-list">
                <a
                  className="pn-ext-row"
                  href="https://search.google.com/search-console"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Google Search Console</strong>
                  <span className="tic-premise">Abrir painel oficial</span>
                </a>
                <a
                  className="pn-ext-row"
                  href="https://www.bing.com/webmasters"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Bing Webmaster Tools</strong>
                  <span className="tic-premise">Abrir painel oficial</span>
                </a>
                <a
                  className="pn-ext-row"
                  href="https://dash.cloudflare.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Cloudflare Web Analytics</strong>
                  <span className="tic-premise">Abrir painel oficial</span>
                </a>
                <a
                  className="pn-ext-row"
                  href="https://adsense.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Google AdSense</strong>
                  <span className="tic-premise">Abrir painel oficial</span>
                </a>
              </div>
            </div>
          </section>
        )}

        {section === 'users' && (
          <UsersModerationView role={admin.role} currentAdminId={admin.userId} />
        )}
        {section === 'articles' && (
          <ArticlesWorkspace productId={productId} productName={productName} role={admin.role} />
        )}
        {section === 'media' && (
          <MediaLibraryView productId={productId} productName={productName} role={admin.role} />
        )}
        {section === 'ratings' && <RatingsTriageView productId={productId} role={admin.role} />}
        {section === 'mcp' && <McpTokensView role={admin.role} />}
        {section === 'audit' && <AuditAndSeoView />}
      </main>
    </div>
  );
}
