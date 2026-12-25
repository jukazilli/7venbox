-- Satortenet ADR-004 | Migration 004: CMS editorial central, agendamento UTC, manifestos, OAuth MCP e auditoria append-only.
-- Alvo exclusivo: Neon PostgreSQL 16+ (sem Supabase).

-- 1. Papéis administrativos internos (separados de contas e organizações clientes)
CREATE TABLE IF NOT EXISTS editorial_admin_roles (
  user_id uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  email text NOT NULL CHECK (char_length(trim(email)) BETWEEN 5 AND 254),
  role text NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS editorial_admin_roles_email_active_uq
  ON editorial_admin_roles (lower(email))
  WHERE status = 'active';

DROP TRIGGER IF EXISTS editorial_admin_roles_set_updated_at ON editorial_admin_roles;
CREATE TRIGGER editorial_admin_roles_set_updated_at
  BEFORE UPDATE ON editorial_admin_roles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 2. Artigos editoriais por produto (Tic agora; Festi/Linka depois)
CREATE TABLE IF NOT EXISTS editorial_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL CHECK (product_id IN ('tic', 'festi', 'linka')),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 3 AND 120),
  category text NOT NULL CHECK (char_length(trim(category)) BETWEEN 2 AND 64),
  target_tool_id text CHECK (target_tool_id IS NULL OR char_length(trim(target_tool_id)) BETWEEN 2 AND 64),
  cta_href text NOT NULL CHECK (char_length(trim(cta_href)) BETWEEN 1 AND 256),
  cta_label text NOT NULL CHECK (char_length(trim(cta_label)) BETWEEN 2 AND 120),
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN ('idea', 'draft', 'review', 'approved', 'scheduled', 'release_pending', 'published', 'archived')
  ),
  current_revision_id uuid,
  published_revision_id uuid,
  created_by text NOT NULL CHECK (char_length(trim(created_by)) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, slug)
);

CREATE INDEX IF NOT EXISTS editorial_articles_product_status_idx
  ON editorial_articles (product_id, status, updated_at DESC);

DROP TRIGGER IF EXISTS editorial_articles_set_updated_at ON editorial_articles;
CREATE TRIGGER editorial_articles_set_updated_at
  BEFORE UPDATE ON editorial_articles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 3. Revisões versionadas e imutáveis após aprovação humana
CREATE TABLE IF NOT EXISTS editorial_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES editorial_articles (id) ON DELETE CASCADE,
  revision_number integer NOT NULL CHECK (revision_number >= 1),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'approved', 'superseded')),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 5 AND 160),
  seo_description text NOT NULL CHECK (char_length(trim(seo_description)) BETWEEN 10 AND 320),
  excerpt text NOT NULL,
  markdown_body text NOT NULL,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  author_name text NOT NULL CHECK (char_length(trim(author_name)) BETWEEN 2 AND 120),
  reviewer_name text,
  ai_assisted boolean NOT NULL DEFAULT false,
  cover_media_slug text,
  cover_alt text NOT NULL,
  cover_rights text NOT NULL,
  change_reason text,
  checklist jsonb NOT NULL DEFAULT '{}'::jsonb,
  content_sha256 text NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  approved_by text,
  approved_at timestamptz,
  created_by text NOT NULL CHECK (char_length(trim(created_by)) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (article_id, revision_number)
);

CREATE INDEX IF NOT EXISTS editorial_revisions_article_status_idx
  ON editorial_revisions (article_id, status);

DROP TRIGGER IF EXISTS editorial_revisions_set_updated_at ON editorial_revisions;
CREATE TRIGGER editorial_revisions_set_updated_at
  BEFORE UPDATE ON editorial_revisions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Trigger de imutabilidade: revisão aprovada só pode transicionar para 'superseded' sem alterar conteúdo
CREATE OR REPLACE FUNCTION prevent_approved_revision_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'approved' THEN
      RAISE EXCEPTION 'Revisão aprovada é imutável e não pode ser excluída.';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.status = 'approved' THEN
    IF NEW.status <> 'superseded' THEN
      RAISE EXCEPTION 'Revisão aprovada é imutável; crie uma nova revisão.';
    END IF;

    IF NEW.title IS DISTINCT FROM OLD.title
      OR NEW.seo_description IS DISTINCT FROM OLD.seo_description
      OR NEW.excerpt IS DISTINCT FROM OLD.excerpt
      OR NEW.markdown_body IS DISTINCT FROM OLD.markdown_body
      OR NEW.sources IS DISTINCT FROM OLD.sources
      OR NEW.cover_alt IS DISTINCT FROM OLD.cover_alt
      OR NEW.cover_rights IS DISTINCT FROM OLD.cover_rights
      OR NEW.content_sha256 IS DISTINCT FROM OLD.content_sha256
      OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
      OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
    THEN
      RAISE EXCEPTION 'Revisão aprovada é imutável; conteúdo não pode ser alterado.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS editorial_revisions_immutable_guard ON editorial_revisions;
CREATE TRIGGER editorial_revisions_immutable_guard
  BEFORE UPDATE OR DELETE ON editorial_revisions
  FOR EACH ROW EXECUTE FUNCTION prevent_approved_revision_mutation();

-- FKs circulares seguras entre editorial_articles e editorial_revisions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'editorial_articles_current_revision_fk'
  ) THEN
    ALTER TABLE editorial_articles
      ADD CONSTRAINT editorial_articles_current_revision_fk
      FOREIGN KEY (current_revision_id) REFERENCES editorial_revisions (id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'editorial_articles_published_revision_fk'
  ) THEN
    ALTER TABLE editorial_articles
      ADD CONSTRAINT editorial_articles_published_revision_fk
      FOREIGN KEY (published_revision_id) REFERENCES editorial_revisions (id) ON DELETE SET NULL;
  END IF;
END;
$$;

-- 4. Agendamentos UTC com fuso de exibição IANA e chave de idempotência
CREATE TABLE IF NOT EXISTS editorial_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES editorial_articles (id) ON DELETE CASCADE,
  revision_id uuid NOT NULL REFERENCES editorial_revisions (id) ON DELETE RESTRICT,
  publish_at_utc timestamptz NOT NULL,
  display_timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  idempotency_key text NOT NULL UNIQUE CHECK (char_length(idempotency_key) BETWEEN 8 AND 160),
  status text NOT NULL DEFAULT 'scheduled' CHECK (
    status IN ('scheduled', 'claimed', 'release_pending', 'published', 'failed', 'canceled')
  ),
  lease_until timestamptz,
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  last_error text,
  published_at_utc timestamptz,
  created_by text NOT NULL CHECK (char_length(trim(created_by)) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS editorial_schedules_due_idx
  ON editorial_schedules (status, publish_at_utc)
  WHERE status IN ('scheduled', 'claimed', 'release_pending');

CREATE INDEX IF NOT EXISTS editorial_schedules_article_idx
  ON editorial_schedules (article_id, created_at DESC);

DROP TRIGGER IF EXISTS editorial_schedules_set_updated_at ON editorial_schedules;
CREATE TRIGGER editorial_schedules_set_updated_at
  BEFORE UPDATE ON editorial_schedules
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5. Manifestos de publicações aprovadas (rastreabilidade e rollback)
CREATE TABLE IF NOT EXISTS published_manifests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL CHECK (product_id IN ('tic', 'festi', 'linka')),
  article_id uuid NOT NULL REFERENCES editorial_articles (id) ON DELETE RESTRICT,
  revision_id uuid NOT NULL REFERENCES editorial_revisions (id) ON DELETE RESTRICT,
  slug text NOT NULL,
  content_sha256 text NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  manifest_json jsonb NOT NULL,
  verified_http_status integer,
  verified_canonical_url text,
  published_at timestamptz NOT NULL DEFAULT now(),
  rolled_back_at timestamptz
);

CREATE INDEX IF NOT EXISTS published_manifests_lookup_idx
  ON published_manifests (product_id, slug, published_at DESC);

-- 6. Clientes e tokens OAuth escopados para o MCP Editorial (somente hashes SHA-256)
CREATE TABLE IF NOT EXISTS editorial_oauth_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  allowed_products text[] NOT NULL CHECK (cardinality(allowed_products) >= 1),
  allowed_scopes text[] NOT NULL CHECK (cardinality(allowed_scopes) >= 1),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_by text NOT NULL CHECK (char_length(trim(created_by)) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS editorial_oauth_clients_set_updated_at ON editorial_oauth_clients;
CREATE TRIGGER editorial_oauth_clients_set_updated_at
  BEFORE UPDATE ON editorial_oauth_clients
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS editorial_oauth_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES editorial_oauth_clients (id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(trim(label)) BETWEEN 2 AND 120),
  token_hash text NOT NULL UNIQUE CHECK (char_length(token_hash) >= 43),
  scopes text[] NOT NULL CHECK (cardinality(scopes) >= 1),
  allowed_products text[] NOT NULL CHECK (cardinality(allowed_products) >= 1),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_by text NOT NULL CHECK (char_length(trim(created_by)) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS editorial_oauth_tokens_client_idx
  ON editorial_oauth_tokens (client_id)
  WHERE revoked_at IS NULL;

-- 7. Auditoria editorial append-only (sem segredos nem dados pessoais de usuários finais)
CREATE TABLE IF NOT EXISTS editorial_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL CHECK (product_id IN ('hub', 'tic', 'festi', 'linka', 'painel')),
  actor_type text NOT NULL CHECK (actor_type IN ('human_admin', 'mcp_client', 'cron_publisher', 'system')),
  actor_id text NOT NULL CHECK (char_length(trim(actor_id)) BETWEEN 1 AND 160),
  action text NOT NULL CHECK (char_length(trim(action)) BETWEEN 2 AND 120),
  target_type text NOT NULL CHECK (char_length(trim(target_type)) BETWEEN 2 AND 80),
  target_id text,
  outcome text NOT NULL CHECK (outcome IN ('allowed', 'denied', 'failed')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS editorial_audit_logs_product_created_idx
  ON editorial_audit_logs (product_id, created_at DESC);

-- 8. Privilégios mínimos à role satortenet_app (auditoria estritamente append-only)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'satortenet_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON
      editorial_admin_roles,
      editorial_articles,
      editorial_revisions,
      editorial_schedules,
      published_manifests,
      editorial_oauth_clients,
      editorial_oauth_tokens
    TO satortenet_app;

    GRANT SELECT, INSERT ON editorial_audit_logs TO satortenet_app;
  END IF;
END;
$$;
