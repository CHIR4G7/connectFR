-- ============================================================================
-- EventIQ — Supabase schema (v2)
-- GENERATED FILE — do not hand-edit. Source of truth lives in:
--   supabase/schema/0001_initial_schema/*.sql
-- Regenerate with: supabase/schema/build.sh 0001_initial_schema
-- ============================================================================

-- ---- source: schema/0001_initial_schema/00_extensions.sql ----
-- ============================================================================
-- 00. Extensions
-- ============================================================================
create extension if not exists pgcrypto;   -- gen_random_uuid()
create extension if not exists vector;     -- pgvector, replaces external Chroma store

-- ---- source: schema/0001_initial_schema/01_enums.sql ----
-- ============================================================================
-- 01. Enums
-- ============================================================================
create type app_role as enum ('student', 'speaker', 'admin');
create type speaker_verification_status as enum ('pending', 'verified', 'rejected');
create type ingestion_status as enum ('pending', 'processing', 'completed', 'failed');
create type answer_type as enum ('ai', 'manual');
create type answer_status as enum ('pending', 'approved', 'rejected');
create type match_confidence as enum ('excellent', 'strong', 'relevant', 'weak');
create type job_type as enum ('process_content', 'generate_profiles', 'generate_matches', 'generate_insights');
create type job_status as enum ('pending', 'processing', 'completed', 'failed');

-- ---- source: schema/0001_initial_schema/02_helper_functions.sql ----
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

-- ---- source: schema/0001_initial_schema/03_profiles.sql ----
-- ============================================================================
-- 03. profiles — extends auth.users (1:1).
-- Merges the old `users` + `user_profiles` tables from the SQLite schema
-- into one row per person. `role` is GLOBAL (not per-event): a user is a
-- student, speaker, or admin everywhere — see docs/database-v2-supabase.md.
-- ============================================================================
create table profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  full_name        text not null,
  email            text,
  role             app_role not null default 'student',
  -- only meaningful when role = 'speaker'; null for students/admins
  speaker_status   speaker_verification_status,
  raw_interests    text,
  interests        jsonb not null default '[]'::jsonb,
  profile_summary  text,
  is_sample        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint speaker_status_only_for_speakers check (
    (role = 'speaker' and speaker_status is not null)
    or (role <> 'speaker' and speaker_status is null)
  )
);

comment on table profiles is
  'One row per auth.users identity. role is GLOBAL (not per-event): a user is a student, speaker, or admin everywhere. Speakers additionally carry a verification_status gate before they may upload content.';

create index idx_profiles_role on profiles (role);

create trigger trg_profiles_updated_at
  before update on profiles
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- Self-registration: a row is created automatically whenever someone signs up
-- via Supabase Auth. Requested role/full_name are read from the signup
-- metadata (`supabase.auth.signUp({ options: { data: { full_name, role } } })`).
-- Runs SECURITY DEFINER as the function/table owner, which is exempt from RLS,
-- so this is the *only* way rows get inserted into profiles (no INSERT policy
-- is granted to authenticated users below).
-- ----------------------------------------------------------------------------
create function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role app_role;
begin
  requested_role := coalesce(
    (new.raw_user_meta_data ->> 'role')::app_role,
    'student'::app_role
  );

  -- Nobody can self-register as admin; only an existing admin can promote
  -- someone afterwards (see protect_profile_role trigger below).
  if requested_role = 'admin' then
    requested_role := 'student';
  end if;

  insert into public.profiles (id, full_name, email, role, speaker_status, raw_interests)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    requested_role,
    case when requested_role = 'speaker' then 'pending'::speaker_verification_status else null end,
    new.raw_user_meta_data ->> 'raw_interests'
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ----------------------------------------------------------------------------
-- Guard: users may edit their own name/interests, but only an admin may
-- change `role` or `speaker_status` (prevents self-promotion to speaker/admin).
-- ----------------------------------------------------------------------------
create function protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.role is distinct from old.role or new.speaker_status is distinct from old.speaker_status) then
    if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
      raise exception 'Only an admin can change role or speaker verification status';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_protect_profile_role
  before update on profiles
  for each row execute function protect_profile_role();

-- ----------------------------------------------------------------------------
-- Helper functions used by RLS policies from here through the rest of the
-- schema. These are LANGUAGE SQL, so Postgres resolves their body against
-- the catalog immediately at CREATE FUNCTION time (unlike the LANGUAGE
-- plpgsql functions above) — they MUST come after `create table profiles`,
-- which is why they live here instead of in 02_helper_functions.sql.
-- ----------------------------------------------------------------------------

-- Is the current JWT's user a platform admin?
create function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Is the current JWT's user a *verified* speaker?
create function is_verified_speaker()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'speaker' and speaker_status = 'verified'
  );
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Full row read/write limited to: the row's own owner, or an admin.
-- (Cross-user "who else is at this event" access goes through the
-- event_participant_directory() function defined in 05_event_participants.sql,
-- not this table directly.)
-- ----------------------------------------------------------------------------
alter table profiles enable row level security;

create policy profiles_select_self_or_admin on profiles
  for select
  using (id = auth.uid() or is_admin());

create policy profiles_update_self_or_admin on profiles
  for update
  using (id = auth.uid() or is_admin())
  with check (id = auth.uid() or is_admin());
  -- role/speaker_status changes are further restricted by the
  -- trg_protect_profile_role trigger regardless of this policy.

create policy profiles_delete_admin_only on profiles
  for delete
  using (is_admin());

-- No INSERT policy: rows are created only via the handle_new_user() trigger.

-- ---- source: schema/0001_initial_schema/04_events.sql ----
-- ============================================================================
-- 04. events
-- Only admins may create/manage events in this design (global-admin model).
-- ============================================================================
create table events (
  id           uuid primary key default gen_random_uuid(),
  created_by   uuid not null default auth.uid() references profiles (id),
  title        text not null check (char_length(title) between 1 and 255),
  description  text,
  event_code   text not null unique,
  start_time   timestamptz,
  end_time     timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table events is
  'Only admins may create/manage events in this design (global-admin model). created_by records which admin created it, for auditing only — any admin can manage any event.';

create index idx_events_event_code on events (event_code);
create index idx_events_created_by on events (created_by);

create trigger trg_events_updated_at
  before update on events
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Anyone signed in can browse/discover events (needed for the join-by-code
-- flow); only admins can create or manage them.
-- ----------------------------------------------------------------------------
alter table events enable row level security;

create policy events_select_authenticated on events
  for select
  using (auth.role() = 'authenticated');

create policy events_insert_admin_only on events
  for insert
  with check (is_admin());

create policy events_update_admin_only on events
  for update
  using (is_admin())
  with check (is_admin());

create policy events_delete_admin_only on events
  for delete
  using (is_admin());

-- ---- source: schema/0001_initial_schema/05_event_participants.sql ----
-- ============================================================================
-- 05. event_participants — replaces `event_attendees`. Generalized to cover
-- BOTH students and speakers registering their involvement in an event (a
-- speaker must have a row here for the event before they can upload content
-- for it). Adds the (event_id, user_id) uniqueness the old schema was
-- missing.
-- ============================================================================
create table event_participants (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references events (id) on delete cascade,
  user_id    uuid not null references profiles (id) on delete cascade,
  joined_at  timestamptz not null default now(),

  unique (event_id, user_id)
);

create index idx_event_participants_event_id on event_participants (event_id);
create index idx_event_participants_user_id on event_participants (user_id);

-- ----------------------------------------------------------------------------
-- Networking directory: lets any participant of an event see the *names and
-- roles* of other participants in that same event, without exposing full
-- profiles (email, raw_interests, etc.) or requiring a public SELECT policy
-- on the profiles table itself. Explicit SECURITY DEFINER function rather
-- than a bare view, so the exposed columns and the access check are both
-- explicit in one place.
-- ----------------------------------------------------------------------------
create function event_participant_directory(p_event_id uuid)
returns table (user_id uuid, full_name text, role app_role)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.full_name, p.role
  from event_participants ep
  join profiles p on p.id = ep.user_id
  where ep.event_id = p_event_id
    and (
      is_admin()
      or exists (
        select 1 from event_participants me
        where me.event_id = p_event_id and me.user_id = auth.uid()
      )
    );
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Any participant of an event can see the roster for that event (networking);
-- students/speakers can self-register; admin can do anything.
-- ----------------------------------------------------------------------------
alter table event_participants enable row level security;

create policy event_participants_select on event_participants
  for select
  using (
    is_admin()
    or event_id in (select event_id from event_participants my where my.user_id = auth.uid())
  );

create policy event_participants_insert on event_participants
  for insert
  with check (
    is_admin()
    or (
      user_id = auth.uid()
      and exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('student', 'speaker'))
    )
  );

create policy event_participants_update_admin_only on event_participants
  for update
  using (is_admin())
  with check (is_admin());

create policy event_participants_delete on event_participants
  for delete
  using (user_id = auth.uid() or is_admin());

-- ---- source: schema/0001_initial_schema/06_event_documents.sql ----
-- ============================================================================
-- 06. event_documents — speaker-uploaded content, metadata only.
-- `speaker_id` is now a real FK to profiles (was a free-text field).
-- `file_path` -> `storage_path`, pointing at a Supabase Storage object
-- instead of local disk.
-- ============================================================================
create table event_documents (
  id                uuid primary key default gen_random_uuid(),
  event_id          uuid not null references events (id) on delete cascade,
  speaker_id        uuid not null references profiles (id),
  title             text not null,
  file_name         text not null,
  file_type         text not null,
  storage_path      text not null,
  ingestion_status  ingestion_status not null default 'pending',
  chunk_count       integer not null default 0,
  metadata          jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  processed_at      timestamptz
);

create index idx_event_documents_event_id on event_documents (event_id);
create index idx_event_documents_speaker_id on event_documents (speaker_id);

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Any event participant (student or speaker) can see what's been uploaded;
-- only a *verified* speaker can upload for an event they've joined, or admin.
-- ----------------------------------------------------------------------------
alter table event_documents enable row level security;

create policy event_documents_select on event_documents
  for select
  using (
    is_admin()
    or speaker_id = auth.uid()
    or event_id in (select event_id from event_participants where user_id = auth.uid())
  );

create policy event_documents_insert on event_documents
  for insert
  with check (
    is_admin()
    or (
      speaker_id = auth.uid()
      and is_verified_speaker()
      and event_id in (select event_id from event_participants where user_id = auth.uid())
    )
  );

create policy event_documents_update on event_documents
  for update
  using (is_admin() or speaker_id = auth.uid())
  with check (is_admin() or speaker_id = auth.uid());

create policy event_documents_delete on event_documents
  for delete
  using (is_admin() or speaker_id = auth.uid());

-- ---- source: schema/0001_initial_schema/07_document_chunks.sql ----
-- ============================================================================
-- 07. document_chunks — NEW. Replaces the external Chroma vector store with
-- pgvector, so embeddings live alongside the rest of the data. Dimension
-- (1536) matches the existing EMBEDDING_DIMENSIONS setting; adjust to match
-- whatever embedding model is finalized.
-- ============================================================================
create table document_chunks (
  id            uuid primary key default gen_random_uuid(),
  document_id   uuid not null references event_documents (id) on delete cascade,
  event_id      uuid not null references events (id) on delete cascade,
  chunk_index   integer not null,
  content       text not null,
  embedding     vector(1536),
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),

  unique (document_id, chunk_index)
);

create index idx_document_chunks_event_id on document_chunks (event_id);

-- Approximate-nearest-neighbor index for similarity search. Build/tune this
-- after there is representative data (ivfflat needs ANALYZE + a reasonable
-- `lists` value; consider `hnsw` instead if on pgvector >= 0.5).
create index idx_document_chunks_embedding on document_chunks
  using ivfflat (embedding vector_cosine_ops) with (lists = 100);

comment on table document_chunks is
  'Vector-search table replacing the local Chroma collections keyed by event_{event_id}. Similarity search in production should go through a SECURITY DEFINER RPC (e.g. match_document_chunks(event_id, query_embedding, k)) called with the caller''s JWT, or via the service_role key from the backend, rather than raw table SELECTs, for performance.';

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Read access mirrors the parent document; writes are admin/service-role
-- only (the ingestion pipeline runs with the service_role key, which always
-- bypasses RLS — these policies exist to block direct writes from end-user
-- JWTs, not to authorize the pipeline itself).
-- ----------------------------------------------------------------------------
alter table document_chunks enable row level security;

create policy document_chunks_select on document_chunks
  for select
  using (
    is_admin()
    or exists (
      select 1 from event_documents ed
      where ed.id = document_chunks.document_id
        and (
          ed.speaker_id = auth.uid()
          or ed.event_id in (select event_id from event_participants where user_id = auth.uid())
        )
    )
  );

create policy document_chunks_write_admin_only on document_chunks
  for insert
  with check (is_admin());

create policy document_chunks_update_admin_only on document_chunks
  for update
  using (is_admin())
  with check (is_admin());

create policy document_chunks_delete_admin_only on document_chunks
  for delete
  using (is_admin());

-- ---- source: schema/0001_initial_schema/08_questions_and_answers.sql ----
-- ============================================================================
-- 08. questions + answers — the attendee Q&A flow.
-- ============================================================================
create table questions (
  id             uuid primary key default gen_random_uuid(),
  event_id       uuid not null references events (id) on delete cascade,
  asked_by       uuid references profiles (id) on delete set null,
  question_text  text not null,
  topic          text,
  created_at     timestamptz not null default now()
);

create index idx_questions_event_id on questions (event_id);
create index idx_questions_asked_by on questions (asked_by);

create table answers (
  id            uuid primary key default gen_random_uuid(),
  question_id   uuid not null unique references questions (id) on delete cascade,
  answer_text   text,
  answer_type   answer_type not null default 'ai',
  confidence    numeric,
  sources       jsonb not null default '[]'::jsonb,
  status        answer_status not null default 'pending',
  -- speaker (or admin) who generated/approved/edited this answer
  answered_by   uuid references profiles (id),
  created_at    timestamptz not null default now(),
  approved_at   timestamptz
);

-- ----------------------------------------------------------------------------
-- Row Level Security — questions
-- Any participant of the event can view/ask questions; the asker can
-- retract their own; the event's speaker(s) or admin can tag a topic.
-- ----------------------------------------------------------------------------
alter table questions enable row level security;

create policy questions_select on questions
  for select
  using (
    is_admin()
    or asked_by = auth.uid()
    or event_id in (select event_id from event_participants where user_id = auth.uid())
  );

create policy questions_insert on questions
  for insert
  with check (
    is_admin()
    or (
      (asked_by = auth.uid() or asked_by is null)
      and event_id in (select event_id from event_participants where user_id = auth.uid())
    )
  );

create policy questions_update on questions
  for update
  using (
    is_admin()
    or event_id in (select event_id from event_documents where speaker_id = auth.uid())
  )
  with check (
    is_admin()
    or event_id in (select event_id from event_documents where speaker_id = auth.uid())
  );

create policy questions_delete on questions
  for delete
  using (is_admin() or asked_by = auth.uid());

-- ----------------------------------------------------------------------------
-- Row Level Security — answers
-- Visible to the asker, any event participant, or admin. Only the event's
-- speaker(s) or admin may generate/edit/approve an answer — this is the
-- moderation workflow ("APPROVED"/"REJECTED") the old schema never wired up.
-- ----------------------------------------------------------------------------
alter table answers enable row level security;

create policy answers_select on answers
  for select
  using (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answers.question_id
        and (
          q.asked_by = auth.uid()
          or q.event_id in (select event_id from event_participants where user_id = auth.uid())
        )
    )
  );

create policy answers_insert on answers
  for insert
  with check (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answers.question_id
        and q.event_id in (select event_id from event_documents where speaker_id = auth.uid())
    )
  );

create policy answers_update on answers
  for update
  using (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answers.question_id
        and q.event_id in (select event_id from event_documents where speaker_id = auth.uid())
    )
  )
  with check (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answers.question_id
        and q.event_id in (select event_id from event_documents where speaker_id = auth.uid())
    )
  );

create policy answers_delete_admin_only on answers
  for delete
  using (is_admin());

-- ---- source: schema/0001_initial_schema/09_matches_and_introductions.sql ----
-- ============================================================================
-- 09. matches + introductions — the AI matchmaking / networking flow.
-- ============================================================================
create table matches (
  id                    uuid primary key default gen_random_uuid(),
  event_participant_id  uuid not null references event_participants (id) on delete cascade,
  matched_topic         text not null,
  -- optional: which speaker's document this match points at, for speaker-side visibility
  matched_document_id   uuid references event_documents (id),
  score                 numeric not null,
  confidence            match_confidence not null,
  reason                text,
  created_at            timestamptz not null default now()
);

create index idx_matches_event_participant_id on matches (event_participant_id);

create table introductions (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null unique references matches (id) on delete cascade,
  message    text not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Row Level Security — matches
-- A student sees their own matches; a speaker can see matches that pointed
-- at their content; admin sees everything.
-- ----------------------------------------------------------------------------
alter table matches enable row level security;

create policy matches_select on matches
  for select
  using (
    is_admin()
    or event_participant_id in (select id from event_participants where user_id = auth.uid())
    or matched_document_id in (select id from event_documents where speaker_id = auth.uid())
  );

create policy matches_insert on matches
  for insert
  with check (
    is_admin()
    or event_participant_id in (select id from event_participants where user_id = auth.uid())
  );

create policy matches_update_admin_only on matches
  for update
  using (is_admin())
  with check (is_admin());

create policy matches_delete_admin_only on matches
  for delete
  using (is_admin());

-- ----------------------------------------------------------------------------
-- Row Level Security — introductions
-- ----------------------------------------------------------------------------
alter table introductions enable row level security;

create policy introductions_select on introductions
  for select
  using (
    is_admin()
    or match_id in (
      select id from matches
      where event_participant_id in (select id from event_participants where user_id = auth.uid())
    )
  );

create policy introductions_insert on introductions
  for insert
  with check (
    is_admin()
    or match_id in (
      select id from matches
      where event_participant_id in (select id from event_participants where user_id = auth.uid())
    )
  );

create policy introductions_update_admin_only on introductions
  for update
  using (is_admin())
  with check (is_admin());

create policy introductions_delete_admin_only on introductions
  for delete
  using (is_admin());

-- ---- source: schema/0001_initial_schema/10_processing_jobs.sql ----
-- ============================================================================
-- 10. processing_jobs — internal/admin-only job tracking (was unused in the
-- old app; kept for a future async pipeline, e.g. via pg_cron / Edge
-- Functions / a queue).
-- ============================================================================
create table processing_jobs (
  id            uuid primary key default gen_random_uuid(),
  event_id      uuid not null references events (id) on delete cascade,
  job_type      job_type not null,
  status        job_status not null default 'pending',
  result        jsonb not null default '{}'::jsonb,
  error_message text,
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

create index idx_processing_jobs_event_id on processing_jobs (event_id);

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Internal bookkeeping: admin/service-role only, end to end.
-- ----------------------------------------------------------------------------
alter table processing_jobs enable row level security;

create policy processing_jobs_admin_only on processing_jobs
  for all
  using (is_admin())
  with check (is_admin());

