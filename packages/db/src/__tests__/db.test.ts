import { describe, expect, it } from 'vitest';
import {
  deriveDirectDatabaseUrl,
  discoverMigrations,
  maskDatabaseUrl,
  normalizePgConnectionString,
  parseEnvFlag,
  resolveEnvFilename,
} from '../index.ts';

describe('@7venbox/db utilities and migration files (offline)', () => {
  it('masks password inside connection strings', () => {
    const raw =
      'postgresql://test_owner:super_secret_pw@ep-example-pooler.sa-east-1.aws.neon.tech/test?sslmode=require&channel_binding=require';
    const masked = maskDatabaseUrl(raw);
    expect(masked).not.toContain('super_secret_pw');
    expect(masked).toContain('***');
    expect(masked).toContain('ep-example-pooler.sa-east-1.aws.neon.tech');
  });

  it('derives direct Neon URL by removing -pooler suffix', () => {
    const pooled =
      'postgresql://role:pw@ep-sample-pooler.c-2.sa-east-1.aws.neon.tech/test?sslmode=require';
    expect(deriveDirectDatabaseUrl(pooled)).toContain('ep-sample.c-2.sa-east-1.aws.neon.tech');
    expect(deriveDirectDatabaseUrl(pooled)).not.toContain('-pooler');
  });

  it('normalizes pg URL dropping channel_binding and enforcing sslmode=verify-full', () => {
    const raw =
      'postgresql://role:pw@ep-example.neon.tech/test?sslmode=require&channel_binding=require';
    const normalized = normalizePgConnectionString(raw);
    expect(normalized).not.toContain('channel_binding');
    expect(normalized).toContain('sslmode=verify-full');
  });

  it('discovers ordered SQL migrations with RLS enabled and no Supabase dependency', () => {
    const migrations = discoverMigrations();
    expect(migrations.map((m) => m.version)).toEqual([
      '001',
      '002',
      '003',
      '004',
      '005',
      '006',
      '007',
      '008',
      '009',
      '010',
      '011',
      '012',
      '013',
      '014',
      '015',
      '016',
      '017',
    ]);

    for (const migration of migrations) {
      expect(migration.checksumSha256).toMatch(/^[a-f0-9]{64}$/);
      const sqlNoComments = migration.sql
        .split('\n')
        .filter((line) => !line.trimStart().startsWith('--'))
        .join('\n');
      expect(sqlNoComments.toLowerCase()).not.toContain('supabase');
    }

    expect(migrations[0]?.sql).toContain('FORCE ROW LEVEL SECURITY');
    expect(migrations[1]?.sql).toContain('satortenet_app');
    expect(migrations[1]?.sql).toContain('oidc_auth_states');
    expect(migrations[2]?.sql).toContain('media_assets');
    expect(migrations[2]?.sql).toContain('user_credentials');
    expect(migrations[3]?.sql).toContain('editorial_articles');
    expect(migrations[3]?.sql).toContain('editorial_revisions');
    expect(migrations[3]?.sql).toContain('editorial_schedules');
    expect(migrations[3]?.sql).toContain('published_manifests');
    expect(migrations[3]?.sql).toContain('editorial_oauth_clients');
    expect(migrations[3]?.sql).toContain('editorial_oauth_tokens');
    expect(migrations[3]?.sql).toContain('editorial_audit_logs');
    expect(migrations[3]?.sql).toContain('prevent_approved_revision_mutation');
    expect(migrations[4]?.sql).toContain("'hub'");
    expect(migrations[5]?.sql).toContain('shared_results');
    expect(migrations[6]?.sql).toContain('creator_ip_hash');
    expect(migrations[7]?.sql).toContain('auth_rate_limits');
    expect(migrations[8]?.sql).toContain('email_otp_tokens');
    expect(migrations[8]?.sql).toContain('sso_authorization_codes');
    expect(migrations[9]?.sql).toContain('blocked_reason');
    expect(migrations[9]?.sql).toContain('last_login_at');
    expect(migrations[9]?.sql).toContain('integration_grants_active_uq');
    expect(migrations[10]?.sql).toContain('user_app_entitlements');
    expect(migrations[10]?.sql).toContain('webhook_events');
    expect(migrations[10]?.sql).toContain('FORCE ROW LEVEL SECURITY');
    expect(migrations[15]?.sql).toContain('editorial_oauth_codes');
    expect(migrations[15]?.sql).toContain('oauth_client_id');
    expect(migrations[16]?.sql).toContain('likify');
    expect(migrations[16]?.sql).toContain('sso_authorization_codes');
  });

  it('resolves staging, test and production env files from CLI flags', () => {
    expect(parseEnvFlag([])).toBe('staging');
    expect(parseEnvFlag(['up', '--env=test'])).toBe('test');
    expect(parseEnvFlag(['status', '--env=prod'])).toBe('production');
    expect(parseEnvFlag(['status', '--env=production'])).toBe('production');
    expect(parseEnvFlag(['status', '--env=staging'])).toBe('staging');
    expect(() => parseEnvFlag(['--env=invalid'])).toThrow(/Ambiente inválido/);
    expect(resolveEnvFilename('staging')).toBe('.env');
    expect(resolveEnvFilename('test')).toBe('.env.test');
    expect(resolveEnvFilename('production')).toBe('.env.production');
  });
});
