-- Migration 014: Campos de SEO estruturado, FAQ, política de anúncios (AdSense) e tempo de leitura nas revisões editoriais.
-- Alvo: Neon PostgreSQL 16+. Totalmente aditiva e idempotente.

ALTER TABLE editorial_revisions
  ADD COLUMN IF NOT EXISTS focus_keyword text NOT NULL DEFAULT '';

ALTER TABLE editorial_revisions
  ADD COLUMN IF NOT EXISTS secondary_keywords jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE editorial_revisions
  ADD COLUMN IF NOT EXISTS faq_items jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE editorial_revisions
  ADD COLUMN IF NOT EXISTS ad_policy text NOT NULL DEFAULT 'adsense_standard';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'editorial_revisions_ad_policy_check'
  ) THEN
    ALTER TABLE editorial_revisions
      ADD CONSTRAINT editorial_revisions_ad_policy_check
      CHECK (ad_policy IN ('adsense_standard', 'house_cta_only', 'no_ads'));
  END IF;
END;
$$;

ALTER TABLE editorial_revisions
  ADD COLUMN IF NOT EXISTS reading_time_minutes integer NOT NULL DEFAULT 5;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'editorial_revisions_reading_time_check'
  ) THEN
    ALTER TABLE editorial_revisions
      ADD CONSTRAINT editorial_revisions_reading_time_check
      CHECK (reading_time_minutes BETWEEN 1 AND 60);
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS published_manifests_product_live_idx
  ON published_manifests (product_id, published_at DESC)
  WHERE rolled_back_at IS NULL;
