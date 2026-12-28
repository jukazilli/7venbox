-- Satortenet | Migration 016: OAuth 2.1 + PKCE (S256) + Dynamic Client Registration (RFC 7591)
-- para conexão nativa do ChatGPT Web (e outros clientes MCP compatíveis) ao MCP Editorial.

ALTER TABLE editorial_oauth_clients
  ADD COLUMN IF NOT EXISTS oauth_client_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS redirect_uris text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS is_dynamic boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS editorial_oauth_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE CHECK (char_length(code_hash) >= 43),
  client_id uuid NOT NULL REFERENCES editorial_oauth_clients (id) ON DELETE CASCADE,
  redirect_uri text NOT NULL CHECK (char_length(redirect_uri) BETWEEN 10 AND 512),
  code_challenge text NOT NULL CHECK (char_length(code_challenge) BETWEEN 43 AND 128),
  code_challenge_method text NOT NULL DEFAULT 'S256' CHECK (code_challenge_method = 'S256'),
  scopes text[] NOT NULL CHECK (cardinality(scopes) >= 1),
  allowed_products text[] NOT NULL CHECK (cardinality(allowed_products) >= 1),
  user_email text NOT NULL CHECK (char_length(trim(user_email)) BETWEEN 3 AND 160),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS editorial_oauth_codes_expires_idx
  ON editorial_oauth_codes (expires_at)
  WHERE consumed_at IS NULL;

CREATE INDEX IF NOT EXISTS editorial_oauth_codes_client_id_idx
  ON editorial_oauth_codes (client_id);

ALTER TABLE editorial_oauth_codes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'satortenet_app') THEN
    DROP POLICY IF EXISTS editorial_oauth_codes_app_policy ON editorial_oauth_codes;
    CREATE POLICY editorial_oauth_codes_app_policy ON editorial_oauth_codes
      FOR ALL TO satortenet_app
      USING (true)
      WITH CHECK (true);

    GRANT SELECT, INSERT, UPDATE, DELETE ON editorial_oauth_codes TO satortenet_app;
  END IF;
END;
$$;
