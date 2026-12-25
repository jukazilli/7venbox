-- Satortenet ADR-002 | Migration 002: Estados OIDC/PKCE efêmeros e role de aplicação sem BYPASSRLS.

-- 1. Estados transitórios OIDC Authorization Code + PKCE (uso único, somente hashes)
CREATE TABLE IF NOT EXISTS oidc_auth_states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL CHECK (product_id IN ('tic', 'festi', 'linka', 'painel')),
  state_hash text NOT NULL UNIQUE CHECK (char_length(state_hash) >= 43),
  nonce_hash text NOT NULL CHECK (char_length(nonce_hash) >= 43),
  pkce_verifier_hash text NOT NULL CHECK (char_length(pkce_verifier_hash) >= 43),
  return_to text NOT NULL CHECK (char_length(return_to) BETWEEN 1 AND 512),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS oidc_auth_states_expires_idx
  ON oidc_auth_states (expires_at)
  WHERE consumed_at IS NULL;

ALTER TABLE oidc_auth_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE oidc_auth_states FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS oidc_auth_states_service_policy ON oidc_auth_states;
CREATE POLICY oidc_auth_states_service_policy ON oidc_auth_states
  USING (current_setting('app.current_product_id', true) = product_id)
  WITH CHECK (current_setting('app.current_product_id', true) = product_id);

-- 2. Role sem privilégios administrativos (NOBYPASSRLS) para transações de runtime e prova RLS
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'satortenet_app') THEN
    CREATE ROLE satortenet_app NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;

  EXECUTE format('GRANT satortenet_app TO %I', current_user);
  GRANT USAGE ON SCHEMA public TO satortenet_app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON
    users,
    product_sessions,
    personal_activities,
    organizations,
    organization_memberships,
    organization_invites,
    organization_entitlements,
    integration_grants,
    tool_ratings,
    audit_events,
    oidc_auth_states
  TO satortenet_app;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE EXCEPTION 'Permissão insuficiente para criar ou configurar a role satortenet_app (CREATEROLE necessário).';
END;
$$;
