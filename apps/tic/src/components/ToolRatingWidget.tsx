import { useEffect, useState, type FormEvent } from 'react';
import {
  fetchRatingSummary,
  isApiAutoProbeEnabled,
  submitToolRating,
  type RatingSummary,
} from '../lib/api.ts';

export interface ToolRatingWidgetProps {
  readonly toolId: 'horas' | 'dias' | 'prazos' | 'capacidade' | 'escalas';
  readonly resultEventId: string;
}

const SCORE_LABELS: readonly string[] = [
  '1 — Pouco útil',
  '2 — Regular',
  '3 — Bom',
  '4 — Muito útil',
  '5 — Excelente',
];

/**
 * T21 authentic usefulness rating widget (1-5 integer scale + optional private comment).
 * Never displays fabricated averages; public summary appears only when count >= 10.
 */
export function ToolRatingWidget({ toolId, resultEventId }: ToolRatingWidgetProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [summary, setSummary] = useState<RatingSummary | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isApiAutoProbeEnabled()) {
      return;
    }
    let active = true;
    void fetchRatingSummary(toolId).then((res) => {
      if (active && res.ok) {
        setSummary(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, [toolId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (selected === null) {
      setError('Escolha uma nota de 1 a 5 para enviar sua avaliação.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const trimmedComment = comment.trim();
    const res = await submitToolRating({
      toolId,
      value: selected,
      resultEventId,
      ...(trimmedComment !== '' ? { comment: trimmedComment } : {}),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setSummary(res.data.summary);
    setSubmitted(true);
  }

  return (
    <section className="tic-rating" aria-label="Avaliação da ferramenta">
      <div className="tic-rating__head">
        <p className="tic-rating__title">Esta ferramenta foi útil?</p>
        {summary && summary.count >= summary.minPublicCount && summary.average !== null && (
          <p className="tic-rating__public">
            Média {summary.average.toFixed(1).replace('.', ',')}/5 ({summary.count} avaliações)
          </p>
        )}
      </div>

      {submitted ? (
        <p className="tic-save-activity__ok" role="status">
          Obrigado pela sua avaliação. Seu retorno ajuda a melhorar o Tic.
        </p>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="tic-rating__scale" role="group" aria-label="Nota de 1 a 5">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                className="tic-rating__btn"
                aria-pressed={selected === score}
                aria-label={SCORE_LABELS[score - 1]}
                onClick={() => {
                  setSelected(score);
                  setError(null);
                }}
              >
                {score}
              </button>
            ))}
          </div>

          {selected !== null && (
            <div className="tic-rating__comment" style={{ marginTop: 'var(--space-3)' }}>
              <label className="tic-field__label" htmlFor={`rating-comment-${toolId}`}>
                Comentário privado (opcional, até 500 caracteres)
              </label>
              <textarea
                id={`rating-comment-${toolId}`}
                className="tic-rating__textarea"
                maxLength={500}
                value={comment}
                placeholder="Conte o que funcionou bem ou o que podemos melhorar."
                onChange={(e) => setComment(e.target.value)}
              />
              <p className="tic-draft__note">{comment.length}/500 caracteres</p>
              <div className="tic-inline-actions">
                <button type="submit" className="tic-btn tic-btn--primary" disabled={submitting}>
                  {submitting ? 'Enviando...' : 'Enviar avaliação'}
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="tic-auth-error" role="alert" style={{ marginTop: 'var(--space-3)' }}>
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
