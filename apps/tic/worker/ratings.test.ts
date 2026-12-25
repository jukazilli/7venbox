import { describe, expect, it } from 'vitest';
import {
  MIN_PUBLIC_RATINGS,
  formatPublicRatingSummary,
  isValidRatingToolId,
  validateRatingPayload,
} from './ratings.ts';

describe('T21 ratings validation & summary rules', () => {
  it('accepts valid rating payload with optional comment', () => {
    const valid = validateRatingPayload({
      toolId: 'horas',
      value: 5,
      resultEventId: 'evt-12345678',
      comment: '  Muito claro e rápido.  ',
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.toolId).toBe('horas');
      expect(valid.data.value).toBe(5);
      expect(valid.data.comment).toBe('Muito claro e rápido.');
    }
  });

  it('rejects unknown tools, non-integer scores, short event ids and long comments', () => {
    expect(isValidRatingToolId('horas')).toBe(true);
    expect(isValidRatingToolId('outra')).toBe(false);

    expect(
      validateRatingPayload({
        toolId: 'outra',
        value: 4,
        resultEventId: 'evt-12345678',
      }).ok,
    ).toBe(false);

    expect(
      validateRatingPayload({
        toolId: 'dias',
        value: 4.5,
        resultEventId: 'evt-12345678',
      }).ok,
    ).toBe(false);

    expect(
      validateRatingPayload({
        toolId: 'dias',
        value: 6,
        resultEventId: 'evt-12345678',
      }).ok,
    ).toBe(false);

    expect(
      validateRatingPayload({
        toolId: 'prazos',
        value: 3,
        resultEventId: 'short',
      }).ok,
    ).toBe(false);

    expect(
      validateRatingPayload({
        toolId: 'escalas',
        value: 2,
        resultEventId: 'evt-12345678',
        comment: 'a'.repeat(501),
      }).ok,
    ).toBe(false);
  });

  it('hides public average until reaching MIN_PUBLIC_RATINGS (10)', () => {
    expect(MIN_PUBLIC_RATINGS).toBe(10);

    expect(formatPublicRatingSummary('horas', 0, null)).toEqual({
      toolId: 'horas',
      count: 0,
      average: null,
      minPublicCount: 10,
    });

    expect(formatPublicRatingSummary('horas', 9, 4.8)).toEqual({
      toolId: 'horas',
      count: 9,
      average: null,
      minPublicCount: 10,
    });

    expect(formatPublicRatingSummary('horas', 10, 4.666)).toEqual({
      toolId: 'horas',
      count: 10,
      average: 4.7,
      minPublicCount: 10,
    });
  });
});
