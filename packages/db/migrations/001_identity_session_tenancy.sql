-- Satortenet ADR-002 | Migration 001: Identidade central, sessões host-only por produto, tenancy e RLS.
-- Alvo exclusivo: Neon PostgreSQL 16+ (sem Supabase).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Trigger utilitário para manter updated_at consistente
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Identidade global imutável (conta.satortenet.com)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  email_verified boolean NOT NULL DEFAULT false,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 1 AND 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_uq
  ON users (lower(email))
  WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 2. Sessões independentes por produto (tokens opacos armazenados apenas como SHA-256 base64url)
CREATE TABLE IF NOT EXISTS product_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  product_id text NOT NULL CHECK (product_id IN ('tic', 'festi', 'linka', 'painel')),
  token_hash text NOT NULL UNIQUE CHECK (char_length(token_hash) >= 43),
  issued_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  CHECK (expires_at > issued_at)
);

CREATE INDEX IF NOT EXISTS product_sessions_user_product_idx
  ON product_sessions (user_id, product_id)
  WHERE revoked_at IS NULL;

-- 3. Atividades pessoais conscientes (separadas de organizações)
CREATE TABLE IF NOT EXISTS personal_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  product_id text NOT NULL CHECK (product_id IN ('tic', 'festi', 'linka')),
  tool_id text NOT NULL CHECK (char_length(tool_id) BETWEEN 1 AND 64),
  rule_version text NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS personal_activities_user_created_idx
  ON personal_activities (user_id, created_at DESC)
  WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS personal_activities_set_updated_at ON personal_activities;
CREATE TRIGGER personal_activities_set_updated_at
  BEFORE UPDATE ON personal_activities
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 4. Organizações e memberships (isolamento multi-tenant)
CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])?$'),
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 120),
  timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS organizations_set_updated_at ON organizations;
CREATE TRIGGER organizations_set_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS organization_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, user_id),
  UNIQUE (org_id, id)
);

CREATE INDEX IF NOT EXISTS organization_memberships_user_idx
  ON organization_memberships (user_id, status);

DROP TRIGGER IF EXISTS organization_memberships_set_updated_at ON organization_memberships;
CREATE TRIGGER organization_memberships_set_updated_at
  BEFORE UPDATE ON organization_memberships
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5. Convites de uso único com token hash e expiração
CREATE TABLE IF NOT EXISTS organization_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'member')),
  token_hash text NOT NULL UNIQUE CHECK (char_length(token_hash) >= 43),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  invited_by_user_id uuid NOT NULL REFERENCES users (id),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS organization_invites_org_status_idx
  ON organization_invites (org_id, status);

CREATE INDEX IF NOT EXISTS organization_invites_invited_by_idx
  ON organization_invites (invited_by_user_id);

-- 6. Entitlements / assinatura por organização (sem dados de cartão)
CREATE TABLE IF NOT EXISTS organization_entitlements (
  org_id uuid PRIMARY KEY REFERENCES organizations (id) ON DELETE CASCADE,
  provider_ref text,
  plan_code text NOT NULL,
  status text NOT NULL CHECK (status IN ('trialing', 'active', 'past_due', 'canceled', 'expired')),
  current_period_end timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS organization_entitlements_set_updated_at ON organization_entitlements;
CREATE TRIGGER organization_entitlements_set_updated_at
  BEFORE UPDATE ON organization_entitlements
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 7. Grants explícitos de integração opt-in entre produtos (ex.: Festi -> Tic)
CREATE TABLE IF NOT EXISTS integration_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  source_product text NOT NULL CHECK (source_product IN ('tic', 'festi', 'linka')),
  target_product text NOT NULL CHECK (target_product IN ('tic', 'festi', 'linka')),
  scopes text[] NOT NULL CHECK (cardinality(scopes) >= 1),
  purpose text NOT NULL,
  policy_version text NOT NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  CHECK (source_product <> target_product)
);

CREATE INDEX IF NOT EXISTS integration_grants_actor_idx
  ON integration_grants (actor_user_id)
  WHERE revoked_at IS NULL;

-- 8. Avaliações independentes por ferramenta (sem notas fabricadas)
CREATE TABLE IF NOT EXISTS tool_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL CHECK (product_id IN ('tic', 'festi', 'linka')),
  tool_id text NOT NULL CHECK (char_length(tool_id) BETWEEN 1 AND 64),
  actor_key text NOT NULL CHECK (char_length(actor_key) BETWEEN 8 AND 128),
  value integer NOT NULL CHECK (value BETWEEN 1 AND 5),
  comment text CHECK (comment IS NULL OR char_length(comment) <= 500),
  result_event_id text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed_policy')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, tool_id, actor_key)
);

DROP TRIGGER IF EXISTS tool_ratings_set_updated_at ON tool_ratings;
CREATE TRIGGER tool_ratings_set_updated_at
  BEFORE UPDATE ON tool_ratings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 9. Trilha de auditoria minimizada (sem dados sensíveis ou entradas privadas de cálculo)
CREATE TABLE IF NOT EXISTS audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL CHECK (product_id IN ('tic', 'festi', 'linka', 'painel')),
  actor_user_id uuid REFERENCES users (id) ON DELETE SET NULL,
  org_id uuid REFERENCES organizations (id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_events_org_created_idx
  ON audit_events (org_id, created_at DESC);

CREATE INDEX IF NOT EXISTS audit_events_actor_idx
  ON audit_events (actor_user_id)
  WHERE actor_user_id IS NOT NULL;

-- 10. Row-Level Security (defesa em profundidade; role de runtime NÃO deve ter BYPASSRLS)
ALTER TABLE product_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_sessions FORCE ROW LEVEL SECURITY;

ALTER TABLE personal_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal_activities FORCE ROW LEVEL SECURITY;

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations FORCE ROW LEVEL SECURITY;

ALTER TABLE organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_memberships FORCE ROW LEVEL SECURITY;

ALTER TABLE organization_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_invites FORCE ROW LEVEL SECURITY;

ALTER TABLE organization_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_entitlements FORCE ROW LEVEL SECURITY;

ALTER TABLE integration_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_grants FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS personal_activities_owner_policy ON personal_activities;
CREATE POLICY personal_activities_owner_policy ON personal_activities
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

DROP POLICY IF EXISTS product_sessions_owner_policy ON product_sessions;
CREATE POLICY product_sessions_owner_policy ON product_sessions
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

DROP POLICY IF EXISTS integration_grants_owner_policy ON integration_grants;
CREATE POLICY integration_grants_owner_policy ON integration_grants
  USING (actor_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
  WITH CHECK (actor_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

DROP POLICY IF EXISTS organizations_tenant_policy ON organizations;
CREATE POLICY organizations_tenant_policy ON organizations
  USING (
    id = NULLIF(current_setting('app.current_org_id', true), '')::uuid
    AND EXISTS (
      SELECT 1 FROM organization_memberships m
      WHERE m.org_id = organizations.id
        AND m.user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        AND m.status = 'active'
    )
  );

DROP POLICY IF EXISTS memberships_tenant_policy ON organization_memberships;
CREATE POLICY memberships_tenant_policy ON organization_memberships
  USING (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid)
  WITH CHECK (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid);

DROP POLICY IF EXISTS invites_tenant_policy ON organization_invites;
CREATE POLICY invites_tenant_policy ON organization_invites
  USING (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid)
  WITH CHECK (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid);

DROP POLICY IF EXISTS entitlements_tenant_policy ON organization_entitlements;
CREATE POLICY entitlements_tenant_policy ON organization_entitlements
  USING (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid);
