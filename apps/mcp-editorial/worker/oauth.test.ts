import type { Client } from 'pg';
import { describe, expect, it, vi } from 'vitest';
import { hashPassword } from '@7venbox/auth-core';
import {
  OAUTH_CSRF_COOKIE_NAME,
  buildAuthorizationServerMetadata,
  buildOAuthConsentHeaders,
  buildProtectedResourceMetadata,
  handleOAuthAuthorizePost,
  isAllowedOAuthRedirectUri,
  parseRequestedScopes,
} from './oauth.ts';

describe('mcp-editorial OAuth 2.1 helpers', () => {
  it('allows only trusted OAuth redirect URIs', () => {
    expect(isAllowedOAuthRedirectUri('https://chatgpt.com/connector_platform_oauth_redirect')).toBe(
      true,
    );
    expect(isAllowedOAuthRedirectUri('https://chat.openai.com/aip/callback')).toBe(true);
    expect(isAllowedOAuthRedirectUri('https://sub.openai.com/oauth/cb')).toBe(true);
    expect(isAllowedOAuthRedirectUri('https://claude.ai/api/mcp/auth_callback')).toBe(true);
    expect(isAllowedOAuthRedirectUri('http://127.0.0.1:6274/oauth/callback')).toBe(true);
    expect(isAllowedOAuthRedirectUri('http://localhost:3000/callback')).toBe(true);

    expect(isAllowedOAuthRedirectUri('https://evil.example/callback')).toBe(false);
    expect(isAllowedOAuthRedirectUri('http://chatgpt.com/callback')).toBe(false);
    expect(isAllowedOAuthRedirectUri('javascript:alert(1)')).toBe(false);
    expect(isAllowedOAuthRedirectUri('https://chatgpt.com/cb#fragment')).toBe(false);
    expect(isAllowedOAuthRedirectUri('https://user:pass@chatgpt.com/cb')).toBe(false);
  });

  it('builds RFC 9728 protected resource and RFC 8414 authorization server metadata', () => {
    const prm = buildProtectedResourceMetadata(
      'https://mcp.satortenet.com',
      'https://mcp.satortenet.com/editorial/mcp',
    );
    expect(prm.authorization_servers).toEqual(['https://mcp.satortenet.com']);
    expect(prm.resource).toBe('https://mcp.satortenet.com/editorial/mcp');
    expect(prm.bearer_methods_supported).toEqual(['header']);

    const asm = buildAuthorizationServerMetadata('https://mcp.satortenet.com');
    expect(asm.registration_endpoint).toBe('https://mcp.satortenet.com/oauth/register');
    expect(asm.authorization_endpoint).toBe('https://mcp.satortenet.com/oauth/authorize');
    expect(asm.token_endpoint).toBe('https://mcp.satortenet.com/oauth/token');
    expect(asm.code_challenge_methods_supported).toEqual(['S256']);
  });

  it('filters requested scopes safely', () => {
    expect(parseRequestedScopes(null)).toContain('editorial:read');
    expect(parseRequestedScopes('editorial:read draft:write invalid:scope')).toEqual([
      'editorial:read',
      'draft:write',
    ]);
    expect(parseRequestedScopes('invalid:only')).toContain('editorial:read');
  });

  it('joins user_credentials, toggles role properly, and handles valid/invalid passwords on POST /oauth/authorize', async () => {
    const validHash = await hashPassword('CorrectHorseBattery1!');
    const csrf = 'csrf_token_value_12345678901234567890';
    const challenge = 'a'.repeat(43);
    const redirectUri = 'https://chatgpt.com/connector_platform_oauth_redirect';

    const makeRequest = (password: string) => {
      const form = new URLSearchParams();
      form.set('client_id', 'mcp_client_1');
      form.set('redirect_uri', redirectUri);
      form.set('state', 'xyz123');
      form.set('code_challenge', challenge);
      form.set('code_challenge_method', 'S256');
      form.set('csrf_token', csrf);
      form.set('email', 'owner@satortenet.com');
      form.set('password', password);
      form.append('products', 'tic');
      form.append('scopes', 'editorial:read');
      return new Request('https://mcp.satortenet.com/oauth/authorize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Cookie: `${OAUTH_CSRF_COOKIE_NAME}=${csrf}`,
        },
        body: form.toString(),
      });
    };

    const queries: string[] = [];
    const mockClient = {
      query: vi.fn(async (sql: string) => {
        queries.push(sql);
        if (sql.includes('FROM editorial_oauth_clients')) {
          return {
            rows: [
              {
                id: '00000000-0000-0000-0000-000000000001',
                name: 'ChatGPT',
                oauth_client_id: 'mcp_client_1',
                redirect_uris: [redirectUri],
                allowed_products: ['tic', 'myfitpenpal', 'rekfy'],
                allowed_scopes: ['editorial:read', 'draft:write'],
                status: 'active',
              },
            ],
          };
        }
        if (sql.includes('FROM users u')) {
          expect(sql).toContain('JOIN user_credentials c ON c.user_id = u.id');
          expect(sql).toContain('c.password_hash');
          expect(sql).not.toContain('u.password_hash');
          expect(sql).toContain("r.status = 'active'");
          return {
            rows: [
              {
                id: '00000000-0000-0000-0000-000000000002',
                email: 'owner@satortenet.com',
                password_hash: validHash,
                role: 'owner',
              },
            ],
          };
        }
        return { rows: [] };
      }),
    } as unknown as Client;

    // Valid credentials -> 302 redirect with code & state
    const okResp = await handleOAuthAuthorizePost(makeRequest('CorrectHorseBattery1!'), mockClient);
    expect(okResp.status).toBe(302);
    const loc = new URL(okResp.headers.get('Location') ?? '');
    expect(loc.origin + loc.pathname).toBe(redirectUri);
    expect(loc.searchParams.get('state')).toBe('xyz123');
    expect((loc.searchParams.get('code') ?? '').length).toBeGreaterThanOrEqual(32);

    const resetIdx = queries.findIndex((q) => q === 'RESET ROLE');
    const usersIdx = queries.findIndex((q) => q.includes('FROM users u'));
    const restoreIdx = queries.findIndex(
      (q, idx) => idx > usersIdx && q === 'SET LOCAL ROLE satortenet_app',
    );
    const insertIdx = queries.findIndex((q) => q.includes('INSERT INTO editorial_oauth_codes'));
    expect(resetIdx).toBeGreaterThan(-1);
    expect(usersIdx).toBeGreaterThan(resetIdx);
    expect(restoreIdx).toBeGreaterThan(usersIdx);
    expect(insertIdx).toBeGreaterThan(restoreIdx);

    // Wrong password -> 401 clean HTML (no 500/1101)
    const badResp = await handleOAuthAuthorizePost(makeRequest('WrongPass!123'), mockClient);
    expect(badResp.status).toBe(401);
    expect(await badResp.text()).toContain('Credenciais inválidas');
  });

  it('allows OAuth 302 redirect origins in CSP form-action without wildcard', () => {
    const chatgptHeaders = buildOAuthConsentHeaders(
      'https://chatgpt.com/connector_platform_oauth_redirect',
    );
    const csp = chatgptHeaders['Content-Security-Policy'] ?? '';
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain('https://chatgpt.com');
    expect(csp).toContain('https://*.openai.com');
    expect(csp).not.toContain('form-action *');

    const localHeaders = buildOAuthConsentHeaders('http://127.0.0.1:6274/callback');
    expect(localHeaders['Content-Security-Policy']).toContain('http://127.0.0.1:6274');
  });
});
