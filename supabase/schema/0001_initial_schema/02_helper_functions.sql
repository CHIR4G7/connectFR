-- ============================================================================
-- 02. Helper functions that don't depend on any table yet.
--
-- is_admin() / is_verified_speaker() are NOT here even though they're used by
-- almost every policy in this schema: they're LANGUAGE SQL functions, and
-- Postgres parse-analyzes a LANGUAGE SQL body against the catalog immediately
-- at CREATE FUNCTION time (unlike LANGUAGE plpgsql, whose body is opaque text
-- until first call). Since their bodies reference `profiles`, they have to be
-- declared *after* the profiles table exists — they live in
-- 03_profiles.sql, right after `create table profiles`, instead.
-- ============================================================================

-- Generic updated_at maintenance, used by any table with an updated_at column.
-- Safe here (and anywhere): LANGUAGE plpgsql bodies aren't resolved against
-- the catalog until the function is actually called.
create function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
