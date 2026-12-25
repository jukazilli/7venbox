import { useState, type FormEvent } from 'react';
import { loginUser, registerUser } from '../lib/api.ts';

export interface HubAuthFormProps {
  readonly mode: 'login' | 'register';
}

function getSafeNextPath(): string {
  if (typeof window === 'undefined') {
    return '/minha-conta';
  }
  const param = new URLSearchParams(window.location.search).get('next');
  if (param && param.startsWith('/') && !param.startsWith('//') && !param.includes('\\')) {
    return param;
  }
  return '/minha-conta';
}

export function HubAuthForm({ mode }: HubAuthFormProps) {
  const isRegister = mode === 'register';
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (isRegister && (trimmedName.length < 1 || trimmedName.length > 120)) {
      setError('Informe um nome entre 1 e 120 caracteres.');
      return;
    }
    if (!trimmedEmail.includes('@') || trimmedEmail.length < 5) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (password.length < 8) {
      setError(
        isRegister ? 'A senha deve ter pelo menos 8 caracteres.' : 'Informe sua senha completa.',
      );
      return;
    }

    setSubmitting(true);
    const result = isRegister
      ? await registerUser({ displayName: trimmedName, email: trimmedEmail, password })
      : await loginUser({ email: trimmedEmail, password });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    window.location.href = getSafeNextPath();
  }

  return (
    <section className="hub-auth-card" aria-labelledby="hub-auth-heading">
      <h1 id="hub-auth-heading">
        {isRegister ? 'Criar conta satortenet' : 'Entrar na satortenet'}
      </h1>
      <p className="hub-auth-sub">
        Uma conta para todos os seus produtos. O uso básico das ferramentas continua gratuito sem
        cadastro.
      </p>

      <form className="hub-auth-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
        {isRegister && (
          <div className="hub-field">
            <label htmlFor="hub-auth-name">Nome</label>
            <input
              id="hub-auth-name"
              type="text"
              autoComplete="name"
              value={displayName}
              placeholder="Como você prefere ser chamado"
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </div>
        )}

        <div className="hub-field">
          <label htmlFor="hub-auth-email">E-mail</label>
          <input
            id="hub-auth-email"
            type="email"
            autoComplete="email"
            value={email}
            placeholder="voce@exemplo.com"
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="hub-field">
          <label htmlFor="hub-auth-password">Senha</label>
          <input
            id="hub-auth-password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {isRegister && <span className="hub-field-hint">Use pelo menos 8 caracteres.</span>}
        </div>

        {error && (
          <p className="hub-alert" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn" disabled={submitting}>
          {submitting
            ? isRegister
              ? 'Criando conta...'
              : 'Entrando...'
            : isRegister
              ? 'Criar conta'
              : 'Entrar'}
        </button>
      </form>

      <div className="hub-auth-footer">
        {isRegister ? (
          <p>
            Já tem conta?{' '}
            <a className="hub-inline-link" href="/entrar">
              Entrar
            </a>
          </p>
        ) : (
          <>
            <p>
              Ainda não tem conta?{' '}
              <a className="hub-inline-link" href="/criar-conta">
                Criar conta
              </a>
            </p>
            <p>
              A recuperação automática de senha por e-mail será ativada junto com o envio
              transacional em produção.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
