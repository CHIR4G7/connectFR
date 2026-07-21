-- ============================================================================
-- 10. processing_jobs — internal/admin-only job tracking (was unused in the
-- old app; kept for a future async pipeline, e.g. via pg_cron / Edge
-- Functions / a queue).
-- ============================================================================
create table processing_jobs (
  id            uuid primary key default gen_random_uuid(),
  event_id      uuid not null references events (id) on delete cascade,
  job_type      job_type not null,
  status        job_status not null default 'pending',
  result        jsonb not null default '{}'::jsonb,
  error_message text,
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

create index idx_processing_jobs_event_id on processing_jobs (event_id);

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Internal bookkeeping: admin/service-role only, end to end.
-- ----------------------------------------------------------------------------
alter table processing_jobs enable row level security;

create policy processing_jobs_admin_only on processing_jobs
  for all
  using (is_admin())
  with check (is_admin());
