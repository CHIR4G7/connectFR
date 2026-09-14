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
