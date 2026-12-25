export const ALLOWED_RATING_TOOLS = new Set(['horas', 'dias', 'prazos', 'capacidade', 'escalas']);

export const MIN_PUBLIC_RATINGS = 10;

export interface ValidatedRatingInput {
  readonly toolId: string;
  readonly value: number;
  readonly resultEventId: string;
  readonly comment: string | null;
  readonly turnstileToken: string | null;
}

export interface PublicRatingSummary {
  readonly toolId: string;
  readonly count: number;
  readonly average: number | null;
  readonly minPublicCount: number;
}

export function isValidRatingToolId(value: string): boolean {
  return ALLOWED_RATING_TOOLS.has(value);
}

export function validateRatingPayload(
  body: Record<string, unknown> | null,
):
  | { readonly ok: true; readonly data: ValidatedRatingInput }
  | { readonly ok: false; readonly error: string } {
  if (!body) {
    return { ok: false, error: 'Dados da avaliação inválidos.' };
  }

  const toolId = typeof body.toolId === 'string' ? body.toolId.trim() : '';
  if (!isValidRatingToolId(toolId)) {
    return { ok: false, error: 'Ferramenta inválida para avaliação.' };
  }

  const value = body.value;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5) {
    return { ok: false, error: 'Escolha uma nota inteira de 1 a 5.' };
  }

  const resultEventId = typeof body.resultEventId === 'string' ? body.resultEventId.trim() : '';
  if (resultEventId.length < 8 || resultEventId.length > 128) {
    return { ok: false, error: 'Identificador do resultado inválido.' };
  }

  let comment: string | null = null;
  if (body.comment !== undefined && body.comment !== null) {
    if (typeof body.comment !== 'string') {
      return { ok: false, error: 'Comentário inválido.' };
    }
    const trimmed = body.comment.trim();
    if (trimmed.length > 500) {
      return { ok: false, error: 'O comentário deve ter no máximo 500 caracteres.' };
    }
    comment = trimmed === '' ? null : trimmed;
  }

  const turnstileToken =
    typeof body.turnstileToken === 'string' && body.turnstileToken.trim() !== ''
      ? body.turnstileToken.trim()
      : null;

  return {
    ok: true,
    data: {
      toolId,
      value,
      resultEventId,
      comment,
      turnstileToken,
    },
  };
}

export function formatPublicRatingSummary(
  toolId: string,
  rawCount: number,
  rawAverage: number | null,
): PublicRatingSummary {
  const count = Number.isFinite(rawCount) && rawCount > 0 ? Math.trunc(rawCount) : 0;
  const average =
    count >= MIN_PUBLIC_RATINGS && rawAverage !== null && Number.isFinite(rawAverage)
      ? Math.round(rawAverage * 10) / 10
      : null;
  return {
    toolId,
    count,
    average,
    minPublicCount: MIN_PUBLIC_RATINGS,
  };
}
