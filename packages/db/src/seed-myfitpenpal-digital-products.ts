import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import {
  normalizePgConnectionString,
  parseEnvFlag,
  resolveDatabaseConfig,
  resolveEnvFilename,
} from './index.ts';

interface DigitalProductSeed {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly r2Key: string;
  readonly priceCents: number;
  readonly status: 'draft' | 'published' | 'archived';
}

const PRODUCTS: readonly DigitalProductSeed[] = [
  {
    slug: '10-cafes-da-manha-rotina-canetas',
    title: '10 cafés da manhã práticos (Rotina com canetas)',
    description:
      'Guia digital em PDF (13 páginas A4) com 10 cafés da manhã brasileiros de baixo volume, foco proteico e cálculo TACO/TBCA.',
    r2Key: 'myfitpenpal/pdfs/myfitpenpal-10-cafes-da-manha-rotina-canetas.pdf',
    priceCents: 1490,
    status: 'published',
  },
  {
    slug: '10-almocos-e-jantares-leves-rotina-canetas',
    title: '10 almoços e jantares leves (Rotina com canetas)',
    description:
      'Guia digital em PDF (13 páginas A4) com 10 pratos principais brasileiros com proteína em baixo volume, baixa gordura adicionada e cálculo TACO/TBCA.',
    r2Key: 'myfitpenpal/pdfs/myfitpenpal-10-almocos-e-jantares-leves-rotina-canetas.pdf',
    priceCents: 1490,
    status: 'published',
  },
  {
    slug: '10-lanches-shakes-doces-leves-rotina-canetas',
    title: '10 lanches, shakes e doces leves (Rotina com canetas)',
    description:
      'Guia digital em PDF (13 páginas A4) com 10 opções frias, líquidas, salgadas e doces leves para dias de pouco apetite e cálculo TACO/TBCA.',
    r2Key: 'myfitpenpal/pdfs/myfitpenpal-10-lanches-shakes-doces-leves-rotina-canetas.pdf',
    priceCents: 1490,
    status: 'published',
  },
];

function loadEnv(envName: 'staging' | 'test' | 'production'): void {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const envFile = resolveEnvFilename(envName);
  const fullPath = path.join(repoRoot, envFile);
  if (fs.existsSync(fullPath)) {
    process.loadEnvFile(fullPath);
  }
}

async function main(): Promise<void> {
  const envName = parseEnvFlag(process.argv.slice(2));
  loadEnv(envName);
  const { directUrl } = resolveDatabaseConfig(process.env);

  const client = new pg.Client({
    connectionString: normalizePgConnectionString(directUrl),
    ssl: { rejectUnauthorized: true },
  });
  await client.connect();

  try {
    for (const p of PRODUCTS) {
      await client.query(
        `INSERT INTO digital_products (
           product_id, slug, title, description, r2_key, price_cents, status
         ) VALUES ('myfitpenpal', $1, $2, $3, $4, $5, $6)
         ON CONFLICT (slug) DO UPDATE SET
           title = EXCLUDED.title,
           description = EXCLUDED.description,
           r2_key = EXCLUDED.r2_key,
           price_cents = EXCLUDED.price_cents,
           status = EXCLUDED.status,
           updated_at = now()`,
        [p.slug, p.title, p.description, p.r2Key, p.priceCents, p.status],
      );
    }

    const res = await client.query<{ slug: string; status: string; price_cents: number; r2_key: string }>(
      `SELECT slug, status, price_cents, r2_key
         FROM digital_products
        WHERE product_id = 'myfitpenpal'
        ORDER BY created_at ASC`,
    );
    console.log(`SEED_DIGITAL_PRODUCTS_OK env=${envName} count=${res.rows.length}`);
    for (const row of res.rows) {
      console.log(`- ${row.slug} | status=${row.status} | R$ ${(row.price_cents / 100).toFixed(2)} | ${row.r2_key}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('SEED_DIGITAL_PRODUCTS_ERROR:', err instanceof Error ? err.message : err);
  process.exit(1);
});
