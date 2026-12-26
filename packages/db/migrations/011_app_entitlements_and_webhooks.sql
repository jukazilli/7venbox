-- Satortenet ADR-005 | Migration 011: Licenças de infoprodutos pagos (user_app_entitlements) e log idempotente de webhooks Kiwify (webhook_events).

CREATE TABLE IF NOT EXISTS user_app_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  product_id text NOT NULL CHECK (product_id IN ('myfitpenpal', 'tic', 'festi', 'linka', 'recipme', 'comchef')),
  provider text NOT NULL CHECK (provider IN ('kiwify', 'manual')),
  external_order_id text,
  external_subscription_id text,
  status text NOT NULL CHECK (status IN ('active', 'past_due', 'revoked', 'expired')),
  granted_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_reason text CHECK (revoked_reason IS NULL OR char_length(revoked_reason) <= 500),
  granted_by_admin_id uuid REFERENCES users (id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS user_app_entitlements_product_status_idx
  ON user_app_entitlements (product_id, status);

CREATE INDEX IF NOT EXISTS user_app_entitlements_order_idx
  ON user_app_entitlements (external_order_id)
  WHERE external_order_id IS NOT NULL;

DROP TRIGGER IF EXISTS user_app_entitlements_set_updated_at ON user_app_entitlements;
CREATE TRIGGER user_app_entitlements_set_updated_at
  BEFORE UPDATE ON user_app_entitlements
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE user_app_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_app_entitlements FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_app_entitlements_owner_policy ON user_app_entitlements;
CREATE POLICY user_app_entitlements_owner_policy ON user_app_entitlements
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

CREATE TABLE IF NOT EXISTS webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('kiwify')),
  external_event_key text NOT NULL CHECK (char_length(external_event_key) BETWEEN 3 AND 240),
  order_id text,
  subscription_id text,
  event_type text NOT NULL,
  customer_email text,
  signature_valid boolean NOT NULL DEFAULT false,
  outcome text NOT NULL CHECK (outcome IN ('processed', 'ignored', 'rejected', 'failed')),
  payload_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  processed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, external_event_key)
);

CREATE INDEX IF NOT EXISTS webhook_events_processed_at_idx
  ON webhook_events (processed_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON user_app_entitlements, webhook_events TO satortenet_app;
