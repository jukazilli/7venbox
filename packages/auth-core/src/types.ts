export type ProductId =
  | 'hub'
  | 'account'
  | 'tic'
  | 'festi'
  | 'linka' // LEGACY ONLY — superseded by 'likify'; never use in new code
  | 'likify'
  | 'myfitpenpal'
  | 'recipme'
  | 'comchef'
  | 'rekfy'
  | 'painel';

export type SessionState = 'authenticated' | 'anonymous' | 'expired' | 'revoked' | 'wrong_audience';

export type OrgRole = 'owner' | 'admin' | 'member';

export type MembershipStatus = 'active' | 'revoked';

export type InviteStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

export type OrgAction =
  | 'org:read_published_schedule'
  | 'org:read_draft_schedule'
  | 'org:edit_schedule'
  | 'org:publish_schedule'
  | 'org:export_schedule'
  | 'org:invite_member'
  | 'org:manage_members'
  | 'org:manage_settings'
  | 'org:manage_billing'
  | 'org:transfer_ownership';

export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly emailVerified: boolean;
  readonly displayName: string;
}

export interface ProductSession {
  readonly id: string;
  readonly userId: string;
  readonly productId: ProductId;
  readonly tokenHash: string;
  readonly issuedAtIso: string;
  readonly expiresAtIso: string;
  readonly revokedAtIso: string | null;
}

export interface TenantMembership {
  readonly orgId: string;
  readonly userId: string;
  readonly role: OrgRole;
  readonly status: MembershipStatus;
}

export interface InviteRecord {
  readonly id: string;
  readonly orgId: string;
  readonly email: string;
  readonly role: Exclude<OrgRole, 'owner'>;
  readonly tokenHash: string;
  readonly status: InviteStatus;
  readonly expiresAtIso: string;
  readonly invitedByUserId: string;
}

export interface IntegrationGrant {
  readonly id: string;
  readonly actorUserId: string;
  readonly sourceProduct: ProductId;
  readonly targetProduct: ProductId;
  readonly scopes: readonly string[];
  readonly purpose: string;
  readonly policyVersion: string;
  readonly grantedAtIso: string;
  readonly revokedAtIso: string | null;
}

export interface AuditEventInput {
  readonly productId: ProductId;
  readonly actorUserId: string | null;
  readonly orgId: string | null;
  readonly action: string;
  readonly targetType: string;
  readonly targetId: string | null;
  readonly metadata: Readonly<Record<string, string | number | boolean>>;
}

export interface OidcProviderConfig {
  readonly issuerUrl: string;
  readonly clientId: string;
  readonly redirectUri: string;
  readonly allowedReturnOrigins: readonly string[];
  readonly scopes: readonly string[];
}

export interface SessionRepositoryPort {
  findSessionByTokenHash(tokenHash: string, productId: ProductId): Promise<ProductSession | null>;
  createSession(session: ProductSession): Promise<void>;
  revokeSession(sessionId: string, revokedAtIso: string): Promise<void>;
  revokeAllUserSessions(userId: string, revokedAtIso: string): Promise<void>;
  findActiveMembership(orgId: string, userId: string): Promise<TenantMembership | null>;
  recordAuditEvent(event: AuditEventInput): Promise<void>;
}
