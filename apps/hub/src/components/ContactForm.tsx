import { useState, type SubmitEvent } from 'react';

const TOPICS = [
  'Dúvida geral',
  'Suporte Tic',
  'Suporte Rekfy',
  'Suporte Likify',
  'Suporte MyFitPenPal',
  'Privacidade / LGPD',
  'Parcerias',
] as const;

type FormState = 'idle' | 'sending' | 'success' | 'error';

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [state, setState] = useState<FormState>('idle');
  const [feedback, setFeedback] = useState('');

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (state === 'sending') return;
    setState('sending');
    setFeedback('');

    try {
      const response = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message, website }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok) {
        setState('error');
        setFeedback(
          data?.error ||
            'Não foi possível enviar sua mensagem agora. Tente novamente em instantes.',
        );
        return;
      }

      setState('success');
      setFeedback(
        data.message || 'Mensagem recebida. Responderemos no seu e-mail em até 2 dias úteis.',
      );
      setName('');
      setEmail('');
      setTopic(TOPICS[0]);
      setMessage('');
      setWebsite('');
    } catch {
      setState('error');
      setFeedback('Erro de conexão ao enviar. Verifique sua internet e tente novamente.');
    }
  }

  return (
    <form className="hub-contact-form" onSubmit={(e) => void handleSubmit(e)}>
      <div className="hub-field">
        <label htmlFor="contact-name">Nome</label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={100}
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={state === 'sending'}
        />
      </div>

      <div className="hub-field">
        <label htmlFor="contact-email">Seu e-mail para resposta</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          maxLength={180}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={state === 'sending'}
        />
      </div>

      <div className="hub-field">
        <label htmlFor="contact-topic">Assunto</label>
        <select
          id="contact-topic"
          name="topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={state === 'sending'}
        >
          {TOPICS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="hub-field">
        <label htmlFor="contact-message">Mensagem</label>
        <textarea
          id="contact-message"
          name="message"
          required
          minLength={15}
          maxLength={2500}
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={state === 'sending'}
        />
        <span className="hub-field-hint">Mínimo de 15 caracteres.</span>
      </div>

      {/* Honeypot anti-spam field */}
      <div className="hub-hp" aria-hidden="true">
        <label htmlFor="contact-website">Não preencha este campo</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {feedback && (
        <div
          className={state === 'success' ? 'hub-alert hub-alert--ok' : 'hub-alert'}
          role="status"
          aria-live="polite"
        >
          {feedback}
        </div>
      )}

      <button type="submit" className="btn" disabled={state === 'sending'}>
        {state === 'sending' ? 'Enviando...' : 'Enviar mensagem'}
      </button>
    </form>
  );
}
