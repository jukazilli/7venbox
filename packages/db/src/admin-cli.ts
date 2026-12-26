import crypto from 'node:crypto';
import {
  loadRootEnv,
  maskDatabaseUrl,
  parseEnvFlag,
  resolveDatabaseConfig,
  resolveEnvFilename,
} from './env.ts';
import { createDirectClient } from './migrator.ts';

const VALID_ROLES = new Set(['owner', 'editor', 'viewer']);
const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_SALT_BYTES = 16;
const PBKDF2_KEY_BYTES = 32;

function hashPasswordNodeCompatible(password: string): string {
  const salt = crypto.randomBytes(PBKDF2_SALT_BYTES);
  const derived = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, PBKDF2_KEY_BYTES, 'sha256');
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const envName = parseEnvFlag(args);
  const positional = args.filter((arg) => !arg.startsWith('--'));
  const command = positional[0];
  const email = (positional[1] ?? '').trim().toLowerCase();

  if (command !== 'grant' && command !== 'bootstrap-owner') {
    throw new Error(
      'Uso:\n  node packages/db/src/admin-cli.ts grant <email> <owner|editor|viewer> [--env=staging|test|production]\n  node packages/db/src/admin-cli.ts bootstrap-owner <email> <nome> [--env=staging|test|production]',
    );
  }
  if (!email.includes('@')) {
    throw new Error('Informe um e-mail válido.');
  }

  const filename = resolveEnvFilename(envName);
  const loaded = loadRootEnv(process.cwd(), envName);
  const config = resolveDatabaseConfig();
  const client = createDirectClient(config.directUrl);
  console.log(`env: ${envName} (${loaded ? `${filename} carregado` : 'variáveis do processo'})`);
  console.log(`target: ${maskDatabaseUrl(config.directUrl)}`);

  await client.connect();
  try {
    if (command === 'grant') {
      const role = (positional[2] ?? '').trim().toLowerCase();
      if (!VALID_ROLES.has(role)) {
        throw new Error('Papel inválido. Use: owner | editor | viewer');
      }

      const userRes = await client.query<{ id: string; email: string }>(
        `SELECT id, email FROM users WHERE lower(email) = $1 AND deleted_at IS NULL LIMIT 1`,
        [email],
      );
      const user = userRes.rows[0];
      if (!user) {
        throw new Error('Usuário não encontrado na tabela users.');
      }

      await client.query(
        `INSERT INTO editorial_admin_roles (user_id, email, role, status)
         VALUES ($1, $2, $3, 'active')
         ON CONFLICT (user_id)
         DO UPDATE SET email = EXCLUDED.email, role = EXCLUDED.role, status = 'active', updated_at = now()`,
        [user.id, email, role],
      );

      console.log(`papel administrativo concedido: role=${role}`);
      return;
    }

    const displayName = (positional[2] ?? '').trim();
    const initialPassword = process.env.OWNER_INITIAL_PASSWORD ?? '';
    if (displayName.length < 1 || displayName.length > 120) {
      throw new Error('Informe um nome válido para bootstrap-owner.');
    }
    if (initialPassword.length < 8 || initialPassword.length > 256) {
      throw new Error(
        'Defina OWNER_INITIAL_PASSWORD (>= 8 caracteres) no ambiente antes de rodar bootstrap-owner (nunca passe a senha na linha de comando).',
      );
    }

    const passwordHash = hashPasswordNodeCompatible(initialPassword);

    await client.query('BEGIN');
    try {
      const existing = await client.query<{ id: string }>(
        `SELECT id FROM users WHERE lower(email) = $1 AND deleted_at IS NULL LIMIT 1`,
        [email],
      );
      let userId = existing.rows[0]?.id;
      if (!userId) {
        const created = await client.query<{ id: string }>(
          `INSERT INTO users (email, email_verified, display_name)
           VALUES ($1, true, $2)
           RETURNING id`,
          [email, displayName],
        );
        userId = created.rows[0]?.id;
      } else {
        await client.query(
          `UPDATE users SET display_name = $2, email_verified = true, updated_at = now() WHERE id = $1`,
          [userId, displayName],
        );
      }

      if (!userId) {
        throw new Error('Falha ao criar/localizar usuário owner.');
      }

      await client.query(
        `INSERT INTO user_credentials (user_id, password_hash)
         VALUES ($1, $2)
         ON CONFLICT (user_id)
         DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = now()`,
        [userId, passwordHash],
      );

      await client.query(
        `INSERT INTO editorial_admin_roles (user_id, email, role, status)
         VALUES ($1, $2, 'owner', 'active')
         ON CONFLICT (user_id)
         DO UPDATE SET email = EXCLUDED.email, role = 'owner', status = 'active', updated_at = now()`,
        [userId, email],
      );

      await client.query('COMMIT');
      console.log(`owner criado/atualizado com sucesso em ${envName}: ${email}`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  } finally {
    await client.end();
  }
}

main().catch((err: unknown) => {
  console.error(`erro: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
