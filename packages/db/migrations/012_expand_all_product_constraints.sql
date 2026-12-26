-- Satortenet | Migration 012: Expande constraints CHECK de product_id nas 7 tabelas
-- restantes para aceitar todos os produtos do PRODUCT_REGISTRY (incluindo myfitpenpal, recipme, comchef).

DO $$
DECLARE
  v_table text;
  v_constraint record;
BEGIN
  -- 1. Tabelas estritamente de produto
  FOREACH v_table IN ARRAY ARRAY[
    'editorial_articles',
    'published_manifests',
    'tool_ratings',
    'personal_activities',
    'shared_results'
  ] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
       WHERE table_schema = current_schema() AND table_name = v_table
    ) THEN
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
        EXECUTE format(
          'ALTER TABLE %I.%I DROP CONSTRAINT IF EXISTS %I',
          current_schema(),
          v_table,
          v_constraint.conname
        );
      END LOOP;

      EXECUTE format(
        'ALTER TABLE %I.%I ADD CONSTRAINT %I CHECK (product_id IN (''tic'', ''myfitpenpal'', ''festi'', ''linka'', ''recipme'', ''comchef''))',
        current_schema(),
        v_table,
        v_table || '_product_id_check'
      );
    END IF;
  END LOOP;

  -- 2. Biblioteca de mídia R2 (inclui hub)
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
     WHERE table_schema = current_schema() AND table_name = 'media_assets'
  ) THEN
    FOR v_constraint IN
      SELECT c.conname
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
       WHERE n.nspname = current_schema()
         AND t.relname = 'media_assets'
         AND c.contype = 'c'
         AND pg_get_constraintdef(c.oid) ILIKE '%product_id%'
    LOOP
      EXECUTE format(
        'ALTER TABLE %I.media_assets DROP CONSTRAINT IF EXISTS %I',
        current_schema(),
        v_constraint.conname
      );
    END LOOP;

    ALTER TABLE media_assets
      ADD CONSTRAINT media_assets_product_id_check
      CHECK (product_id IN ('hub', 'tic', 'myfitpenpal', 'festi', 'linka', 'recipme', 'comchef'));
  END IF;

  -- 3. Auditoria editorial (inclui hub, account e painel)
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
     WHERE table_schema = current_schema() AND table_name = 'editorial_audit_logs'
  ) THEN
    FOR v_constraint IN
      SELECT c.conname
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
       WHERE n.nspname = current_schema()
         AND t.relname = 'editorial_audit_logs'
         AND c.contype = 'c'
         AND pg_get_constraintdef(c.oid) ILIKE '%product_id%'
    LOOP
      EXECUTE format(
        'ALTER TABLE %I.editorial_audit_logs DROP CONSTRAINT IF EXISTS %I',
        current_schema(),
        v_constraint.conname
      );
    END LOOP;

    ALTER TABLE editorial_audit_logs
      ADD CONSTRAINT editorial_audit_logs_product_id_check
      CHECK (product_id IN ('hub', 'account', 'tic', 'myfitpenpal', 'festi', 'linka', 'recipme', 'comchef', 'painel'));
  END IF;
END;
$$;
