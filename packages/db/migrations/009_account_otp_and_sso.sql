-- Satortenet ADR-005 | Migration 009: Account Manager (account.satortenet.com), OTP via Resend e códigos SSO OIDC/PKCE.

DO $$
DECLARE
  v_table text;
  v_constraint record;
BEGIN
  -- 1. Expandir product_id para todos os produtos planejados do ecossistema
  FOREACH v_table IN ARRAY ARRAY['product_sessions', 'oidc_auth_states', 'audit_events', 'auth_rate_limits'] LOOP
    FOR v_constraint IN
      SELECT c.conname
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
       WHERE n.nspname = current_schema()
         AND t.relname = v_table
         AND c.contype = 'c'
         AND pg_get_constraintdef(c.oid) ILIKE '%product_id%'
    LOOP
      EXECUTE format('ALTER TABLE %I.%I DROP CONSTRAINT IF EXISTS %I', current_schema(), v_table, v_constraint.conname);
    END LOOP;

    EXECUTE format(
      'ALTER TABLE %I.%I ADD CONSTRAINT %I CHECK (product_id IN (''hub'', ''account'', ''tic'', ''festi'', ''linka'', ''myfitpenpal'', ''recipme'', ''comchef'', ''painel''))',
      current_schema(),
      v_table,
      v_table || '_product_id_check'
    );
  END LOOP;

  -- 2. Permitir ação otp_send em auth_rate_limits
  FOR v_constraint IN
    SELECT c.conname
      FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
     WHERE n.nspname = current_schema()
       AND t.relname = 'auth_rate_limits'
       AND c.contype = 'c'
       AND pg_get_constraintdef(c.oid) ILIKE '%action%'
  LOOP
    EXECUTE format('ALTER TABLE %I.auth_rate_limits DROP CONSTRAINT IF EXISTS %I', current_schema(), v_constraint.conname);
  END LOOP;

  ALTER TABLE auth_rate_limits
    ADD CONSTRAINT auth_rate_limits_action_check
    CHECK (action IN ('login_fail', 'register', 'admin_login_fail', 'otp_send'));

  -- 3. Expandir source_product e target_product em integration_grants
  FOR v_constraint IN
    SELECT c.conname
      FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
     WHERE n.nspname = current_schema()
       AND t.relname = 'integration_grants'
       AND c.contype = 'c'
       AND (
         pg_get_constraintdef(c.oid) ILIKE '%source_product%'
         OR pg_get_constraintdef(c.oid) ILIKE '%target_product%'
       )
  LOOP
    EXECUTE format('ALTER TABLE %I.integration_grants DROP CONSTRAINT IF EXISTS %I', current_schema(), v_constraint.conname);
  END LOOP;

  ALTER TABLE integration_grants
    ADD CONSTRAINT integration_grants_source_product_check
    CHECK (source_product IN ('tic', 'festi', 'linka', 'myfitpenpal', 'recipme', 'comchef')),
    ADD CONSTRAINT integration_grants_target_product_check
    CHECK (target_product IN ('tic', 'festi', 'linka', 'myfitpenpal', 'recipme', 'comchef')),
    ADD CONSTRAINT integration_grants_distinct_products_check
    CHECK (source_product <> target_product);
END;
$$;

-- 4. Tokens OTP numéricos de 6 dígitos (armazenados somente como hash SHA-256)
CREATE TABLE IF NOT EXISTS email_otp_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  email text NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
  code_hash text NOT NULL CHECK (char_length(code_hash) >= 43),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts integer NOT NULL DEFAULT 5 CHECK (max_attempts BETWEEN 1 AND 10),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_otp_tokens_lookup_idx
  ON email_otp_tokens (lower(email), purpose, created_at DESC)
  WHERE consumed_at IS NULL;

CREATE INDEX IF NOT EXISTS email_otp_tokens_expires_idx
  ON email_otp_tokens (expires_at);

-- 5. Códigos de autorização SSO de uso único (OIDC Authorization Code + PKCE S256)
CREATE TABLE IF NOT EXISTS sso_authorization_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE CHECK (char_length(code_hash) >= 43),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  client_id text NOT NULL CHECK (client_id IN ('hub', 'tic', 'festi', 'linka', 'myfitpenpal', 'recipme', 'comchef')),
  redirect_uri text NOT NULL,
  code_challenge text NOT NULL CHECK (char_length(code_challenge) >= 43),
  code_challenge_method text NOT NULL DEFAULT 'S256' CHECK (code_challenge_method = 'S256'),
  state text NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sso_authorization_codes_expires_idx
  ON sso_authorization_codes (expires_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON email_otp_tokens TO satortenet_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON sso_authorization_codes TO satortenet_app;
