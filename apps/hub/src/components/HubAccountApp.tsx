import { useEffect, useState } from 'react';
import { fetchSession, logoutUser, type AuthUser } from '../lib/api.ts';
import { getHubProducts } from '../lib/catalog.ts';
import { ProductGlyph } from './ProductGlyph.tsx';

export interface HubAccountAppProps {
  readonly ticUrl: string;
}

export function HubAccountApp({ ticUrl }: HubAccountAppProps) {
  const products = getHubProducts(ticUrl);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchSession().then((res) => {
      if (!active) {
        return;
      }
      if (!res.ok) {
        setError(res.error);
      } else if (res.data.authenticated && res.data.user) {
        setUser(res.data.user);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout(): Promise<void> {
    setLoggingOut(true);
    setError(null);
    const res = await logoutUser();
    setLoggingOut(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setUser(null);
  }

  return (
    <section className="hub-account-card" aria-labelledby="hub-account-heading">
      <div>
        <h1 id="hub-account-heading">Minha conta satortenet</h1>
        <p className="hub-auth-sub">
          Sua identidade funciona em todo o ecossistema satortenet. Cada produto mantém sua própria
          sessão isolada por segurança.
        </p>
      </div>

      {loading && (
        <p className="hub-auth-sub" aria-live="polite">
          Verificando sessão...
        </p>
      )}

      {!loading && error && (
        <p className="hub-alert" role="alert">
          {error}
        </p>
      )}

      {!loading && !user && (
        <div className="hub-account-actions">
          <a className="btn" href="/entrar?next=/minha-conta">
            Entrar
          </a>
          <a className="btn ghost" href="/criar-conta?next=/minha-conta">
            Criar conta
          </a>
        </div>
      )}

      {!loading && user && (
        <>
          <div>
            <p>
              <strong>{user.displayName}</strong>
            </p>
            <p className="hub-auth-sub">{user.email}</p>
            <p style={{ marginTop: '0.5rem' }}>
              <a
                className="hub-inline-link"
                href={
                  import.meta.env.PUBLIC_ACCOUNT_URL?.trim() || 'https://account.satortenet.com'
                }
              >
                Gerenciar perfil, apps e integrações
              </a>
            </p>
          </div>

          <div>
            <h2>Seus produtos</h2>
            <div className="hub-account-list">
              {products.map((product) => (
                <div key={product.id} className="hub-account-row">
                  <div className="hub-account-row-info">
                    <span className="ico" style={{ '--c': product.cor } as React.CSSProperties}>
                      <ProductGlyph id={product.id} />
                    </span>
                    <div>
                      <b>{product.nome}</b>
                      <small>{product.embreve ? 'Em breve' : product.chamada}</small>
                    </div>
                  </div>

                  {!product.embreve && product.url && (
                    <div className="hub-account-actions">
                      <a className="hub-inline-link" href={`${product.url}/minhas-atividades`}>
                        Minhas atividades
                      </a>
                      <a className="btn ghost" href={product.url}>
                        Abrir {product.nome}
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="hub-account-actions">
            <button
              type="button"
              className="btn ghost"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
            >
              {loggingOut ? 'Saindo...' : 'Sair'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
