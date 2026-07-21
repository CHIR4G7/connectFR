-- ============================================================================
-- 00. Extensions
-- ============================================================================
create extension if not exists pgcrypto;   -- gen_random_uuid()
create extension if not exists vector;     -- pgvector, replaces external Chroma store
