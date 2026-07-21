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
