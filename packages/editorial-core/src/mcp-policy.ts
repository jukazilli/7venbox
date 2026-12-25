import { EditorialError, type EditorialProductId, type McpScope } from './types.ts';

export const MCP_ALLOWED_SCOPES: readonly McpScope[] = [
  'editorial:read',
  'draft:write',
  'draft:submit',
  'schedule:write',
];

export const HUMAN_ONLY_ACTIONS = new Set<string>([
  'approve_revision',
  'publish_unapproved',
  'hard_delete_article',
  'manage_admin_roles',
  'manage_billing',
  'execute_sql',
]);

export function isHumanOnlyAction(action: string): boolean {
  return HUMAN_ONLY_ACTIONS.has(action);
}

/**
 * Enforces MCP authorization strictly on the server side, independent of client prompts.
 */
export function assertMcpAuthorized(
  tokenScopes: readonly string[],
  requiredScope: McpScope,
  allowedProducts: readonly string[],
  targetProduct: EditorialProductId,
): void {
  if (!tokenScopes.includes(requiredScope)) {
    throw new EditorialError(
      'MCP_SCOPE_DENIED',
      `Permissão insuficiente: escopo "${requiredScope}" obrigatório.`,
    );
  }
  if (!allowedProducts.includes(targetProduct)) {
    throw new EditorialError(
      'MCP_PRODUCT_DENIED',
      `Token sem autorização para o produto "${targetProduct}".`,
    );
  }
}
