import { useMemo } from 'react';
import { isApiAutoProbeEnabled } from '../lib/api.ts';

const ACCOUNT_URL = (
  import.meta.env.PUBLIC_ACCOUNT_URL?.trim() || 'https://account.satortenet.com'
).replace(/\/+$/, '');

export interface AuthFormAppProps {
  readonly mode: 'login' | 'register';
}

function getSafeNextPath(): string {
  if (typeof window === 'undefined') {
    return '/minhas-atividades';
  }
  const param = new URLSearchParams(window.location.search).get('next');
  if (param && param.startsWith('/') && !param.startsWith('//') && !param.includes('\\')) {
    return param;
  }
  return '/minhas-atividades';
}

export function AuthFormApp({ mode }: AuthFormAppProps) {
  const isRegister = mode === 'register';
  const targetUrl = useMemo(() => {
    if (isApiAutoProbeEnabled()) {
      const next = getSafeNextPath();
      return `/api/v1/auth/sso/start?intent=${isRegister ? 'register' : 'login'}&next=${encodeURIComponent(next)}`;
    }
    return `${ACCOUNT_URL}/${isRegister ? 'criar-conta' : 'entrar'}`;
  }, [isRegister]);

  return (
    <section className="tic-auth-card" aria-labelledby="auth-heading">
      <h1 id="auth-heading" className="tic-h1">
        {isRegister ? 'Criar conta satortenet' : 'Entrar com satortenet'}
      </h1>
      <p className="tic-premise">
        Todas as calculadoras do Tic continuam gratuitas e sem cadastro. O acesso e a criação de
        conta acontecem de forma centralizada e segura em <strong>account.satortenet.com</strong>.
      </p>

      <div className="tic-inline-actions" style={{ marginTop: 'var(--space-4)' }}>
        <a className="tic-btn tic-btn--primary" href={targetUrl}>
          {isRegister ? 'Continuar para criar conta' : 'Continuar para entrar'}
        </a>
        <a className="tic-btn tic-btn--secondary" href="/">
          Voltar às calculadoras
        </a>
      </div>

      <div className="tic-auth-footer">
        {isRegister ? (
          <p>
            Já tem conta?{' '}
            <a className="tic-inline-link" href="/entrar">
              Entrar
            </a>
          </p>
        ) : (
          <>
            <p>
              <a className="tic-inline-link" href={`${ACCOUNT_URL}/recuperar-senha`}>
                Esqueci minha senha
              </a>
            </p>
            <p>
              Ainda não tem conta?{' '}
              <a className="tic-inline-link" href="/criar-conta">
                Criar conta
              </a>
            </p>
          </>
        )}
      </div>
    </section>
  );
}
