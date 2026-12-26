import { EDITORIAL_PRODUCT_IDS } from '@7venbox/auth-core';
import {
  DEFAULT_EDITORIAL_TIMEZONE,
  EditorialError,
  assertMcpAuthorized,
  isHumanOnlyAction,
  localDateTimeToUtcIso,
  type EditorialProductId,
  type McpScope,
} from '@7venbox/editorial-core';

export const MCP_PROTOCOL_VERSION = '2025-03-26';

export interface McpTokenContext {
  readonly tokenId: string;
  readonly clientName: string;
  readonly scopes: readonly string[];
  readonly allowedProducts: readonly string[];
}

export interface McpToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly requiredScope: McpScope;
  readonly inputSchema: Record<string, unknown>;
}

export interface JsonRpcRequest {
  readonly jsonrpc?: string;
  readonly id?: string | number | null;
  readonly method?: string;
  readonly params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  readonly jsonrpc: '2.0';
  readonly id: string | number | null;
  readonly result?: unknown;
  readonly error?: { readonly code: number; readonly message: string };
}

export type McpToolExecutor = (
  args: Record<string, unknown>,
  token: McpTokenContext,
) => Promise<unknown>;

export const MCP_TOOLS: readonly McpToolDefinition[] = [
  {
    name: 'listar_pautas',
    description: 'Lista artigos e pautas editoriais por produto e status (somente leitura).',
    requiredScope: 'editorial:read',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
        status: { type: 'string' },
      },
      required: ['productId'],
    },
  },
  {
    name: 'consultar_artigo',
    description: 'Consulta detalhes, revisões e agendamentos de um artigo por slug ou ID.',
    requiredScope: 'editorial:read',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
        slug: { type: 'string' },
        articleId: { type: 'string' },
      },
      required: ['productId'],
    },
  },
  {
    name: 'consultar_agenda',
    description: 'Consulta publicações agendadas em UTC e America/Sao_Paulo.',
    requiredScope: 'editorial:read',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
      },
      required: ['productId'],
    },
  },
  {
    name: 'consultar_metricas_agregadas',
    description: 'Retorna contagens agregadas reais do CMS e avaliações (sem PII).',
    requiredScope: 'editorial:read',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
      },
      required: ['productId'],
    },
  },
  {
    name: 'criar_rascunho',
    description: 'Cria um novo rascunho editorial (nunca aprova nem publica diretamente).',
    requiredScope: 'draft:write',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
        title: { type: 'string' },
        slug: { type: 'string' },
        category: { type: 'string' },
        seoDescription: { type: 'string' },
        markdownBody: { type: 'string' },
        ctaHref: { type: 'string' },
        ctaLabel: { type: 'string' },
        coverAlt: { type: 'string' },
        sources: { type: 'array', items: { type: 'object' } },
      },
      required: ['productId', 'title', 'category', 'seoDescription', 'markdownBody'],
    },
  },
  {
    name: 'atualizar_rascunho',
    description:
      'Atualiza rascunho existente ou cria nova revisão draft se a atual já estiver em revisão ou aprovada.',
    requiredScope: 'draft:write',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
        articleId: { type: 'string' },
        expectedRevisionNumber: { type: 'integer' },
        title: { type: 'string' },
        seoDescription: { type: 'string' },
        markdownBody: { type: 'string' },
        coverAlt: { type: 'string' },
        sources: { type: 'array', items: { type: 'object' } },
      },
      required: ['productId', 'articleId', 'title', 'seoDescription', 'markdownBody'],
    },
  },
  {
    name: 'solicitar_revisao',
    description: 'Envia uma revisão em rascunho para fila de revisão humana.',
    requiredScope: 'draft:submit',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
        articleId: { type: 'string' },
      },
      required: ['productId', 'articleId'],
    },
  },
  {
    name: 'sugerir_calendario',
    description:
      'Sugere próximas janelas de terça e quinta às 09:00 (America/Sao_Paulo) sem gravar agenda.',
    requiredScope: 'editorial:read',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
        count: { type: 'integer', minimum: 1, maximum: 12 },
      },
      required: ['productId'],
    },
  },
  {
    name: 'agendar_publicacao',
    description:
      'Agenda exclusivamente uma revisão já aprovada por humano para data futura em UTC.',
    requiredScope: 'schedule:write',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
        articleId: { type: 'string' },
        localDateTime: {
          type: 'string',
          description: 'Formato YYYY-MM-DDTHH:mm em America/Sao_Paulo',
        },
      },
      required: ['productId', 'articleId', 'localDateTime'],
    },
  },
  {
    name: 'reagendar_publicacao',
    description: 'Reagenda um agendamento existente de revisão aprovada para nova data futura.',
    requiredScope: 'schedule:write',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
        scheduleId: { type: 'string' },
        localDateTime: {
          type: 'string',
          description: 'Formato YYYY-MM-DDTHH:mm em America/Sao_Paulo',
        },
      },
      required: ['productId', 'scheduleId', 'localDateTime'],
    },
  },
  {
    name: 'cancelar_agendamento',
    description: 'Cancela um agendamento pendente antes da execução.',
    requiredScope: 'schedule:write',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', enum: [...EDITORIAL_PRODUCT_IDS] },
        scheduleId: { type: 'string' },
      },
      required: ['productId', 'scheduleId'],
    },
  },
];

const TOOL_BY_NAME = new Map(MCP_TOOLS.map((tool) => [tool.name, tool]));
const VALID_PRODUCTS = new Set<string>(EDITORIAL_PRODUCT_IDS);

/**
 * Generates next Tuesday/Thursday 09:00 America/Sao_Paulo candidate slots without mutating the DB.
 */
export function suggestEditorialSlots(
  existingUtcIsoList: readonly string[],
  count: number,
  nowIso: string,
): readonly {
  readonly localDateTime: string;
  readonly publishAtUtcIso: string;
  readonly timeZone: string;
}[] {
  const safeCount = Math.min(Math.max(Math.trunc(count) || 4, 1), 12);
  const occupiedDays = new Set(existingUtcIsoList.map((iso) => iso.slice(0, 10)));
  const cursor = new Date(nowIso);
  cursor.setUTCDate(cursor.getUTCDate() + 1);

  const slots: { localDateTime: string; publishAtUtcIso: string; timeZone: string }[] = [];
  for (let i = 0; i < 90 && slots.length < safeCount; i += 1) {
    const weekday = cursor.getUTCDay(); // 2 = Tue, 4 = Thu
    const isoDate = cursor.toISOString().slice(0, 10);
    if ((weekday === 2 || weekday === 4) && !occupiedDays.has(isoDate)) {
      const localDateTime = `${isoDate}T09:00`;
      const publishAtUtcIso = localDateTimeToUtcIso(localDateTime, DEFAULT_EDITORIAL_TIMEZONE);
      slots.push({
        localDateTime,
        publishAtUtcIso,
        timeZone: DEFAULT_EDITORIAL_TIMEZONE,
      });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return slots;
}

export async function dispatchMcpJsonRpc(
  rpc: JsonRpcRequest,
  token: McpTokenContext,
  executors: Readonly<Record<string, McpToolExecutor>>,
): Promise<JsonRpcResponse | null> {
  const id = rpc.id ?? null;
  if (rpc.jsonrpc !== '2.0' || typeof rpc.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32600, message: 'Requisição JSON-RPC 2.0 inválida.' },
    };
  }

  if (rpc.method === 'notifications/initialized') {
    return null;
  }

  if (rpc.method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (rpc.method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: {
          name: 'satortenet-editorial-mcp',
          version: '0.1.0',
        },
      },
    };
  }

  if (rpc.method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        tools: MCP_TOOLS.map((tool) => ({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema,
        })),
      },
    };
  }

  if (rpc.method === 'tools/call') {
    const params = rpc.params ?? {};
    const toolName = typeof params.name === 'string' ? params.name.trim() : '';
    const args =
      typeof params.arguments === 'object' &&
      params.arguments !== null &&
      !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {};

    if (isHumanOnlyAction(toolName)) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                error: 'HUMAN_ONLY_ACTION',
                message: 'Esta ação é restrita exclusivamente à revisão humana no Painel.',
              }),
            },
          ],
        },
      };
    }

    const toolDef = TOOL_BY_NAME.get(toolName);
    const executor = executors[toolName];
    if (!toolDef || !executor) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Ferramenta MCP não encontrada: ${toolName}` },
      };
    }

    const rawProduct = typeof args.productId === 'string' ? args.productId.trim() : 'tic';
    if (!VALID_PRODUCTS.has(rawProduct)) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'INVALID_PRODUCT', message: 'Produto inválido.' }),
            },
          ],
        },
      };
    }
    const productId = rawProduct as EditorialProductId;

    try {
      assertMcpAuthorized(token.scopes, toolDef.requiredScope, token.allowedProducts, productId);
      const output = await executor(args, token);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(output) }],
        },
      };
    } catch (err) {
      const code = err instanceof EditorialError ? err.code : 'MCP_TOOL_ERROR';
      const message = err instanceof Error ? err.message : 'Erro ao executar ferramenta MCP.';
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: JSON.stringify({ error: code, message }) }],
        },
      };
    }
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Método JSON-RPC não suportado: ${rpc.method}` },
  };
}
