-- Satortenet ADR-005 | Migration 010: Moderação/bloqueio de usuários, métricas de acesso e unicidade de integration_grants ativos.

-- 1. Campos de moderação e último acesso em users
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'
  CHECK (status IN ('active', 'blocked'));

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS blocked_at timestamptz;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS blocked_reason text
  CHECK (blocked_reason IS NULL OR char_length(blocked_reason) <= 500);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS blocked_by uuid REFERENCES users (id) ON DELETE SET NULL;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

CREATE INDEX IF NOT EXISTS users_status_created_idx
  ON users (status, created_at DESC)
  WHERE deleted_at IS NULL;

-- 2. Deduplicar eventuais concessões ativas repetidas antes de aplicar índice único parcial
DELETE FROM integration_grants ig
 USING integration_grants newer
 WHERE ig.revoked_at IS NULL
   AND newer.revoked_at IS NULL
   AND ig.actor_user_id = newer.actor_user_id
   AND ig.source_product = newer.source_product
   AND ig.target_product = newer.target_product
   AND (
     ig.granted_at < newer.granted_at
     OR (ig.granted_at = newer.granted_at AND ig.id < newer.id)
   );

CREATE UNIQUE INDEX IF NOT EXISTS integration_grants_active_uq
  ON integration_grants (actor_user_id, source_product, target_product)
  WHERE revoked_at IS NULL;
