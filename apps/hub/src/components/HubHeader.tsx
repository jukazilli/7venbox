import { useEffect, useRef, useState } from 'react';
import { fetchSession, isApiAutoProbeEnabled, logoutUser, type AuthUser } from '../lib/api.ts';
import { getHubProducts } from '../lib/catalog.ts';
import { ProductGlyph, SatorMark } from './ProductGlyph.tsx';

export interface HubHeaderProps {
  readonly ticUrl: string;
  readonly activeNav?: string | undefined;
}

export function HubHeader({ ticUrl, activeNav }: HubHeaderProps) {
  const products = getHubProducts(ticUrl);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const prodButtonRef = useRef<HTMLButtonElement | null>(null);
  const burgerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isApiAutoProbeEnabled()) {
      return;
    }
    let active = true;
    void fetchSession().then((res) => {
      if (active && res.ok && res.data.authenticated && res.data.user) {
        setUser(res.data.user);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Escape') {
        if (menuOpen) {
          setMenuOpen(false);
          prodButtonRef.current?.focus();
        } else if (mobileOpen) {
          setMobileOpen(false);
          burgerRef.current?.focus();
        }
      }
    }
    function handleClickOutside(e: MouseEvent): void {
      if (headerRef.current && !e.composedPath().includes(headerRef.current)) {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('click', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('click', handleClickOutside);
    };
  }, [menuOpen, mobileOpen]);

  async function handleLogout(): Promise<void> {
    setLoggingOut(true);
    const res = await logoutUser();
    setLoggingOut(false);
    if (res.ok) {
      setUser(null);
      setMobileOpen(false);
      if (typeof window !== 'undefined' && window.location.pathname === '/minha-conta') {
        window.location.href = '/';
      }
    }
  }

  return (
    <header className="hub-header" ref={headerRef}>
      <div className="w">
        <a
          className="brand"
          href="/"
          aria-current={activeNav === 'home' ? 'page' : undefined}
          aria-label="satortenet, página inicial"
        >
          <SatorMark /> satortenet
        </a>

        <button
          ref={burgerRef}
          type="button"
          className="icon"
          id="burger"
          aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
            {mobileOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
          </svg>
        </button>

        <nav aria-label="Principal" className={mobileOpen ? 'open' : undefined}>
          <button
            ref={prodButtonRef}
            type="button"
            id="prod"
            aria-expanded={menuOpen}
            aria-controls="menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            Produtos
          </button>
          <a
            href="/sobre"
            aria-current={activeNav === 'sobre' ? 'page' : undefined}
            onClick={() => {
              setMenuOpen(false);
              setMobileOpen(false);
            }}
          >
            Sobre
          </a>
          <a
            href="/contato"
            aria-current={activeNav === 'contato' ? 'page' : undefined}
            onClick={() => {
              setMenuOpen(false);
              setMobileOpen(false);
            }}
          >
            Contato
          </a>

          <div className="account-nav" aria-label="Conta">
            {user ? (
              <>
                <a
                  className="account-login-link"
                  href="/minha-conta"
                  aria-current={activeNav === 'account' ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  Minha conta
                </a>
                <button
                  type="button"
                  className="btn ghost"
                  disabled={loggingOut}
                  onClick={() => void handleLogout()}
                >
                  {loggingOut ? 'Saindo...' : 'Sair'}
                </button>
              </>
            ) : (
              <>
                <a
                  className="account-login-link"
                  href="/entrar"
                  aria-current={activeNav === 'login' ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  Entrar
                </a>
                <a
                  className="btn"
                  href="/criar-conta"
                  aria-current={activeNav === 'register' ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  Criar conta
                </a>
              </>
            )}
          </div>

          <div id="menu" hidden={!menuOpen}>
            {products.map((product) =>
              product.embreve || !product.url ? (
                <div
                  key={product.id}
                  className="item off"
                  style={{ '--c': product.cor } as React.CSSProperties}
                >
                  <span className="ico">
                    <ProductGlyph id={product.id} />
                  </span>
                  <span>
                    <b>{product.nome}</b>
                    <small>Em breve</small>
                  </span>
                </div>
              ) : (
                <a
                  key={product.id}
                  href={product.url}
                  data-menu={product.id}
                  style={{ '--c': product.cor } as React.CSSProperties}
                  onClick={() => {
                    setMenuOpen(false);
                    setMobileOpen(false);
                  }}
                >
                  <span className="ico">
                    <ProductGlyph id={product.id} />
                  </span>
                  <span>
                    <b>{product.nome}</b>
                    <small>{product.chamada}</small>
                  </span>
                </a>
              ),
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
