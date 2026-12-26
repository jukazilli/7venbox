import { Client } from 'pg';
import type { ProductId } from '@7venbox/auth-core';

export interface Env {
  readonly ASSETS: Fetcher;
  readonly HYPERDRIVE: Hyperdrive;
  readonly PRODUCT_ID: ProductId;
  readonly ALLOWED_ORIGINS: string;
  readonly ACCOUNT_URL?: string;
}

const MIN_PUBLIC_RATING_COUNT = 10;
const DEFAULT_ACCOUNT_URL = 'https://account.satortenet.com';

const API_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders: Readonly<Record<string, string>> = {},
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...API_SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

function getAccountOrigin(env: Env): string {
  return (env.ACCOUNT_URL?.trim() || DEFAULT_ACCOUNT_URL).replace(/\/+$/, '');
}

async function withDbClient<T>(env: Env, fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({
    connectionString: env.HYPERDRIVE.connectionString,
  });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function handleHealth(env: Env): Promise<Response> {
  try {
    const dbCheck = await withDbClient(env, async (client) => {
      const res = await client.query<{ ok: number }>('SELECT 1 AS ok');
      return res.rows[0]?.ok === 1;
    });
    return jsonResponse({
      ok: dbCheck,
      service: 'satortenet-hub',
      db: dbCheck ? 'connected' : 'error',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'hub_health_error', message: String(err) }));
    return jsonResponse(
      {
        ok: false,
        service: 'satortenet-hub',
        db: 'unavailable',
        timestamp: new Date().toISOString(),
      },
      503,
    );
  }
}

async function handleRatingsSummary(env: Env): Promise<Response> {
  try {
    const summary = await withDbClient(env, async (client) => {
      await client.query('BEGIN');
      try {
        await client.query('SET LOCAL ROLE satortenet_app');
        const res = await client.query<{
          product_id: string;
          count: number;
          avg: number | null;
        }>(
          `SELECT product_id, COUNT(*)::int AS count, AVG(value)::float AS avg
             FROM tool_ratings
            WHERE status = 'active'
            GROUP BY product_id`,
        );
        await client.query('COMMIT');

        const result: Record<
          string,
          { readonly total: number; readonly media: number | null; readonly minPublicCount: number }
        > = {
          tic: { total: 0, media: null, minPublicCount: MIN_PUBLIC_RATING_COUNT },
        };

        for (const row of res.rows) {
          const total = row.count ?? 0;
          const media =
            total >= MIN_PUBLIC_RATING_COUNT && row.avg !== null
              ? Number(row.avg.toFixed(1))
              : null;
          result[row.product_id] = {
            total,
            media,
            minPublicCount: MIN_PUBLIC_RATING_COUNT,
          };
        }

        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    });

    return jsonResponse(summary);
  } catch (err) {
    console.error(JSON.stringify({ event: 'hub_ratings_summary_error', message: String(err) }));
    return jsonResponse({
      tic: { total: 0, media: null, minPublicCount: MIN_PUBLIC_RATING_COUNT },
    });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.hostname === 'www.satortenet.com') {
      return Response.redirect(`https://satortenet.com${url.pathname}${url.search}`, 301);
    }

    const accountOrigin = getAccountOrigin(env);
    if (url.pathname === '/entrar' || url.pathname === '/entrar/') {
      return Response.redirect(`${accountOrigin}/entrar`, 302);
    }
    if (url.pathname === '/criar-conta' || url.pathname === '/criar-conta/') {
      return Response.redirect(`${accountOrigin}/criar-conta`, 302);
    }
    if (url.pathname === '/minha-conta' || url.pathname === '/minha-conta/') {
      return Response.redirect(`${accountOrigin}/`, 302);
    }

    if (url.pathname === '/api/v1/health' && request.method === 'GET') {
      return handleHealth(env);
    }
    if (url.pathname === '/api/v1/ratings-summary' && request.method === 'GET') {
      return handleRatingsSummary(env);
    }
    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Rota de API não encontrada.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
