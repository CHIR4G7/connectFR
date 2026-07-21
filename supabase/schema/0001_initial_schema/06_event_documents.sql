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
