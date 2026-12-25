-- Satortenet ADR-003 | Migration 003: Metadados de mídia otimizada (R2) e credenciais de senha (PBKDF2).

-- 1. Registro de metadados de imagens otimizadas no Cloudflare R2 (zero binários no PostgreSQL)
CREATE TABLE IF NOT EXISTS media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL CHECK (product_id IN ('hub', 'tic', 'festi', 'linka')),
  slug text NOT NULL CHECK (char_length(trim(slug)) BETWEEN 1 AND 120),
  variant text NOT NULL CHECK (variant IN ('cover-1600', 'card-800')),
  format text NOT NULL CHECK (format IN ('avif', 'webp')),
  r2_key text NOT NULL UNIQUE CHECK (char_length(r2_key) BETWEEN 3 AND 255),
  mime_type text NOT NULL CHECK (mime_type IN ('image/avif', 'image/webp')),
  width integer NOT NULL CHECK (width > 0),
  height integer NOT NULL CHECK (height > 0),
  bytes integer NOT NULL CHECK (bytes > 0),
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  alt_text text NOT NULL,
  rights_note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, slug, variant, format)
);

DROP TRIGGER IF EXISTS media_assets_set_updated_at ON media_assets;
CREATE TRIGGER media_assets_set_updated_at
  BEFORE UPDATE ON media_assets
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS media_assets_product_slug_idx
  ON media_assets (product_id, slug);

-- 2. Credenciais locais de senha (PBKDF2-SHA256) isoladas por RLS
CREATE TABLE IF NOT EXISTS user_credentials (
  user_id uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  password_hash text NOT NULL CHECK (password_hash LIKE 'pbkdf2_sha256$%'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS user_credentials_set_updated_at ON user_credentials;
CREATE TRIGGER user_credentials_set_updated_at
  BEFORE UPDATE ON user_credentials
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE user_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_credentials FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_credentials_owner_policy ON user_credentials;
CREATE POLICY user_credentials_owner_policy ON user_credentials
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

-- 3. Concede privilégios mínimos à role de runtime satortenet_app
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'satortenet_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON media_assets, user_credentials TO satortenet_app;
  END IF;
END;
$$;
