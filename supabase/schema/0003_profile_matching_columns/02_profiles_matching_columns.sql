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
