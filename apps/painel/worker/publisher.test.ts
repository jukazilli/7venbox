import { describe, expect, it } from 'vitest';
import { hasRequiredAdminRole } from './auth.ts';
import { buildDispatchPayload, isScheduleDue } from './publisher.ts';

describe('painel worker helpers', () => {
  it('enforces admin role hierarchy viewer < editor < owner', () => {
    expect(hasRequiredAdminRole('owner', 'owner')).toBe(true);
    expect(hasRequiredAdminRole('owner', 'editor')).toBe(true);
    expect(hasRequiredAdminRole('editor', 'editor')).toBe(true);
    expect(hasRequiredAdminRole('editor', 'owner')).toBe(false);
    expect(hasRequiredAdminRole('viewer', 'editor')).toBe(false);
    expect(hasRequiredAdminRole('viewer', 'viewer')).toBe(true);
  });

  it('checks schedule due timestamps strictly in UTC', () => {
    expect(isScheduleDue('2026-12-25T12:00:00.000Z', '2026-12-25T12:05:00.000Z')).toBe(true);
    expect(isScheduleDue('2026-12-25T12:00:00.000Z', '2026-12-25T12:00:00.000Z')).toBe(true);
    expect(isScheduleDue('2026-12-25T13:00:00.000Z', '2026-12-25T12:05:00.000Z')).toBe(false);
    expect(isScheduleDue('invalid', '2026-12-25T12:05:00.000Z')).toBe(false);
  });

  it('builds deterministic repository_dispatch payload', () => {
    const payload = buildDispatchPayload({
      id: 'sch-1',
      article_id: 'art-1',
      revision_id: 'rev-1',
      product_id: 'tic',
      slug: 'como-calcular-horas-trabalhadas',
      content_sha256: 'abc123',
      idempotency_key: 'idem-12345678',
      publish_at_utc: new Date('2026-12-25T12:00:00.000Z'),
    });
    expect(payload.event_type).toBe('editorial_publish');
    expect(payload.client_payload.product_id).toBe('tic');
    expect(payload.client_payload.slug).toBe('como-calcular-horas-trabalhadas');
  });
});
