import { describe, expect, it, vi } from 'vitest';
import {
  MCP_PROTOCOL_VERSION,
  MCP_TOOLS,
  dispatchMcpJsonRpc,
  suggestEditorialSlots,
  type McpTokenContext,
} from './protocol.ts';

const READ_TOKEN: McpTokenContext = {
  tokenId: 't-1',
  clientName: 'Test Client',
  scopes: ['editorial:read'],
  allowedProducts: ['tic'],
};

describe('mcp-editorial protocol & authorization', () => {
  it('handles initialize and lists exactly 13 scoped tools without SQL/human-only tools', async () => {
    const init = await dispatchMcpJsonRpc(
      { jsonrpc: '2.0', id: 1, method: 'initialize' },
      READ_TOKEN,
      {},
    );
    expect(init?.result).toMatchObject({ protocolVersion: MCP_PROTOCOL_VERSION });

    const list = await dispatchMcpJsonRpc(
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      READ_TOKEN,
      {},
    );
    const tools = (list?.result as { tools: { name: string }[] }).tools;
    expect(tools).toHaveLength(13);
    expect(MCP_TOOLS.map((t) => t.name)).toContain('consultar_diretrizes_blog');
    expect(MCP_TOOLS.map((t) => t.name)).toContain('diagnosticar_seo_artigo');
    expect(MCP_TOOLS.map((t) => t.name)).not.toContain('execute_sql');
    expect(MCP_TOOLS.map((t) => t.name)).not.toContain('approve_revision');
  });

  it('blocks human-only actions independent of client prompt', async () => {
    for (const action of ['approve_revision', 'publish_unapproved', 'execute_sql']) {
      const res = await dispatchMcpJsonRpc(
        {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: { name: action, arguments: { productId: 'tic' } },
        },
        {
          ...READ_TOKEN,
          scopes: ['editorial:read', 'draft:write', 'draft:submit', 'schedule:write'],
        },
        {},
      );
      const result = res?.result as { isError: boolean; content: { text: string }[] };
      expect(result.isError).toBe(true);
      expect(result.content[0]?.text).toContain('HUMAN_ONLY_ACTION');
    }
  });

  it('rejects wrong scope and unauthorized product before executing tool', async () => {
    const spy = vi.fn().mockResolvedValue({ ok: true });

    const scopeDenied = await dispatchMcpJsonRpc(
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'criar_rascunho', arguments: { productId: 'tic' } },
      },
      READ_TOKEN,
      { criar_rascunho: spy },
    );
    expect((scopeDenied?.result as { isError: boolean }).isError).toBe(true);
    expect((scopeDenied?.result as { content: { text: string }[] }).content[0]?.text).toContain(
      'MCP_SCOPE_DENIED',
    );
    expect(spy).not.toHaveBeenCalled();

    const prodDenied = await dispatchMcpJsonRpc(
      {
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: { name: 'listar_pautas', arguments: { productId: 'festi' } },
      },
      READ_TOKEN,
      { listar_pautas: spy },
    );
    expect((prodDenied?.result as { isError: boolean }).isError).toBe(true);
    expect((prodDenied?.result as { content: { text: string }[] }).content[0]?.text).toContain(
      'MCP_PRODUCT_DENIED',
    );
    expect(spy).not.toHaveBeenCalled();
  });

  it('accepts myfitpenpal in tool schemas and allows authorized token access', async () => {
    const listar = MCP_TOOLS.find((t) => t.name === 'listar_pautas');
    const props = (listar?.inputSchema as { properties: { productId: { enum: string[] } } })
      .properties;
    expect(props.productId.enum).toContain('myfitpenpal');

    const spy = vi.fn().mockResolvedValue({ items: [] });
    const res = await dispatchMcpJsonRpc(
      {
        jsonrpc: '2.0',
        id: 6,
        method: 'tools/call',
        params: { name: 'listar_pautas', arguments: { productId: 'myfitpenpal' } },
      },
      {
        ...READ_TOKEN,
        allowedProducts: ['tic', 'myfitpenpal'],
      },
      { listar_pautas: spy },
    );
    expect((res?.result as { isError?: boolean }).isError).toBeUndefined();
    expect(spy).toHaveBeenCalledOnce();
  });

  it('generates Tuesday/Thursday 09:00 and hourly America/Sao_Paulo slots', () => {
    const slots = suggestEditorialSlots(
      ['2026-12-29T12:00:00.000Z'],
      2,
      '2026-12-25T15:00:00.000Z',
    );
    expect(slots).toHaveLength(2);
    expect(slots[0]?.localDateTime).not.toBe('2026-12-29T09:00');
    expect(slots[0]?.publishAtUtcIso.endsWith('T12:00:00.000Z')).toBe(true);
    expect(slots[0]?.timeZone).toBe('America/Sao_Paulo');

    const hourly = suggestEditorialSlots([], 3, '2026-12-26T20:15:00.000Z', 'hourly');
    expect(hourly).toHaveLength(3);
    expect(hourly[0]?.localDateTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:00$/);
  });

  it('allows consultar_diretrizes_blog without productId even if token lacks tic', async () => {
    const spy = vi.fn().mockResolvedValue({ blogs: [] });
    const res = await dispatchMcpJsonRpc(
      {
        jsonrpc: '2.0',
        id: 7,
        method: 'tools/call',
        params: { name: 'consultar_diretrizes_blog', arguments: {} },
      },
      {
        ...READ_TOKEN,
        allowedProducts: ['myfitpenpal'],
      },
      { consultar_diretrizes_blog: spy },
    );
    expect((res?.result as { isError?: boolean }).isError).toBeUndefined();
    expect(spy).toHaveBeenCalledOnce();
  });
});
