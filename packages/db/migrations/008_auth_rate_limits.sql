-- Satortenet ADR-002 | Migration 008: Registro anônimo (hashes) para proteção anti-brute-force e anti-spam de cadastro.

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL CHECK (product_id IN ('hub', 'tic', 'painel', 'festi', 'linka')),
  action text NOT NULL CHECK (action IN ('login_fail', 'register', 'admin_login_fail')),
  ip_hash text NOT NULL CHECK (char_length(ip_hash) >= 43),
  email_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS auth_rate_limits_ip_action_created_idx
  ON auth_rate_limits (product_id, action, ip_hash, created_at DESC);

CREATE INDEX IF NOT EXISTS auth_rate_limits_email_action_created_idx
  ON auth_rate_limits (product_id, action, email_hash, created_at DESC)
  WHERE email_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS auth_rate_limits_created_idx
  ON auth_rate_limits (created_at);

GRANT SELECT, INSERT, DELETE ON auth_rate_limits TO satortenet_app;
