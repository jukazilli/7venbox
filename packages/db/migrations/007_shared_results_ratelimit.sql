-- Satortenet ADR-002 | Migration 007: Hash de IP para rate-limit na criação anônima de links compartilháveis.

ALTER TABLE shared_results
  ADD COLUMN IF NOT EXISTS creator_ip_hash text;

CREATE INDEX IF NOT EXISTS shared_results_ip_created_idx
  ON shared_results (creator_ip_hash, created_at DESC)
  WHERE creator_ip_hash IS NOT NULL;
