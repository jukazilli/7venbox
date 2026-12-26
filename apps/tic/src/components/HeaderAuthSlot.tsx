import { useEffect, useState } from 'react';
import { fetchSession, isApiAutoProbeEnabled, logoutUser, type AuthUser } from '../lib/api.ts';

const ACCOUNT_URL = (
  import.meta.env.PUBLIC_ACCOUNT_URL?.trim() || 'https://account.satortenet.com'
).replace(/\/+$/, '');

export interface HeaderAuthSlotProps {
  readonly activeNav?: string | undefined;
}

/**
 * Optional account links aligned with Tic V13 header.
 * Static initial render guarantees zero CLS and zero anonymous API requests during offline previews.
 */
export function HeaderAuthSlot({ activeNav }: HeaderAuthSlotProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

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

  async function handleLogout(): Promise<void> {
    setLoggingOut(true);
    const res = await logoutUser();
    setLoggingOut(false);
    if (res.ok) {
      setUser(null);
      if (typeof window !== 'undefined' && window.location.pathname === '/minhas-atividades') {
        window.location.href = '/';
      }
    }
  }

  if (user) {
    return (
      <div className="tic-header__auth" aria-label="Conta">
        <a
          className="tic-header__auth-link"
          href="/minhas-atividades"
          aria-current={activeNav === 'activities' ? 'page' : undefined}
        >
          Minhas atividades
        </a>
        <a className="tic-header__auth-link" href={`${ACCOUNT_URL}/`}>
          Minha conta
        </a>
        <button
          type="button"
          className="tic-btn tic-btn--secondary tic-header__auth-btn"
          disabled={loggingOut}
          onClick={() => void handleLogout()}
        >
          {loggingOut ? 'Saindo...' : 'Sair'}
        </button>
      </div>
    );
  }

  return (
    <div className="tic-header__auth" aria-label="Conta opcional">
      <a
        className="tic-header__auth-link"
        href="/entrar"
        aria-current={activeNav === 'login' ? 'page' : undefined}
      >
        Entrar
      </a>
      <a
        className="tic-btn tic-btn--primary tic-header__auth-btn"
        href="/criar-conta"
        aria-current={activeNav === 'register' ? 'page' : undefined}
      >
        Criar conta
      </a>
    </div>
  );
}
