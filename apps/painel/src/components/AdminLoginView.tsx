import { useState, type FormEvent } from 'react';
import { Field } from '@7venbox/ui';
import { adminLogin, type AdminUser } from '../lib/adminApi.ts';

export interface AdminLoginViewProps {
  readonly authMode: string;
  readonly onAuthenticated: (admin: AdminUser) => void;
}

export function AdminLoginView({ authMode, onAuthenticated }: AdminLoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    if (!email.includes('@') || !password) {
      setError('Informe seu e-mail administrativo e senha.');
      return;
    }
    setSubmitting(true);
    const res = await adminLogin(email.trim(), password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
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
