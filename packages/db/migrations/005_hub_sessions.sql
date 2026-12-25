-- Satortenet ADR-002 | Migration 005: Suporte a sessões host-only e auditoria para o portal central (product_id = 'hub').

DO $$
DECLARE
  v_table text;
  v_constraint record;
BEGIN
  FOREACH v_table IN ARRAY ARRAY['product_sessions', 'oidc_auth_states', 'audit_events'] LOOP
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
      EXECUTE format('ALTER TABLE %I.%I DROP CONSTRAINT IF EXISTS %I', current_schema(), v_table, v_constraint.conname);
    END LOOP;

    EXECUTE format(
      'ALTER TABLE %I.%I ADD CONSTRAINT %I CHECK (product_id IN (''hub'', ''tic'', ''festi'', ''linka'', ''painel''))',
      current_schema(),
      v_table,
      v_table || '_product_id_check'
    );
  END LOOP;
END;
$$;
