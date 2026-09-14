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
