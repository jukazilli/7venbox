import fs from 'node:fs';
import path from 'node:path';

export type TargetEnvName = 'staging' | 'test' | 'production';

export interface DatabaseConfig {
  readonly pooledUrl: string;
  readonly directUrl: string;
}

export function resolveEnvFilename(envName: TargetEnvName): string {
  switch (envName) {
    case 'test':
      return '.env.test';
    case 'production':
      return '.env.production';
    default:
      return '.env';
  }
}

export function parseEnvFlag(argv: readonly string[]): TargetEnvName {
  for (const arg of argv) {
    if (!arg.startsWith('--env=')) {
      continue;
    }
    const raw = arg.slice('--env='.length).trim().toLowerCase();
    if (raw === 'staging') {
      return 'staging';
    }
    if (raw === 'test') {
      return 'test';
    }
    if (raw === 'prod' || raw === 'production') {
      return 'production';
    }
    throw new Error(`Ambiente inválido em --env=${raw}. Use: staging | test | production`);
  }
  return 'staging';
}

/**
 * Walks upward from `startDir` looking for `pnpm-workspace.yaml` and loads the environment
 * file for `envName` (`.env`, `.env.test`, or `.env.production`) via Node's native
 * `process.loadEnvFile` without overriding existing environment variables.
 */
export function loadRootEnv(
  startDir = process.cwd(),
  envName: TargetEnvName = 'staging',
): string | null {
  const filename = resolveEnvFilename(envName);
  let cursor = path.resolve(startDir);
  while (true) {
    const marker = path.join(cursor, 'pnpm-workspace.yaml');
    if (fs.existsSync(marker)) {
      const envPath = path.join(cursor, filename);
      if (fs.existsSync(envPath)) {
        const snapshot = new Map<string, string | undefined>();
        for (const key of [
          'DATABASE_URL',
          'DATABASE_URL_DIRECT',
          'PUBLIC_SITE_URL',
          'OWNER_INITIAL_PASSWORD',
        ]) {
          snapshot.set(key, process.env[key]);
        }
        process.loadEnvFile(envPath);
        for (const [key, prev] of snapshot.entries()) {
          if (prev !== undefined) {
            process.env[key] = prev;
          }
        }
        return envPath;
      }
      return null;
    }
    const parent = path.dirname(cursor);
    if (parent === cursor) {
      return null;
    }
    cursor = parent;
  }
}

/**
 * Derives a direct (non-PgBouncer) Neon URL from a pooled `-pooler` hostname.
 */
export function deriveDirectDatabaseUrl(pooledUrl: string): string {
  const parsed = new URL(pooledUrl);
  parsed.hostname = parsed.hostname.replace(/-pooler(?=\.)/, '');
  return parsed.toString();
}

/**
 * Normalizes a Neon PostgreSQL URL for `node-postgres` (`pg`):
 * drops `channel_binding` query param (unsupported by some pg-connection-string parsers)
 * and upgrades `sslmode=require` to `sslmode=verify-full` keeping strict TLS verification.
 */
export function normalizePgConnectionString(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
    throw new Error('URL de banco de dados inválida: esperado postgresql:// ou postgres://.');
  }
  parsed.searchParams.delete('channel_binding');
  const sslMode = parsed.searchParams.get('sslmode');
  if (sslMode === 'require' || sslMode === null) {
    parsed.searchParams.set('sslmode', 'verify-full');
  }
  return parsed.toString();
}

/**
 * Masks the password inside a PostgreSQL connection string for safe terminal output.
 */
export function maskDatabaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.password !== '') {
      parsed.password = '***';
    }
    return parsed.toString();
  } catch {
    return '[invalid-database-url]';
  }
}

/**
 * Resolves pooled and direct connection strings from environment variables (loading root `.env`).
 */
export function resolveDatabaseConfig(env: NodeJS.ProcessEnv = process.env): DatabaseConfig {
  const pooledRaw = env.DATABASE_URL?.trim();
  const directRaw = env.DATABASE_URL_DIRECT?.trim();

  if (!pooledRaw && !directRaw) {
    throw new Error(
      'DATABASE_URL não configurada. Copie .env.example para .env e informe a credencial do Neon PostgreSQL.',
    );
  }

  const pooledUrl = pooledRaw ?? directRaw ?? '';
  const directUrl = directRaw ?? deriveDirectDatabaseUrl(pooledUrl);
  return { pooledUrl, directUrl };
}
