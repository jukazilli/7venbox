import { Client } from 'pg';
import { hashOpaqueToken } from '@7venbox/auth-core';
import {
  buildAuthorizationServerMetadata,
  buildProtectedResourceMetadata,
  handleOAuthAuthorizeGet,
  handleOAuthAuthorizePost,
  handleOAuthRegister,
  handleOAuthToken,
} from './oauth.ts';
import { dispatchMcpJsonRpc, type JsonRpcRequest, type McpTokenContext } from './protocol.ts';
import { createMcpExecutors } from './tools.ts';

export interface McpEnv {
  readonly HYPERDRIVE: Hyperdrive;
  readonly RESOURCE_URL: string;
}

const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, Mcp-Session-Id',
};

function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders: Readonly<Record<string, string>> = {},
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

async function withDb<T>(env: McpEnv, fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: env.HYPERDRIVE.connectionString });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function authenticateBearerToken(
  client: Client,
  request: Request,
): Promise<McpTokenContext | null> {
  const header = request.headers.get('Authorization') ?? '';
  if (!header.startsWith('Bearer ')) {
    return null;
  }
  const rawToken = header.slice('Bearer '.length).trim();
  if (rawToken.length < 24) {
    return null;
  }
  const tokenHash = await hashOpaqueToken(rawToken);
  const res = await client.query<{
    id: string;
    scopes: string[];
    allowed_products: string[];
    client_name: string;
  }>(
    `SELECT t.id, t.scopes, t.allowed_products, c.name AS client_name
       FROM editorial_oauth_tokens t
       JOIN editorial_oauth_clients c ON c.id = t.client_id
      WHERE t.token_hash = $1
        AND t.revoked_at IS NULL
        AND t.expires_at > now()
        AND c.status = 'active'
      LIMIT 1`,
    [tokenHash],
  );
  const row = res.rows[0];
  if (!row) {
    return null;
  }
  await client.query(`UPDATE editorial_oauth_tokens SET last_used_at = now() WHERE id = $1`, [
    row.id,
  ]);
  return {
    tokenId: row.id,
    clientName: row.client_name,
    scopes: row.scopes,
    allowedProducts: row.allowed_products,
  };
}

export default {
  async fetch(request: Request, env: McpEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/robots.txt' && request.method === 'GET') {
      return new Response('User-agent: *\nDisallow: /\n', {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS },
      });
    }

    if (url.pathname === '/api/v1/health' && (request.method === 'GET' || request.method === 'HEAD')) {
      try {
        const ok = await withDb(env, async (client) => {
          const res = await client.query<{ ok: number }>('SELECT 1 AS ok');
          return res.rows[0]?.ok === 1;
        });
        if (request.method === 'HEAD') {
          return new Response(null, { status: ok ? 200 : 503, headers: SECURITY_HEADERS });
        }
        return jsonResponse({
          ok,
          service: 'satortenet-mcp-editorial',
          db: ok ? 'connected' : 'error',
          timestamp: new Date().toISOString(),
        });
      } catch {
        if (request.method === 'HEAD') {
          return new Response(null, { status: 503, headers: SECURITY_HEADERS });
        }
        return jsonResponse(
          { ok: false, service: 'satortenet-mcp-editorial', db: 'unavailable' },
          503,
        );
      }
    }

    if (
      (url.pathname === '/.well-known/oauth-protected-resource' ||
        url.pathname === '/.well-known/oauth-protected-resource/editorial/mcp') &&
      request.method === 'GET'
    ) {
      return jsonResponse(buildProtectedResourceMetadata(url.origin, env.RESOURCE_URL));
    }

    if (url.pathname === '/.well-known/oauth-authorization-server' && request.method === 'GET') {
      return jsonResponse(buildAuthorizationServerMetadata(url.origin));
    }

    if (
      request.method === 'OPTIONS' &&
      (url.pathname === '/editorial/mcp' ||
        url.pathname === '/.well-known/oauth-protected-resource' ||
        url.pathname === '/.well-known/oauth-protected-resource/editorial/mcp' ||
        url.pathname === '/.well-known/oauth-authorization-server' ||
        url.pathname === '/oauth/register' ||
        url.pathname === '/oauth/token')
    ) {
      return new Response(null, { status: 204, headers: SECURITY_HEADERS });
    }

    if (url.pathname === '/oauth/register' && request.method === 'POST') {
      try {
        return await withDb(env, (client) => handleOAuthRegister(request, client));
      } catch (err) {
        console.error(
          JSON.stringify({ event: 'mcp_oauth_error', route: url.pathname, message: String(err) }),
        );
        return jsonResponse(
          { error: 'server_error', error_description: 'Erro interno ao registrar cliente OAuth.' },
          500,
        );
      }
    }

    if (url.pathname === '/oauth/authorize' && request.method === 'GET') {
      try {
        return await withDb(env, (client) => handleOAuthAuthorizeGet(request, client, url));
      } catch (err) {
        console.error(
          JSON.stringify({ event: 'mcp_oauth_error', route: url.pathname, message: String(err) }),
        );
        return new Response(
          '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" /><title>Erro temporário</title></head><body><h1>Erro temporário ao abrir autorização OAuth.</h1><p>Tente novamente em instantes.</p></body></html>',
          {
            status: 500,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'no-store',
              'X-Robots-Tag': 'noindex, nofollow',
              'X-Content-Type-Options': 'nosniff',
            },
          },
        );
      }
    }

    if (url.pathname === '/oauth/authorize' && request.method === 'POST') {
      try {
        return await withDb(env, (client) => handleOAuthAuthorizePost(request, client));
      } catch (err) {
        console.error(
          JSON.stringify({ event: 'mcp_oauth_error', route: url.pathname, message: String(err) }),
        );
        return new Response(
          '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" /><title>Erro temporário</title></head><body><h1>Erro temporário ao processar autorização OAuth.</h1><p>Tente novamente em instantes.</p></body></html>',
          {
            status: 500,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'no-store',
              'X-Robots-Tag': 'noindex, nofollow',
              'X-Content-Type-Options': 'nosniff',
            },
          },
        );
      }
    }

    if (url.pathname === '/oauth/token' && request.method === 'POST') {
      try {
        return await withDb(env, (client) => handleOAuthToken(request, client));
      } catch (err) {
        console.error(
          JSON.stringify({ event: 'mcp_oauth_error', route: url.pathname, message: String(err) }),
        );
        return jsonResponse(
          { error: 'server_error', error_description: 'Erro interno ao emitir token OAuth.' },
          500,
        );
      }
    }

    if (url.pathname === '/editorial/mcp' && request.method === 'GET') {
      return new Response(JSON.stringify({ error: 'Use POST (Streamable HTTP stateless).' }), {
        status: 405,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          Allow: 'POST, OPTIONS',
          ...SECURITY_HEADERS,
        },
      });
    }

    if (url.pathname === '/editorial/mcp' && request.method === 'POST') {
      return withDb(env, async (client) => {
        const token = await authenticateBearerToken(client, request);
        if (!token) {
          return jsonResponse(
            { error: 'Token OAuth MCP ausente, inválido, expirado ou revogado.' },
            401,
            {
              'WWW-Authenticate': `Bearer realm="satortenet-editorial-mcp", resource_metadata="${url.origin}/.well-known/oauth-protected-resource"`,
            },
          );
        }

        let rpc: JsonRpcRequest;
        try {
          rpc = (await request.json()) as JsonRpcRequest;
        } catch {
          return jsonResponse(
            { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido.' } },
            400,
          );
        }

        const executors = createMcpExecutors(client);
        const result = await dispatchMcpJsonRpc(rpc, token, executors);
        if (result === null) {
          return new Response(null, { status: 202, headers: SECURITY_HEADERS });
        }
        return jsonResponse(result, 200);
      });
    }

    return jsonResponse({ error: 'Rota MCP não encontrada.' }, 404);
  },
} satisfies ExportedHandler<McpEnv>;
