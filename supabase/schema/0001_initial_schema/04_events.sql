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
