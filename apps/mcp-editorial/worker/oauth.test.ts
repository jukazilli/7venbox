import { describe, expect, it } from 'vitest';
import {
  buildAuthorizationServerMetadata,
  buildProtectedResourceMetadata,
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
});
