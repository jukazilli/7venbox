import { Client } from 'pg';
import type { ProductId } from '@7venbox/auth-core';

export interface Env {
  readonly ASSETS: Fetcher;
  readonly HYPERDRIVE: Hyperdrive;
  readonly ACCOUNT_SERVICE?: Fetcher;
  readonly PRODUCT_ID: ProductId;
  readonly ALLOWED_ORIGINS: string;
  readonly ACCOUNT_URL?: string;
}

const MIN_PUBLIC_RATING_COUNT = 10;
const DEFAULT_ACCOUNT_URL = 'https://account.satortenet.com';
const CONTACT_RATE_WINDOW_MS = 10 * 60 * 1000;
const CONTACT_RATE_MAX = 5;
const contactRateMap = new Map<string, number[]>();

const CONTACT_ALLOWED_TOPICS = new Set([
  'Dúvida geral',
  'Suporte Tic',
  'Suporte Rekfy',
  'Suporte MyFitPenPal',
  'Privacidade / LGPD',
  'Parcerias',
]);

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

function isOriginAllowed(request: Request, url: URL, env: Env): boolean {
  const origin = request.headers.get('Origin')?.trim();
  if (!origin) return true;
  if (origin === url.origin) return true;
  const allowlist = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return allowlist.includes(origin);
}

function checkContactRateLimit(ip: string): boolean {
  const now = Date.now();
  const recent = (contactRateMap.get(ip) ?? []).filter((ts) => now - ts < CONTACT_RATE_WINDOW_MS);
  if (recent.length >= CONTACT_RATE_MAX) {
    contactRateMap.set(ip, recent);
    return false;
  }
  recent.push(now);
  contactRateMap.set(ip, recent);
  if (contactRateMap.size > 500) {
    for (const [k, v] of contactRateMap) {
      if (v.every((ts) => now - ts >= CONTACT_RATE_WINDOW_MS)) {
        contactRateMap.delete(k);
      }
    }
  }
  return true;
}

async function handleContactSubmit(request: Request, url: URL, env: Env): Promise<Response> {
  if (!isOriginAllowed(request, url, env)) {
    return jsonResponse({ ok: false, error: 'Origem não autorizada.' }, 403);
  }
  const contentLength = Number(request.headers.get('Content-Length') ?? '0');
  if (contentLength > 8192) {
    return jsonResponse({ ok: false, error: 'Mensagem muito grande.' }, 413);
  }

  let body: Record<string, unknown> | null = null;
  try {
    const raw = await request.text();
    if (raw.length > 8192) {
      return jsonResponse({ ok: false, error: 'Mensagem muito grande.' }, 413);
    }
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'Requisição inválida.' }, 400);
  }

  // Honeypot silent drop
  const honeypot = typeof body?.website === 'string' ? body.website.trim() : '';
  if (honeypot.length > 0) {
    return jsonResponse({
      ok: true,
      message: 'Mensagem recebida. Responderemos em até 2 dias úteis.',
    });
  }

  const ip = request.headers.get('CF-Connecting-IP')?.trim() || 'unknown';
  if (!checkContactRateLimit(ip)) {
    return jsonResponse(
      { ok: false, error: 'Muitos envios seguidos. Aguarde alguns minutos e tente novamente.' },
      429,
    );
  }

  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const topic = typeof body?.topic === 'string' ? body.topic.trim() : '';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';

  if (name.length < 2 || name.length > 100) {
    return jsonResponse({ ok: false, error: 'Informe seu nome (mínimo 2 caracteres).' }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 180) {
    return jsonResponse({ ok: false, error: 'Informe um e-mail válido para resposta.' }, 400);
  }
  if (!CONTACT_ALLOWED_TOPICS.has(topic)) {
    return jsonResponse({ ok: false, error: 'Selecione um assunto válido.' }, 400);
  }
  if (message.length < 15 || message.length > 2500) {
    return jsonResponse(
      { ok: false, error: 'Escreva uma mensagem com pelo menos 15 caracteres.' },
      400,
    );
  }

  if (!env.ACCOUNT_SERVICE) {
    return jsonResponse(
      { ok: false, error: 'Serviço de atendimento indisponível no momento.' },
      503,
    );
  }

  try {
    const upstream = await env.ACCOUNT_SERVICE.fetch(
      'https://account.internal/api/v1/internal/contact/send',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          topic,
          message,
          sourcePath: '/contato/',
        }),
      },
    );
    if (!upstream.ok) {
      const errData = (await upstream.json().catch(() => null)) as { error?: string } | null;
      return jsonResponse(
        {
          ok: false,
          error:
            errData?.error || 'Não foi possível enviar sua mensagem agora. Tente em instantes.',
        },
        upstream.status >= 500 ? 503 : upstream.status,
      );
    }
    return jsonResponse({
      ok: true,
      message: 'Mensagem recebida. Responderemos no seu e-mail em até 2 dias úteis.',
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'hub_contact_proxy_error', message: String(err) }));
    return jsonResponse(
      { ok: false, error: 'Não foi possível enviar sua mensagem agora. Tente em instantes.' },
      503,
    );
  }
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
          festi: { total: 0, media: null, minPublicCount: MIN_PUBLIC_RATING_COUNT },
          likify: { total: 0, media: null, minPublicCount: MIN_PUBLIC_RATING_COUNT },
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
    if (url.pathname === '/api/v1/contact' && request.method === 'POST') {
      return handleContactSubmit(request, url, env);
    }
    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Rota de API não encontrada.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
