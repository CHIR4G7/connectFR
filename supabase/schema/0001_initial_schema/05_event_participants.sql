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
