-- ============================================================================
-- EventIQ — Supabase schema (v2)
-- GENERATED FILE — do not hand-edit. Source of truth lives in:
--   supabase/schema/0003_profile_matching_columns/*.sql
-- Regenerate with: supabase/schema/build.sh 0003_profile_matching_columns
-- ============================================================================

-- ---- source: schema/0003_profile_matching_columns/01_enums.sql ----
-- ============================================================================
-- 01. profile_intent / profile_contact_visibility.
--
-- These already exist on the live database — created directly (SQL editor
-- or another tool), outside this repo's migration history, as part of a
-- real matching-engine build that also added building_embedding/
-- looking_for_embedding (see 02_profiles_matching_columns.sql). This file
-- exists so a *fresh* environment ends up with the same schema, and is
-- guarded so it's a no-op against a database that already has it.
--
-- Values match what's actually live — do not "fix" these to look more
-- consistent with naming elsewhere in this schema (e.g. `find_investment`
-- not `find_investment_targets`) without also migrating whatever backend
-- code already reads/writes them.
-- ============================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'profile_intent') then
    create type profile_intent as enum (
      'hiring',
      'job_hunting',
      'find_cofounder',
      'meet_investors',
      'find_investment',
      'mentor_others',
      'find_mentor',
      'partnerships',
      'find_customers',
      'learn_network'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'profile_contact_visibility') then
    create type profile_contact_visibility as enum ('public', 'on_match', 'hidden');
  end if;
end $$;

-- ---- source: schema/0003_profile_matching_columns/02_profiles_matching_columns.sql ----
-- ============================================================================
-- 02. profiles — real matchmaking columns, including actual pgvector
-- embeddings. Like the enums in 01_enums.sql, these already exist live;
-- this file documents that reality (idempotently) rather than introducing
-- new columns. Unlike the original 0002/0003 additions, there is NO
-- separate profile_details table — the matching engine reads/writes these
-- columns directly on `profiles`.
--
-- pgvector is already enabled (00_extensions.sql, 0001). Dimension is 768,
-- not the 1536 used by document_chunks — this is a different embedding
-- model, intentionally: whatever generates building_embedding/
-- looking_for_embedding is a separate concern from the event-content RAG
-- pipeline.
--
-- No RLS changes needed: these are plain columns on `profiles`, already
-- covered by the row-level policies in 03_profiles.sql (0001) —
-- profiles_select_self_or_admin / profiles_update_self_or_admin. Not added
-- to protect_profile_role()'s guard either — these are user-editable
-- matching preferences, not system-derived facts like auth_provider.
-- ============================================================================
alter table profiles
  add column if not exists building                text,
  add column if not exists looking_for              text,
  add column if not exists intents                  profile_intent[],
  add column if not exists skills                    jsonb not null default '[]'::jsonb,
  add column if not exists offer_tags                jsonb not null default '[]'::jsonb,
  add column if not exists languages                 text[],
  add column if not exists matchmaking_opt_in        boolean not null default false,
  add column if not exists contact_visibility        profile_contact_visibility not null default 'on_match',
  add column if not exists building_embedding        vector(768),
  add column if not exists looking_for_embedding     vector(768);

comment on column profiles.building is
  '"What are you building / working on right now" — free text, embedded into building_embedding for reciprocal matching.';
comment on column profiles.looking_for is
  '"Who would be a great person for you to meet here" — free text, embedded into looking_for_embedding.';
comment on column profiles.matchmaking_opt_in is
  'Consent to be shown to and matched with other participants. Nothing should surface this profile in matching results while false.';

create index if not exists idx_profiles_building_embedding
  on profiles using hnsw (building_embedding vector_cosine_ops);
create index if not exists idx_profiles_looking_for_embedding
  on profiles using hnsw (looking_for_embedding vector_cosine_ops);

