import { useEffect, useState, type FormEvent } from 'react';
import { Field, TurnstileWidget } from '@7venbox/ui';
import {
  authorizeSso,
  fetchSession,
  isApiAutoProbeEnabled,
  loginAccount,
  registerAccount,
  requestPasswordResetOtp,
  resendOtp,
  resetPasswordWithOtp,
  verifyEmailOtp,
} from '../lib/api.ts';

const TURNSTILE_SITE_KEY = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';

export interface AccountAuthAppProps {
  readonly mode: 'login' | 'register' | 'forgot';
}

interface SsoParams {
  readonly clientId: string;
  readonly redirectUri: string;
  readonly codeChallenge: string;
  readonly state: string;
}

function readSsoParams(): SsoParams | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const sp = new URLSearchParams(window.location.search);
  const clientId = sp.get('client_id')?.trim() ?? '';
  const redirectUri = sp.get('redirect_uri')?.trim() ?? '';
  const codeChallenge = sp.get('code_challenge')?.trim() ?? '';
  const state = sp.get('state')?.trim() ?? '';
  if (clientId && redirectUri && codeChallenge && state) {
    return { clientId, redirectUri, codeChallenge, state };
  }
  return null;
}

export function AccountAuthApp({ mode }: AccountAuthAppProps) {
  const [step, setStep] = useState<'form' | 'verify_otp' | 'reset_otp' | 'reset_done'>('form');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [redirectingSso, setRedirectingSso] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const prefillEmail = new URLSearchParams(window.location.search).get('email')?.trim() ?? '';
      if (prefillEmail && prefillEmail.includes('@')) {
        setEmail(prefillEmail.toLowerCase());
      }
    }
    if (!isApiAutoProbeEnabled()) {
      setCheckingSession(false);
      return;
    }
    let active = true;
    void fetchSession().then(async (res) => {
      if (!active) return;
      if (res.ok && res.data.authenticated && res.data.user) {
        const sso = readSsoParams();
        if (sso) {
          setRedirectingSso(true);
          const authz = await authorizeSso(sso);
          if (!active) return;
          if (authz.ok) {
            window.location.href = authz.data.redirectUrl;
            return;
          }
          setRedirectingSso(false);
          setError(authz.error);
          setCheckingSession(false);
          return;
        }
        window.location.replace('/');
        return;
      }
      setCheckingSession(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function resetTurnstile(): void {
    if (TURNSTILE_SITE_KEY) {
      setTurnstileToken(null);
      setTurnstileResetKey((prev) => prev + 1);
    }
  }

  async function finishAuthenticatedRedirect(): Promise<void> {
    const sso = readSsoParams();
    if (sso) {
      const authz = await authorizeSso(sso);
      if (authz.ok) {
        window.location.href = authz.data.redirectUrl;
        return;
      }
      setError(authz.error);
      return;
    }
    window.location.href = '/';
  }

  async function handlePrimarySubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail.includes('@') || trimmedEmail.length < 5) {
      setError('Informe um e-mail válido.');
      return;
    }

    if (mode === 'forgot') {
      if (TURNSTILE_SITE_KEY && !turnstileToken) {
        setError('Conclua a verificação de segurança antes de continuar.');
        return;
      }
      setSubmitting(true);
      const res = await requestPasswordResetOtp({
        email: trimmedEmail,
        ...(turnstileToken ? { turnstileToken } : {}),
      });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error);
        resetTurnstile();
        return;
      }
      setNotice(res.data.message);
      setCooldown(60);
      setStep('reset_otp');
      return;
    }

    if (mode === 'register') {
      const trimmedName = displayName.trim();
      if (trimmedName.length < 1 || trimmedName.length > 120) {
        setError('Informe seu nome.');
        return;
      }
      if (password.length < 8) {
        setError('A senha deve ter pelo menos 8 caracteres.');
        return;
      }
      if (TURNSTILE_SITE_KEY && !turnstileToken) {
        setError('Conclua a verificação de segurança antes de continuar.');
        return;
      }
      setSubmitting(true);
      const res = await registerAccount({
        displayName: trimmedName,
        email: trimmedEmail,
        password,
        ...(turnstileToken ? { turnstileToken } : {}),
      });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error);
        resetTurnstile();
        return;
      }
      setNotice(`Enviamos um código de 6 dígitos para ${trimmedEmail}.`);
      setCooldown(60);
      setStep('verify_otp');
      return;
    }

    if (password.length < 8) {
      setError('Informe sua senha completa.');
      return;
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError('Conclua a verificação de segurança antes de continuar.');
      return;
    }
    setSubmitting(true);
    const res = await loginAccount({
      email: trimmedEmail,
      password,
      ...(turnstileToken ? { turnstileToken } : {}),
    });
    setSubmitting(false);
    if (!res.ok) {
      if (res.code === 'EMAIL_NOT_VERIFIED') {
        setNotice(
          'Confirme seu e-mail com o código de 6 dígitos para ativar seu acesso. Se o código anterior expirou, clique em "Reenviar código".',
        );
        setStep('verify_otp');
        return;
      }
      setError(res.error);
      resetTurnstile();
      return;
    }
    await finishAuthenticatedRedirect();
  }

  async function handleVerifyEmailSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    const res = await verifyEmailOtp({
      email: email.trim().toLowerCase(),
      code: otpCode.trim(),
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    await finishAuthenticatedRedirect();
  }

  async function handleResetPasswordSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (newPassword.length < 8) {
      setError('A nova senha deve ter pelo menos 8 caracteres.');
      return;
    }
    setSubmitting(true);
    const res = await resetPasswordWithOtp({
      email: email.trim().toLowerCase(),
      code: otpCode.trim(),
      newPassword,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setStep('reset_done');
  }

  async function handleResend(purpose: 'verify_email' | 'reset_password'): Promise<void> {
    setError(null);
    setNotice(null);
    const res = await resendOtp({
      email: email.trim().toLowerCase(),
      purpose,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(res.data.message);
    setCooldown(60);
  }

  if (redirectingSso) {
    return (
      <section className="acc-auth-shell" aria-busy="true">
        <h1 className="acc-h1">Redirecionando para o aplicativo...</h1>
        <p className="acc-sub">Confirmando sua sessão segura em satortenet account.</p>
      </section>
    );
  }

  if (checkingSession) {
    return (
      <section className="acc-auth-shell" aria-busy="true">
        <p className="acc-sub">Verificando sua sessão...</p>
      </section>
    );
  }

  if (step === 'reset_done') {
    return (
      <section className="acc-auth-shell" aria-labelledby="reset-done-title">
        <h1 id="reset-done-title" className="acc-h1">
          Senha atualizada
        </h1>
        <p className="acc-notice" role="status">
          Sua senha foi alterada e todas as sessões anteriores foram encerradas por segurança.
        </p>
        <a className="acc-btn acc-btn--primary" href="/entrar">
          Entrar com a nova senha
        </a>
      </section>
    );
  }

  if (step === 'verify_otp') {
    return (
      <section className="acc-auth-shell" aria-labelledby="verify-otp-title">
        <h1 id="verify-otp-title" className="acc-h1">
          Confirme seu e-mail
        </h1>
        <p className="acc-sub">
          Digite o código de 6 dígitos enviado para <strong>{email}</strong>.
        </p>
        {notice && (
          <p className="acc-notice" role="status">
            {notice}
          </p>
        )}
        <form className="acc-form" onSubmit={(e) => void handleVerifyEmailSubmit(e)} noValidate>
          <div className="acc-otp-wrap">
            <Field
              id="acc-otp-code"
              label="Código de verificação"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
            />
          </div>
          {error && (
            <p className="acc-alert" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="acc-btn acc-btn--primary" disabled={submitting}>
            {submitting ? 'Validando...' : 'Confirmar e entrar'}
          </button>
        </form>
        <div className="acc-auth-links">
          <button
            type="button"
            className="acc-btn acc-btn--ghost"
            disabled={cooldown > 0}
            onClick={() => void handleResend('verify_email')}
          >
            {cooldown > 0 ? `Reenviar código em ${cooldown}s` : 'Reenviar código'}
          </button>
        </div>
      </section>
    );
  }

  if (step === 'reset_otp') {
    return (
      <section className="acc-auth-shell" aria-labelledby="reset-otp-title">
        <h1 id="reset-otp-title" className="acc-h1">
          Definir nova senha
        </h1>
        <p className="acc-sub">
          Informe o código de 6 dígitos enviado para <strong>{email}</strong> e escolha uma nova
          senha.
        </p>
        {notice && (
          <p className="acc-notice" role="status">
            {notice}
          </p>
        )}
        <form className="acc-form" onSubmit={(e) => void handleResetPasswordSubmit(e)} noValidate>
          <div className="acc-otp-wrap">
            <Field
              id="acc-reset-otp"
              label="Código de recuperação"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
            />
          </div>
          <Field
            id="acc-reset-password"
            label="Nova senha"
            type="password"
            autoComplete="new-password"
            hint="Use pelo menos 8 caracteres, evitando sequências comuns."
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          {error && (
            <p className="acc-alert" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="acc-btn acc-btn--primary" disabled={submitting}>
            {submitting ? 'Salvando...' : 'Redefinir senha'}
          </button>
        </form>
        <div className="acc-auth-links">
          <button
            type="button"
            className="acc-btn acc-btn--ghost"
            disabled={cooldown > 0}
            onClick={() => void handleResend('reset_password')}
          >
            {cooldown > 0 ? `Reenviar código em ${cooldown}s` : 'Reenviar código'}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="acc-auth-shell" aria-labelledby="acc-auth-heading">
      <h1 id="acc-auth-heading" className="acc-h1">
        {mode === 'register'
          ? 'Criar conta satortenet'
          : mode === 'forgot'
            ? 'Recuperar senha'
            : 'Entrar na sua conta'}
      </h1>
      <p className="acc-sub">
        {mode === 'register'
          ? 'Uma identidade única para todos os aplicativos satortenet, confirmada por código no seu e-mail.'
          : mode === 'forgot'
            ? 'Enviaremos um código de 6 dígitos para você criar uma nova senha com segurança.'
            : 'Gerencie seu perfil, aplicativos conectados, integrações e acessos ativos.'}
      </p>

      <form className="acc-form" onSubmit={(e) => void handlePrimarySubmit(e)} noValidate>
        {mode === 'register' && (
          <Field
            id="acc-name"
            label="Nome"
            type="text"
            autoComplete="name"
            placeholder="Como você prefere ser chamado"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
        )}

        <Field
          id="acc-email"
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        {mode !== 'forgot' && (
          <Field
            id="acc-password"
            label="Senha"
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            {...(mode === 'register'
              ? { hint: 'Use pelo menos 8 caracteres, evitando sequências comuns.' }
              : {})}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        )}

        <TurnstileWidget
          siteKey={TURNSTILE_SITE_KEY}
          action={mode === 'register' ? 'register' : 'login'}
          resetKey={turnstileResetKey}
          onToken={setTurnstileToken}
        />

        {error && (
          <p className="acc-alert" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="acc-btn acc-btn--primary" disabled={submitting}>
          {submitting
            ? 'Aguarde...'
            : mode === 'register'
              ? 'Criar conta e enviar código'
              : mode === 'forgot'
                ? 'Enviar código de recuperação'
                : 'Entrar'}
        </button>
      </form>

      <div className="acc-auth-links">
        {mode === 'login' && (
          <>
            <a className="acc-link" href="/recuperar-senha">
              Esqueci minha senha
            </a>
            <span>
              Ainda não tem conta?{' '}
              <a className="acc-link" href="/criar-conta">
                Criar conta
              </a>
            </span>
          </>
        )}
        {mode === 'register' && (
          <span>
            Já tem conta?{' '}
            <a className="acc-link" href="/entrar">
              Entrar
            </a>
          </span>
        )}
        {mode === 'forgot' && (
          <span>
            Lembrou sua senha?{' '}
            <a className="acc-link" href="/entrar">
              Voltar para entrar
            </a>
          </span>
        )}
      </div>
    </section>
  );
}
