-- Satortenet | Migration 013: Produtos digitais complementares (PDFs privados no R2) e licenças individuais com RLS.

CREATE TABLE IF NOT EXISTS digital_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL CHECK (product_id IN ('tic', 'myfitpenpal', 'festi', 'linka', 'recipme', 'comchef')),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 3 AND 120),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 160),
  description text NOT NULL DEFAULT '',
  r2_key text NOT NULL CHECK (char_length(trim(r2_key)) BETWEEN 3 AND 300),
  price_cents integer CHECK (price_cents IS NULL OR price_cents >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS digital_products_product_status_idx
  ON digital_products (product_id, status);

DROP TRIGGER IF EXISTS digital_products_set_updated_at ON digital_products;
CREATE TRIGGER digital_products_set_updated_at
  BEFORE UPDATE ON digital_products
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS user_digital_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  digital_product_id uuid NOT NULL REFERENCES digital_products (id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('kiwify', 'manual')),
  external_order_id text,
  status text NOT NULL CHECK (status IN ('active', 'revoked')),
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_reason text CHECK (revoked_reason IS NULL OR char_length(revoked_reason) <= 500),
  granted_by_admin_id uuid REFERENCES users (id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, digital_product_id)
);

CREATE INDEX IF NOT EXISTS user_digital_entitlements_user_idx
  ON user_digital_entitlements (user_id, status);

DROP TRIGGER IF EXISTS user_digital_entitlements_set_updated_at ON user_digital_entitlements;
CREATE TRIGGER user_digital_entitlements_set_updated_at
  BEFORE UPDATE ON user_digital_entitlements
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE user_digital_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_digital_entitlements FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_digital_entitlements_owner_policy ON user_digital_entitlements;
CREATE POLICY user_digital_entitlements_owner_policy ON user_digital_entitlements
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'satortenet_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON digital_products, user_digital_entitlements TO satortenet_app;
  END IF;
END;
$$;
