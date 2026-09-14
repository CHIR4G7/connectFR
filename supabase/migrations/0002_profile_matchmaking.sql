-- ============================================================================
-- EventIQ — Supabase schema (v2)
-- GENERATED FILE — do not hand-edit. Source of truth lives in:
--   supabase/schema/0002_profile_matchmaking/*.sql
-- Regenerate with: supabase/schema/build.sh 0002_profile_matchmaking
-- ============================================================================

-- ---- source: schema/0002_profile_matchmaking/01_enums.sql ----
-- ============================================================================
-- 01. New enum for this migration.
--
-- profile_attendee_type is deliberately separate from app_role: app_role
-- governs *permissions* (can this account create events / upload content),
-- while attendee_type captures "what kind of person is this" for
-- matchmaking — a plain fact about the user, not a capability grant. Keeping
-- them apart means a role change never has to reason about attendee_type
-- (or vice versa).
-- ============================================================================
create type profile_attendee_type as enum ('student', 'professional');

-- ---- source: schema/0002_profile_matchmaking/02_profiles_matchmaking_fields.sql ----
-- ============================================================================
-- 02. profiles — matchmaking fields.
--
-- Adds:
--   - auth_provider: which Supabase Auth provider created this account
--     ('email', 'google', 'linkedin_oidc', ...) — read straight off
--     auth.users.raw_app_meta_data, which Supabase Auth sets itself, not
--     something the client sends. System-derived, so it's added to the
--     same role-style guard as `role`/`speaker_status` below.
--   - attendee_type / college / company / years_of_experience: optional
--     matchmaking inputs. All nullable — existing rows have none of this,
--     and even at signup these are "can add", not required.
-- ============================================================================
alter table profiles
  add column attendee_type      profile_attendee_type,
  add column college            text,
  add column company            text,
  add column years_of_experience smallint,
  add column auth_provider      text not null default 'email';

alter table profiles
  add constraint college_only_for_students check (
    college is null or attendee_type = 'student'
  ),
  add constraint professional_fields_only_for_professionals check (
    (company is null and years_of_experience is null) or attendee_type = 'professional'
  ),
  add constraint years_of_experience_non_negative check (
    years_of_experience is null or years_of_experience >= 0
  );

-- ----------------------------------------------------------------------------
-- handle_new_user() — extended to populate the new columns from signup
-- metadata, and to derive auth_provider from Supabase Auth's own
-- raw_app_meta_data instead of trusting client input for it.
--
-- Also now writes `interests` (jsonb array) directly when the client sends
-- structured tags at signup, instead of leaving it for a separate
-- rule-based tagging pass to fill in later — see docs/database-v2-supabase.md
-- §5 for the original raw_interests-only design this replaces.
-- ----------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role app_role;
  requested_attendee_type profile_attendee_type;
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

  requested_attendee_type := nullif(new.raw_user_meta_data ->> 'attendee_type', '')::profile_attendee_type;

  insert into public.profiles (
    id, full_name, email, role, speaker_status, raw_interests, interests,
    attendee_type, college, company, years_of_experience, auth_provider
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    requested_role,
    case when requested_role = 'speaker' then 'pending'::speaker_verification_status else null end,
    new.raw_user_meta_data ->> 'raw_interests',
    coalesce(new.raw_user_meta_data -> 'interests', '[]'::jsonb),
    requested_attendee_type,
    nullif(new.raw_user_meta_data ->> 'college', ''),
    nullif(new.raw_user_meta_data ->> 'company', ''),
    nullif(new.raw_user_meta_data ->> 'years_of_experience', '')::smallint,
    coalesce(new.raw_app_meta_data ->> 'provider', 'email')
  );

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- protect_profile_role() — extended to also lock auth_provider behind the
-- same admin-only guard as role/speaker_status, since it's meant to reflect
-- how the account was actually created, not something the owner can edit.
-- ----------------------------------------------------------------------------
create or replace function protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    new.role is distinct from old.role
    or new.speaker_status is distinct from old.speaker_status
    or new.auth_provider is distinct from old.auth_provider
  ) then
    if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
      raise exception 'Only an admin can change role, speaker verification status, or auth provider';
    end if;
  end if;
  return new;
end;
$$;

-- ---- source: schema/0002_profile_matchmaking/03_resumes.sql ----
-- ============================================================================
-- 03. resumes — one row per uploaded resume, metadata only (the file itself
-- lives in Supabase Storage, mirroring the event_documents/storage_path
-- pattern from 06_event_documents.sql).
--
-- extraction_status/extracted_data exist so a future AI parsing job has
-- somewhere to write structured matchmaking data (skills, highlights, ...),
-- but nothing populates them yet as of this migration — backend2 has no
-- LLM provider wired up. Every row sits at 'pending' with an empty
-- extracted_data until that job exists.
-- ============================================================================
create table resumes (
  id                uuid primary key default gen_random_uuid(),
  profile_id        uuid not null references profiles (id) on delete cascade,
  file_name         text not null,
  file_type         text not null,
  storage_path      text not null,
  extraction_status ingestion_status not null default 'pending',
  extracted_data    jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on table resumes is
  'Uploaded resumes, metadata only — file bytes live in Supabase Storage (bucket "resumes") at storage_path. extraction_status/extracted_data are for a future AI parsing job, not implemented yet.';

create index idx_resumes_profile_id on resumes (profile_id);

create trigger trg_resumes_updated_at
  before update on resumes
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security — owner or admin only. Unlike event content, a resume
-- is private: no "other participants can browse this" case exists here.
-- ----------------------------------------------------------------------------
alter table resumes enable row level security;

create policy resumes_select on resumes
  for select
  using (profile_id = auth.uid() or is_admin());

create policy resumes_insert on resumes
  for insert
  with check (profile_id = auth.uid() or is_admin());

create policy resumes_update on resumes
  for update
  using (profile_id = auth.uid() or is_admin())
  with check (profile_id = auth.uid() or is_admin());

create policy resumes_delete on resumes
  for delete
  using (profile_id = auth.uid() or is_admin());

-- ----------------------------------------------------------------------------
-- Storage bucket + policies — private bucket, 5MB cap, resume-ish MIME
-- types only. Objects must be uploaded under `${auth.uid()}/...` (the app
-- is responsible for building that path); policies below enforce that a
-- user can only touch their own folder, admins can touch any.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

create policy resumes_storage_select on storage.objects
  for select
  using (
    bucket_id = 'resumes'
    and ((storage.foldername(name))[1] = auth.uid()::text or is_admin())
  );

create policy resumes_storage_insert on storage.objects
  for insert
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy resumes_storage_update on storage.objects
  for update
  using (
    bucket_id = 'resumes'
    and ((storage.foldername(name))[1] = auth.uid()::text or is_admin())
  )
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy resumes_storage_delete on storage.objects
  for delete
  using (
    bucket_id = 'resumes'
    and ((storage.foldername(name))[1] = auth.uid()::text or is_admin())
  );

