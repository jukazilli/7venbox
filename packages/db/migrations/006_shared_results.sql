-- Satortenet ADR-002 | Migration 006: Links compartilháveis opt-in (30 dias, noindex, token opaco).

CREATE TABLE IF NOT EXISTS shared_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE CHECK (char_length(token_hash) >= 43),
  product_id text NOT NULL CHECK (product_id IN ('tic', 'festi', 'linka')),
  tool_id text NOT NULL CHECK (char_length(tool_id) BETWEEN 1 AND 64),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
  revoked_at timestamptz
);

CREATE INDEX IF NOT EXISTS shared_results_expires_idx
  ON shared_results (expires_at)
  WHERE revoked_at IS NULL;

-- Concede privilégios ao papel de runtime da aplicação (sem BYPASSRLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON shared_results TO satortenet_app;
