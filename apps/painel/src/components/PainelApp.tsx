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

type SectionId = 'overview' | 'articles' | 'media' | 'ratings' | 'mcp' | 'audit';

export function PainelApp() {
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState('owner_session');
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [productId, setProductId] = useState<EditorialProductId>('tic');
  const [section, setSection] = useState<SectionId>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);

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
      <header className="pn-header">
        <div className="pn-header__inner">
          <div className="pn-brand-row">
            <span className="pn-brand">
              satortenet<span className="pn-brand__dot">.</span> painel
            </span>
            <label htmlFor="pn-product-select" className="tic-skip">
              Selecionar produto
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

          <div className="pn-header__meta">
            <span className="pn-badge">{admin.role}</span>
            <span className="tic-premise">{admin.email}</span>
            <button
              type="button"
              className="tic-btn tic-btn--secondary"
              onClick={() => void handleLogout()}
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="pn-main">
        <nav className="pn-tabs" aria-label="Seções do painel">
          {(
            [
              ['overview', 'Visão geral'],
              ['articles', 'Artigos'],
              ['media', 'Mídia R2'],
              ['ratings', 'Avaliações'],
              ['mcp', 'Tokens MCP'],
              ['audit', 'Auditoria'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="pn-tab"
              aria-pressed={section === id}
              onClick={() => setSection(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        {section === 'overview' && (
          <section className="pn-form" aria-label="Visão geral do produto">
            <h1 className="tic-h1">Visão geral editorial</h1>
            <div className="pn-stats-grid">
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

            <div className="pn-card">
              <h2 className="tic-h2">Ferramentas externas de SEO e métricas</h2>
              <p className="tic-premise">
                Sem API externa integrada neste ambiente. Consulte diretamente os painéis oficiais
                após a virada de produção.
              </p>
              <div className="pn-link-grid">
                <a
                  className="pn-ext-link"
                  href="https://search.google.com/search-console"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Google Search Console</strong>
                  <span className="tic-premise">Sem dados integrados</span>
                </a>
                <a
                  className="pn-ext-link"
                  href="https://www.bing.com/webmasters"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Bing Webmaster Tools</strong>
                  <span className="tic-premise">Sem dados integrados</span>
                </a>
                <a
                  className="pn-ext-link"
                  href="https://dash.cloudflare.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>Cloudflare Web Analytics</strong>
                  <span className="tic-premise">Sem dados integrados</span>
                </a>
                <a
                  className="pn-ext-link"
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

        {section === 'articles' && <ArticlesWorkspace productId={productId} role={admin.role} />}
        {section === 'media' && <MediaLibraryView productId={productId} role={admin.role} />}
        {section === 'ratings' && <RatingsTriageView productId={productId} role={admin.role} />}
        {section === 'mcp' && <McpTokensView role={admin.role} />}
        {section === 'audit' && <AuditAndSeoView />}
      </main>
    </div>
  );
}
