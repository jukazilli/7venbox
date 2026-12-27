-- Satortenet | Migration 015: Registra o produto 'rekfy' nas constraints CHECK de
-- SSO, sessões, auditoria, integrações, mídia, editorial e entitlements.

DO $$
DECLARE
  v_table text;
  v_constraint record;
BEGIN
  -- 1. Tabelas que incluem hub, account e painel
  FOREACH v_table IN ARRAY ARRAY[
    'product_sessions',
    'oidc_auth_states',
    'audit_events',
    'auth_rate_limits',
    'editorial_audit_logs'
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
        'ALTER TABLE %I.%I ADD CONSTRAINT %I CHECK (product_id IN (''hub'', ''account'', ''tic'', ''festi'', ''linka'', ''myfitpenpal'', ''recipme'', ''comchef'', ''rekfy'', ''painel''))',
        current_schema(),
        v_table,
        v_table || '_product_id_check'
      );
    END IF;
  END LOOP;

  -- 2. Códigos de autorização SSO (client_id)
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
     WHERE table_schema = current_schema() AND table_name = 'sso_authorization_codes'
  ) THEN
    FOR v_constraint IN
      SELECT c.conname
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
       WHERE n.nspname = current_schema()
         AND t.relname = 'sso_authorization_codes'
         AND c.contype = 'c'
         AND pg_get_constraintdef(c.oid) ILIKE '%client_id%'
    LOOP
      EXECUTE format(
        'ALTER TABLE %I.sso_authorization_codes DROP CONSTRAINT IF EXISTS %I',
        current_schema(),
        v_constraint.conname
      );
    END LOOP;

    ALTER TABLE sso_authorization_codes
      ADD CONSTRAINT sso_authorization_codes_client_id_check
      CHECK (client_id IN ('hub', 'tic', 'festi', 'linka', 'myfitpenpal', 'recipme', 'comchef', 'rekfy'));
  END IF;

  -- 3. Concessões de integração entre produtos
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
     WHERE table_schema = current_schema() AND table_name = 'integration_grants'
  ) THEN
    FOR v_constraint IN
      SELECT c.conname
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
       WHERE n.nspname = current_schema()
         AND t.relname = 'integration_grants'
         AND c.contype = 'c'
         AND (
           pg_get_constraintdef(c.oid) ILIKE '%source_product%'
           OR pg_get_constraintdef(c.oid) ILIKE '%target_product%'
         )
    LOOP
      EXECUTE format(
        'ALTER TABLE %I.integration_grants DROP CONSTRAINT IF EXISTS %I',
        current_schema(),
        v_constraint.conname
      );
    END LOOP;

    ALTER TABLE integration_grants
      ADD CONSTRAINT integration_grants_source_product_check
      CHECK (source_product IN ('tic', 'festi', 'linka', 'myfitpenpal', 'recipme', 'comchef', 'rekfy')),
      ADD CONSTRAINT integration_grants_target_product_check
      CHECK (target_product IN ('tic', 'festi', 'linka', 'myfitpenpal', 'recipme', 'comchef', 'rekfy')),
      ADD CONSTRAINT integration_grants_distinct_products_check
      CHECK (source_product <> target_product);
  END IF;

  -- 4. Biblioteca de mídia R2 (inclui hub)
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
      CHECK (product_id IN ('hub', 'tic', 'myfitpenpal', 'festi', 'linka', 'recipme', 'comchef', 'rekfy'));
  END IF;

  -- 5. Tabelas estritamente de produto
  FOREACH v_table IN ARRAY ARRAY[
    'editorial_articles',
    'published_manifests',
    'tool_ratings',
    'personal_activities',
    'shared_results',
    'user_app_entitlements',
    'digital_products'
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
        'ALTER TABLE %I.%I ADD CONSTRAINT %I CHECK (product_id IN (''tic'', ''myfitpenpal'', ''festi'', ''linka'', ''recipme'', ''comchef'', ''rekfy''))',
        current_schema(),
        v_table,
        v_table || '_product_id_check'
      );
    END IF;
  END LOOP;
END;
$$;
