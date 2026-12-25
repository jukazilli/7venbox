import { loadRootEnv, maskDatabaseUrl, resolveDatabaseConfig } from './env.ts';
import { createDirectClient } from './migrator.ts';

const VALID_ROLES = new Set(['owner', 'editor', 'viewer']);

async function main(): Promise<void> {
  const command = process.argv[2];
  const email = (process.argv[3] ?? '').trim().toLowerCase();
  const role = (process.argv[4] ?? '').trim().toLowerCase();

  if (command !== 'grant' || !email.includes('@') || !VALID_ROLES.has(role)) {
    throw new Error('Uso: node packages/db/src/admin-cli.ts grant <email> <owner|editor|viewer>');
  }

  loadRootEnv();
  const config = resolveDatabaseConfig();
  const client = createDirectClient(config.directUrl);
  console.log(`target: ${maskDatabaseUrl(config.directUrl)}`);

  await client.connect();
  try {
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
  } finally {
    await client.end();
  }
}

main().catch((err: unknown) => {
  console.error(`erro: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
