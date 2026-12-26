import { useState, type FormEvent } from 'react';
import { Field, TurnstileWidget } from '@7venbox/ui';
import { loginUser, registerUser } from '../lib/api.ts';

const TURNSTILE_SITE_KEY = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';
const ACCOUNT_URL = import.meta.env.PUBLIC_ACCOUNT_URL?.trim() || 'https://account.satortenet.com';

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
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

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
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError('Conclua a verificação de segurança antes de continuar.');
      return;
    }

    setSubmitting(true);
    const result = isRegister
      ? await registerUser({
          displayName: trimmedName,
          email: trimmedEmail,
          password,
          ...(turnstileToken ? { turnstileToken } : {}),
        })
      : await loginUser({
          email: trimmedEmail,
          password,
          ...(turnstileToken ? { turnstileToken } : {}),
        });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      if (TURNSTILE_SITE_KEY) {
        setTurnstileToken(null);
        setTurnstileResetKey((prev) => prev + 1);
      }
      return;
    }

    window.location.href = getSafeNextPath();
  }

  return (
    <section className="tic-auth-card" aria-labelledby="auth-heading">
      <h1 id="auth-heading" className="tic-h1">
        {isRegister ? 'Criar conta opcional' : 'Entrar na sua conta'}
      </h1>
      <p className="tic-premise">
        Todas as calculadoras do Tic continuam gratuitas e sem cadastro. A conta serve apenas se
        você quiser salvar atividades pessoais com acesso privado.
      </p>

      <form className="tic-auth-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
        {isRegister && (
          <Field
            id="auth-name"
            label="Nome"
            type="text"
            autoComplete="name"
            value={displayName}
            placeholder="Como você prefere ser chamado"
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
        )}

        <Field
          id="auth-email"
          label="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          placeholder="voce@exemplo.com"
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Field
          id="auth-password"
          label="Senha"
          type="password"
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          value={password}
          {...(isRegister ? { hint: 'Use pelo menos 8 caracteres.' } : {})}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <TurnstileWidget
          siteKey={TURNSTILE_SITE_KEY}
          action={isRegister ? 'register' : 'login'}
          resetKey={turnstileResetKey}
          onToken={setTurnstileToken}
        />

        {error && (
          <p className="tic-auth-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="tic-btn tic-btn--primary" disabled={submitting}>
          {submitting
            ? isRegister
              ? 'Criando conta...'
              : 'Entrando...'
            : isRegister
              ? 'Criar conta'
              : 'Entrar'}
        </button>
      </form>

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
            <p className="tic-auth-note">
              Guarde sua senha em local seguro. Em caso de dúvida sobre sua conta, consulte a página
              de contato.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
