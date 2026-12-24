import { AuthDomainError } from './security.ts';
import type {
  InviteRecord,
  OrgAction,
  OrgRole,
  ProductId,
  ProductSession,
  SessionState,
  TenantMembership,
} from './types.ts';

const ORG_ROLE_ACTIONS: Readonly<Record<OrgRole, readonly OrgAction[]>> = {
  owner: [
    'org:read_published_schedule',
    'org:read_draft_schedule',
    'org:edit_schedule',
    'org:publish_schedule',
    'org:export_schedule',
    'org:invite_member',
    'org:manage_members',
    'org:manage_settings',
    'org:manage_billing',
    'org:transfer_ownership',
  ],
  admin: [
    'org:read_published_schedule',
    'org:read_draft_schedule',
    'org:edit_schedule',
    'org:publish_schedule',
    'org:export_schedule',
    'org:invite_member',
    'org:manage_members',
    'org:manage_settings',
  ],
  member: ['org:read_published_schedule'],
};

/**
 * Evaluates whether a stored product session is valid for the target product at `nowIso`.
 * Rejects sessions issued for another product (strict audience isolation).
 */
export function evaluateSessionState(
  session: ProductSession | null,
  expectedProductId: ProductId,
  nowIso: string,
): SessionState {
  if (!session) {
    return 'anonymous';
  }
  if (session.productId !== expectedProductId) {
    return 'wrong_audience';
  }
  if (session.revokedAtIso !== null) {
    return 'revoked';
  }
  const expiresMs = Date.parse(session.expiresAtIso);
  const nowMs = Date.parse(nowIso);
  if (!Number.isFinite(expiresMs) || !Number.isFinite(nowMs) || expiresMs <= nowMs) {
    return 'expired';
  }
  return 'authenticated';
}

/**
 * Checks whether `membership` allows `action` strictly inside `targetOrgId`.
 */
export function canPerformOrgAction(
  membership: TenantMembership | null,
  targetOrgId: string,
  action: OrgAction,
): boolean {
  if (!membership) {
    return false;
  }
  if (membership.status !== 'active') {
    return false;
  }
  if (membership.orgId !== targetOrgId) {
    return false;
  }
  return ORG_ROLE_ACTIONS[membership.role].includes(action);
}

/**
 * Enforces personal data ownership isolation against IDOR attempts.
 */
export function assertPersonalActivityOwner(
  sessionUserId: string,
  recordOwnerUserId: string,
): void {
  if (sessionUserId === '' || sessionUserId !== recordOwnerUserId) {
    throw new AuthDomainError('FORBIDDEN', 'Acesso negado a recurso de outra conta.');
  }
}

export interface InviteAcceptanceResult {
  readonly allowed: boolean;
  readonly reason: string | null;
}

/**
 * Validates whether an authenticated user can consume a single-use organization invite.
 */
export function canConsumeInvite(
  invite: InviteRecord,
  userEmail: string,
  emailVerified: boolean,
  nowIso: string,
): InviteAcceptanceResult {
  if (invite.status !== 'pending') {
    return { allowed: false, reason: 'Convite já utilizado, revogado ou expirado.' };
  }
  const expiresMs = Date.parse(invite.expiresAtIso);
  const nowMs = Date.parse(nowIso);
  if (!Number.isFinite(expiresMs) || !Number.isFinite(nowMs) || expiresMs <= nowMs) {
    return { allowed: false, reason: 'Convite expirado.' };
  }
  if (!emailVerified) {
    return { allowed: false, reason: 'Confirme seu e-mail antes de aceitar o convite.' };
  }
  if (invite.email.trim().toLowerCase() !== userEmail.trim().toLowerCase()) {
    return { allowed: false, reason: 'Este convite pertence a outro endereço de e-mail.' };
  }
  return { allowed: true, reason: null };
}
