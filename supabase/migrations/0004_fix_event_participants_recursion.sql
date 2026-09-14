-- ============================================================================
-- EventIQ — Supabase schema (v2)
-- GENERATED FILE — do not hand-edit. Source of truth lives in:
--   supabase/schema/0004_fix_event_participants_recursion/*.sql
-- Regenerate with: supabase/schema/build.sh 0004_fix_event_participants_recursion
-- ============================================================================

-- ---- source: schema/0004_fix_event_participants_recursion/01_fix_recursion.sql ----
-- ============================================================================
-- 01. Fix "infinite recursion detected in policy for relation
-- event_participants" — a bug in the original schema (05_event_participants.sql,
-- 0001), not something introduced later. Surfaced as a 500 the moment
-- anyone actually tried to join an event.
--
-- Root cause: event_participants_select's USING clause runs a SELECT
-- against event_participants from *within a policy on event_participants
-- itself*. Every query against the table re-evaluates its own RLS
-- policies, including the one being evaluated — so the inner SELECT
-- re-triggers the same policy, which runs the inner SELECT again, forever,
-- until Postgres detects the cycle and errors instead of hanging.
--
-- Fix: same pattern already used elsewhere in this schema (is_admin(),
-- is_verified_speaker(), event_participant_directory()) — move the
-- self-referencing lookup into a SECURITY DEFINER function. Functions like
-- this are owned by the migration-running role, which (as the table
-- owner) is exempt from event_participants' RLS, so the lookup inside the
-- function doesn't re-trigger the policy and the recursion is broken.
-- ============================================================================
create or replace function my_event_participant_event_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select event_id from event_participants where user_id = auth.uid();
$$;

drop policy if exists event_participants_select on event_participants;

create policy event_participants_select on event_participants
  for select
  using (
    is_admin()
    or event_id in (select my_event_participant_event_ids())
  );

