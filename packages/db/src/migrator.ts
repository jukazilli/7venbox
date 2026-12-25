import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import { normalizePgConnectionString } from './env.ts';

const ADVISORY_LOCK_KEY = 70371001;

export interface MigrationFile {
  readonly version: string;
  readonly filename: string;
  readonly filePath: string;
  readonly sql: string;
  readonly checksumSha256: string;
}

export interface AppliedMigrationRecord {
  readonly version: string;
  readonly filename: string;
  readonly checksumSha256: string;
  readonly appliedAtIso: string;
}

export interface MigrationStatusReport {
  readonly serverVersion: string;
  readonly currentUser: string;
  readonly appRoleExists: boolean;
  readonly applied: readonly AppliedMigrationRecord[];
  readonly pending: readonly MigrationFile[];
  readonly checksumMismatches: readonly string[];
}

export interface ApplyMigrationsReport {
  readonly appliedNow: readonly string[];
  readonly alreadyAppliedCount: number;
}

export interface RlsCheckResult {
  readonly name: string;
  readonly passed: boolean;
  readonly detail: string;
}

export interface RlsVerificationReport {
  readonly passed: boolean;
  readonly checks: readonly RlsCheckResult[];
}

export function getDefaultMigrationsDir(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(currentDir, '../migrations');
}

function sha256Hex(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

/**
 * Discovers ordered `*.sql` migrations and computes deterministic SHA-256 checksums.
 */
export function discoverMigrations(dir = getDefaultMigrationsDir()): readonly MigrationFile[] {
  if (!fs.existsSync(dir)) {
    throw new Error(`Diretório de migrações não encontrado: ${dir}`);
  }
  const files = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  return files.map((filename) => {
    const filePath = path.join(dir, filename);
    const sql = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
    const version = filename.split('_')[0] ?? filename.replace(/\.sql$/, '');
    return {
      version,
      filename,
      filePath,
      sql,
      checksumSha256: sha256Hex(sql),
    };
  });
}

/**
 * Creates a TLS-verified direct `pg.Client` suitable for schema migrations against Neon.
 */
export function createDirectClient(rawConnectionString: string): Client {
  return new Client({
    connectionString: normalizePgConnectionString(rawConnectionString),
    ssl: { rejectUnauthorized: true },
    connectionTimeoutMillis: 15_000,
    query_timeout: 30_000,
  });
}

async function ensureMigrationsTable(client: Client): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      filename text NOT NULL,
      checksum_sha256 text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

async function readAppliedMigrations(client: Client): Promise<readonly AppliedMigrationRecord[]> {
  const existsRes = await client.query<{ exists: boolean }>(`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'schema_migrations'
    ) AS exists;
  `);
  if (!existsRes.rows[0]?.exists) {
    return [];
  }

  const res = await client.query<{
    version: string;
    filename: string;
    checksum_sha256: string;
    applied_at: Date;
  }>(`
    SELECT version, filename, checksum_sha256, applied_at
    FROM schema_migrations
    ORDER BY version ASC;
  `);

  return res.rows.map((row) => ({
    version: row.version,
    filename: row.filename,
    checksumSha256: row.checksum_sha256,
    appliedAtIso: row.applied_at.toISOString(),
  }));
}

export async function getMigrationStatus(
  client: Client,
  migrationsDir = getDefaultMigrationsDir(),
): Promise<MigrationStatusReport> {
  const infoRes = await client.query<{ server_version: string; current_user: string }>(`
    SELECT version() AS server_version, current_user AS current_user;
  `);
  const roleRes = await client.query<{ exists: boolean }>(`
    SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'satortenet_app') AS exists;
  `);
  const discovered = discoverMigrations(migrationsDir);
  const applied = await readAppliedMigrations(client);
  const appliedByVersion = new Map(applied.map((item) => [item.version, item]));

  const pending: MigrationFile[] = [];
  const checksumMismatches: string[] = [];

  for (const migration of discovered) {
    const existing = appliedByVersion.get(migration.version);
    if (!existing) {
      pending.push(migration);
      continue;
    }
    if (existing.checksumSha256 !== migration.checksumSha256) {
      checksumMismatches.push(
        `${migration.filename}: esperado ${existing.checksumSha256.slice(0, 12)}, atual ${migration.checksumSha256.slice(0, 12)}`,
      );
    }
  }

  return {
    serverVersion: infoRes.rows[0]?.server_version ?? 'unknown',
    currentUser: infoRes.rows[0]?.current_user ?? 'unknown',
    appRoleExists: Boolean(roleRes.rows[0]?.exists),
    applied,
    pending,
    checksumMismatches,
  };
}

/**
 * Applies pending migrations sequentially inside individual transactions guarded by an advisory lock.
 */
export async function applyPendingMigrations(
  client: Client,
  migrationsDir = getDefaultMigrationsDir(),
): Promise<ApplyMigrationsReport> {
  await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_KEY]);
  try {
    await ensureMigrationsTable(client);
    const status = await getMigrationStatus(client, migrationsDir);
    if (status.checksumMismatches.length > 0) {
      throw new Error(
        `Divergência de checksum em migrações já aplicadas:\n${status.checksumMismatches.join('\n')}`,
      );
    }

    const appliedNow: string[] = [];
    for (const migration of status.pending) {
      await client.query('BEGIN');
      try {
        await client.query(migration.sql);
        await client.query(
          `INSERT INTO schema_migrations (version, filename, checksum_sha256) VALUES ($1, $2, $3)`,
          [migration.version, migration.filename, migration.checksumSha256],
        );
        await client.query('COMMIT');
        appliedNow.push(migration.filename);
      } catch (err) {
        await client.query('ROLLBACK');
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`Falha ao aplicar ${migration.filename}: ${msg}`);
      }
    }

    return {
      appliedNow,
      alreadyAppliedCount: status.applied.length,
    };
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]);
  }
}

/**
 * Runs a live, zero-residue RLS isolation test inside a single transaction that ALWAYS rolls back.
 */
export async function verifyRlsIsolation(client: Client): Promise<RlsVerificationReport> {
  const checks: RlsCheckResult[] = [];
  const userA = crypto.randomUUID();
  const userB = crypto.randomUUID();
  const orgA = crypto.randomUUID();
  const orgB = crypto.randomUUID();

  await client.query('BEGIN');
  try {
    // 1. Seed isolated fixture rows as migration owner
    await client.query(
      `INSERT INTO users (id, email, email_verified, display_name) VALUES ($1, $2, true, 'User A'), ($3, $4, true, 'User B')`,
      [
        userA,
        `rls-a-${userA.slice(0, 8)}@exemplo.invalid`,
        userB,
        `rls-b-${userB.slice(0, 8)}@exemplo.invalid`,
      ],
    );
    await client.query(
      `INSERT INTO personal_activities (user_id, product_id, tool_id, rule_version, title, snapshot)
       VALUES ($1, 'tic', 'hours', 'r46', 'Atividade A', '{}'::jsonb),
              ($2, 'tic', 'days', 'r46', 'Atividade B', '{}'::jsonb)`,
      [userA, userB],
    );
    await client.query(
      `INSERT INTO organizations (id, slug, display_name)
       VALUES ($1, $2, 'Org A'), ($3, $4, 'Org B')`,
      [orgA, `org-a-${orgA.slice(0, 8)}`, orgB, `org-b-${orgB.slice(0, 8)}`],
    );
    await client.query(
      `INSERT INTO organization_memberships (org_id, user_id, role, status)
       VALUES ($1, $2, 'owner', 'active'),
              ($1, $3, 'member', 'revoked'),
              ($4, $3, 'owner', 'active')`,
      [orgA, userA, userB, orgB],
    );

    // 2. Drop privileges to NOBYPASSRLS runtime role
    await client.query('SET LOCAL ROLE satortenet_app');

    // Check 1: anonymous session sees 0 rows
    const anonAct = await client.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM personal_activities`,
    );
    const anonOrg = await client.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM organizations`,
    );
    const anonPassed = anonAct.rows[0]?.count === '0' && anonOrg.rows[0]?.count === '0';
    checks.push({
      name: 'anonymous_sees_zero_rows',
      passed: anonPassed,
      detail: `activities=${anonAct.rows[0]?.count}, orgs=${anonOrg.rows[0]?.count}`,
    });

    // Check 2: User A sees only own personal activity
    await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userA]);
    const userAAct = await client.query<{ user_id: string }>(
      `SELECT user_id FROM personal_activities`,
    );
    const userAOnlyOwn = userAAct.rows.length === 1 && userAAct.rows[0]?.user_id === userA;
    checks.push({
      name: 'personal_activity_owner_isolation',
      passed: userAOnlyOwn,
      detail: `rows=${userAAct.rows.length}`,
    });

    // Check 3: User A cannot insert personal activity owned by User B (42501)
    let insertBlocked = false;
    let insertCode = 'none';
    await client.query('SAVEPOINT rls_insert_check');
    try {
      await client.query(
        `INSERT INTO personal_activities (user_id, product_id, tool_id, rule_version, title, snapshot)
         VALUES ($1, 'tic', 'hours', 'r46', 'Invasao', '{}'::jsonb)`,
        [userB],
      );
    } catch (err) {
      const pgCode =
        typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : 'error';
      insertCode = pgCode;
      insertBlocked = pgCode === '42501';
    } finally {
      await client.query('ROLLBACK TO SAVEPOINT rls_insert_check');
    }
    checks.push({
      name: 'personal_activity_cross_user_insert_blocked',
      passed: insertBlocked,
      detail: `pg_code=${insertCode}`,
    });

    // Check 4: User A with Org A context sees Org A
    await client.query(`SELECT set_config('app.current_org_id', $1, true)`, [orgA]);
    const userAOrgA = await client.query<{ id: string }>(`SELECT id FROM organizations`);
    checks.push({
      name: 'active_member_sees_own_org',
      passed: userAOrgA.rows.length === 1 && userAOrgA.rows[0]?.id === orgA,
      detail: `rows=${userAOrgA.rows.length}`,
    });

    // Check 5: User A with Org B context sees 0 rows
    await client.query(`SELECT set_config('app.current_org_id', $1, true)`, [orgB]);
    const userAOrgB = await client.query<{ id: string }>(`SELECT id FROM organizations`);
    checks.push({
      name: 'cross_tenant_org_denied',
      passed: userAOrgB.rows.length === 0,
      detail: `rows=${userAOrgB.rows.length}`,
    });

    // Check 6: User B (revoked membership in Org A) sees 0 rows in Org A
    await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userB]);
    await client.query(`SELECT set_config('app.current_org_id', $1, true)`, [orgA]);
    const revokedOrgA = await client.query<{ id: string }>(`SELECT id FROM organizations`);
    checks.push({
      name: 'revoked_member_denied',
      passed: revokedOrgA.rows.length === 0,
      detail: `rows=${revokedOrgA.rows.length}`,
    });

    return {
      passed: checks.every((check) => check.passed),
      checks,
    };
  } finally {
    await client.query('ROLLBACK');
  }
}
