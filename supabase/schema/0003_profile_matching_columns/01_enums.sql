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
