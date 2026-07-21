-- ============================================================================
-- 07. document_chunks — NEW. Replaces the external Chroma vector store with
-- pgvector, so embeddings live alongside the rest of the data. Dimension
-- (1536) matches the existing EMBEDDING_DIMENSIONS setting; adjust to match
-- whatever embedding model is finalized.
-- ============================================================================
create table document_chunks (
  id            uuid primary key default gen_random_uuid(),
  document_id   uuid not null references event_documents (id) on delete cascade,
  event_id      uuid not null references events (id) on delete cascade,
  chunk_index   integer not null,
  content       text not null,
  embedding     vector(1536),
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),

  unique (document_id, chunk_index)
);

create index idx_document_chunks_event_id on document_chunks (event_id);

-- Approximate-nearest-neighbor index for similarity search. Build/tune this
-- after there is representative data (ivfflat needs ANALYZE + a reasonable
-- `lists` value; consider `hnsw` instead if on pgvector >= 0.5).
create index idx_document_chunks_embedding on document_chunks
  using ivfflat (embedding vector_cosine_ops) with (lists = 100);

comment on table document_chunks is
  'Vector-search table replacing the local Chroma collections keyed by event_{event_id}. Similarity search in production should go through a SECURITY DEFINER RPC (e.g. match_document_chunks(event_id, query_embedding, k)) called with the caller''s JWT, or via the service_role key from the backend, rather than raw table SELECTs, for performance.';

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Read access mirrors the parent document; writes are admin/service-role
-- only (the ingestion pipeline runs with the service_role key, which always
-- bypasses RLS — these policies exist to block direct writes from end-user
-- JWTs, not to authorize the pipeline itself).
-- ----------------------------------------------------------------------------
alter table document_chunks enable row level security;

create policy document_chunks_select on document_chunks
  for select
  using (
    is_admin()
    or exists (
      select 1 from event_documents ed
      where ed.id = document_chunks.document_id
        and (
          ed.speaker_id = auth.uid()
          or ed.event_id in (select event_id from event_participants where user_id = auth.uid())
        )
    )
  );

create policy document_chunks_write_admin_only on document_chunks
  for insert
  with check (is_admin());

create policy document_chunks_update_admin_only on document_chunks
  for update
  using (is_admin())
  with check (is_admin());

create policy document_chunks_delete_admin_only on document_chunks
  for delete
  using (is_admin());
