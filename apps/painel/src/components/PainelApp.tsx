import { useEffect, useState } from 'react';
import type { EditorialProductId } from '@7venbox/editorial-core';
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

const NAV_ITEMS: readonly (readonly [SectionId, string])[] = [
  ['overview', 'Visão geral'],
  ['users', 'Usuários'],
  ['articles', 'Artigos'],
  ['media', 'Mídia R2'],
  ['ratings', 'Avaliações'],
  ['mcp', 'Tokens MCP'],
  ['audit', 'Auditoria'],
];

export function PainelApp() {
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState('owner_session');
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [productId, setProductId] = useState<EditorialProductId>('tic');
  const [section, setSection] = useState<SectionId>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  return (
    <div className="pn-shell">
      <aside className="pn-sidebar" aria-label="Navegação administrativa">
        <div className="pn-sidebar__top">
          <span className="pn-brand">
            satortenet<span className="pn-brand__dot">.</span> painel
          </span>
          <button
            type="button"
            className="pn-menu-toggle"
            aria-expanded={mobileMenuOpen}
            aria-controls="pn-sidebar-body"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? 'Fechar' : 'Menu'}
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
            <select
              id="pn-product-select"
              className="tic-select"
              value={productId}
              onChange={(e) => setProductId(e.target.value as EditorialProductId)}
            >
              <option value="tic">Tic</option>
              <option value="festi">Festi</option>
              <option value="linka">Linka</option>
            </select>
          </div>

          <nav className="pn-nav" aria-label="Seções do painel">
            {NAV_ITEMS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="pn-nav__item"
                aria-current={section === id ? 'page' : undefined}
                onClick={() => {
                  setSection(id);
                  setMobileMenuOpen(false);
                }}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="pn-sidebar__footer">
            <div className="pn-user-meta">
              <span className="pn-badge">{admin.role}</span>
              <p className="pn-user-email">{admin.email}</p>
            </div>
            <button
              type="button"
              className="tic-btn tic-btn--secondary"
              onClick={() => void handleLogout()}
            >
              Sair
            </button>
          </div>
        </div>
      </aside>

      <main className="pn-main">
        {section === 'overview' && (
          <section className="pn-section" aria-label="Visão geral do produto">
            <div className="pn-page-head">
              <div>
                <h1 className="tic-h1">Visão geral editorial</h1>
                <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
                  Acompanhamento de artigos, mídia, avaliações e canais oficiais de busca.
                </p>
              </div>
              <button
                type="button"
                className="tic-btn tic-btn--primary"
                onClick={() => setSection('articles')}
              >
                Gerenciar artigos
              </button>
            </div>

            <div className="pn-stats-grid" aria-label="Resumo numérico">
              <div className="pn-stat">
                <p className="pn-stat__value">{overview?.articles.total ?? 0}</p>
                <p className="pn-stat__label">Artigos cadastrados</p>
              </div>
              <div className="pn-stat">
                <p className="pn-stat__value">{overview?.scheduledCount ?? 0}</p>
                <p className="pn-stat__label">Publicações agendadas</p>
              </div>
              <div className="pn-stat">
                <p className="pn-stat__value">{overview?.mediaAssetsCount ?? 0}</p>
                <p className="pn-stat__label">Imagens em R2</p>
              </div>
              <div className="pn-stat">
                <p className="pn-stat__value">{overview?.activeRatingsCount ?? 0}</p>
                <p className="pn-stat__label">Avaliações ativas</p>
              </div>
            </div>

            <div className="pn-block">
              <div className="pn-page-head" style={{ borderBottom: 0, paddingBottom: 0 }}>
                <div>
                  <h2 className="tic-h2">Contas e uso das ferramentas</h2>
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
              <div className="pn-stats-grid" aria-label="Métricas de usuários e uso">
                <div className="pn-stat">
                  <p className="pn-stat__value">{overview?.ecosystemMetrics?.totalUsers ?? 0}</p>
                  <p className="pn-stat__label">Contas cadastradas</p>
                </div>
                <div className="pn-stat">
                  <p className="pn-stat__value">{overview?.ecosystemMetrics?.newUsers7d ?? 0}</p>
                  <p className="pn-stat__label">Novas em 7 dias</p>
                </div>
                <div className="pn-stat">
                  <p className="pn-stat__value">
                    {overview?.ecosystemMetrics?.activeSessionsTotal ?? 0}
                  </p>
                  <p className="pn-stat__label">Sessões ativas</p>
                </div>
                <div className="pn-stat">
                  <p className="pn-stat__value">
                    {overview?.ecosystemMetrics?.savedActivitiesTotal ?? 0}
                  </p>
                  <p className="pn-stat__label">Atividades salvas</p>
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

            <div className="pn-block pn-block--flush">
              <div>
                <h2 className="tic-h2">Ferramentas externas de SEO e métricas</h2>
                <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
                  Sem API externa integrada neste ambiente. Consulte os painéis oficiais após a
                  virada de produção.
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
                  <span className="tic-premise">Sem dados integrados</span>
                </a>
                <a
                  className="pn-ext-row"
                  href="https://www.bing.com/webmasters"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Bing Webmaster Tools</strong>
                  <span className="tic-premise">Sem dados integrados</span>
                </a>
                <a
                  className="pn-ext-row"
                  href="https://dash.cloudflare.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Cloudflare Web Analytics</strong>
                  <span className="tic-premise">Sem dados integrados</span>
                </a>
                <a
                  className="pn-ext-row"
                  href="https://adsense.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Google AdSense</strong>
                  <span className="tic-premise">Sem dados integrados</span>
                </a>
              </div>
            </div>
          </section>
        )}

        {section === 'users' && (
          <UsersModerationView role={admin.role} currentAdminId={admin.userId} />
        )}
        {section === 'articles' && <ArticlesWorkspace productId={productId} role={admin.role} />}
        {section === 'media' && <MediaLibraryView productId={productId} role={admin.role} />}
        {section === 'ratings' && <RatingsTriageView productId={productId} role={admin.role} />}
        {section === 'mcp' && <McpTokensView role={admin.role} />}
        {section === 'audit' && <AuditAndSeoView />}
      </main>
    </div>
  );
}
