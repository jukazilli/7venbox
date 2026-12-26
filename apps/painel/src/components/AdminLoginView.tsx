import { useState, type FormEvent } from 'react';
import { Field, TurnstileWidget } from '@7venbox/ui';
import { adminLogin, type AdminUser } from '../lib/adminApi.ts';

const TURNSTILE_SITE_KEY = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';

export interface AdminLoginViewProps {
  readonly authMode: string;
  readonly onAuthenticated: (admin: AdminUser) => void;
}

export function AdminLoginView({ authMode, onAuthenticated }: AdminLoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    if (!email.includes('@') || !password) {
      setError('Informe seu e-mail administrativo e senha.');
      return;
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError('Conclua a verificação de segurança antes de continuar.');
      return;
    }
    setSubmitting(true);
    const res = await adminLogin(email.trim(), password, turnstileToken ?? undefined);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      if (TURNSTILE_SITE_KEY) {
        setTurnstileToken(null);
        setTurnstileResetKey((prev) => prev + 1);
      }
      return;
    }
    onAuthenticated(res.data.admin);
  }

  return (
    <main className="pn-center">
      <section className="pn-card pn-login-card" aria-labelledby="login-heading">
        <div>
          <span className="pn-brand">
            satortenet<span className="pn-brand__dot">.</span> painel
          </span>
          <h1 id="login-heading" className="tic-h1" style={{ marginTop: 'var(--space-2)' }}>
            Acesso administrativo
          </h1>
        </div>

        <p className="tic-premise">
          Área privada de operação editorial. Não há cadastro público neste painel.
        </p>

        {authMode === 'cloudflare_access' ? (
          <p className="pn-error" role="alert">
            Acesso protegido por Cloudflare Access. Entre pelo gateway autorizado.
          </p>
        ) : (
          <form className="pn-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
            <Field
              id="admin-email"
              label="E-mail"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Field
              id="admin-password"
              label="Senha"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <TurnstileWidget
              siteKey={TURNSTILE_SITE_KEY}
              action="admin_login"
              resetKey={turnstileResetKey}
              onToken={setTurnstileToken}
            />
            {error && (
              <p className="pn-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="tic-btn tic-btn--primary" disabled={submitting}>
              {submitting ? 'Entrando' : 'Entrar no painel'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
