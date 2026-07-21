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
