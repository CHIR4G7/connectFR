-- ============================================================================
-- 08. questions + answers — the attendee Q&A flow.
-- ============================================================================
create table questions (
  id             uuid primary key default gen_random_uuid(),
  event_id       uuid not null references events (id) on delete cascade,
  asked_by       uuid references profiles (id) on delete set null,
  question_text  text not null,
  topic          text,
  created_at     timestamptz not null default now()
);

create index idx_questions_event_id on questions (event_id);
create index idx_questions_asked_by on questions (asked_by);

create table answers (
  id            uuid primary key default gen_random_uuid(),
  question_id   uuid not null unique references questions (id) on delete cascade,
  answer_text   text,
  answer_type   answer_type not null default 'ai',
  confidence    numeric,
  sources       jsonb not null default '[]'::jsonb,
  status        answer_status not null default 'pending',
  -- speaker (or admin) who generated/approved/edited this answer
  answered_by   uuid references profiles (id),
  created_at    timestamptz not null default now(),
  approved_at   timestamptz
);

-- ----------------------------------------------------------------------------
-- Row Level Security — questions
-- Any participant of the event can view/ask questions; the asker can
-- retract their own; the event's speaker(s) or admin can tag a topic.
-- ----------------------------------------------------------------------------
alter table questions enable row level security;

create policy questions_select on questions
  for select
  using (
    is_admin()
    or asked_by = auth.uid()
    or event_id in (select event_id from event_participants where user_id = auth.uid())
  );

create policy questions_insert on questions
  for insert
  with check (
    is_admin()
    or (
      (asked_by = auth.uid() or asked_by is null)
      and event_id in (select event_id from event_participants where user_id = auth.uid())
    )
  );

create policy questions_update on questions
  for update
  using (
    is_admin()
    or event_id in (select event_id from event_documents where speaker_id = auth.uid())
  )
  with check (
    is_admin()
    or event_id in (select event_id from event_documents where speaker_id = auth.uid())
  );

create policy questions_delete on questions
  for delete
  using (is_admin() or asked_by = auth.uid());

-- ----------------------------------------------------------------------------
-- Row Level Security — answers
-- Visible to the asker, any event participant, or admin. Only the event's
-- speaker(s) or admin may generate/edit/approve an answer — this is the
-- moderation workflow ("APPROVED"/"REJECTED") the old schema never wired up.
-- ----------------------------------------------------------------------------
alter table answers enable row level security;

create policy answers_select on answers
  for select
  using (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answers.question_id
        and (
          q.asked_by = auth.uid()
          or q.event_id in (select event_id from event_participants where user_id = auth.uid())
        )
    )
  );

create policy answers_insert on answers
  for insert
  with check (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answers.question_id
        and q.event_id in (select event_id from event_documents where speaker_id = auth.uid())
    )
  );

create policy answers_update on answers
  for update
  using (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answers.question_id
        and q.event_id in (select event_id from event_documents where speaker_id = auth.uid())
    )
  )
  with check (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answers.question_id
        and q.event_id in (select event_id from event_documents where speaker_id = auth.uid())
    )
  );

create policy answers_delete_admin_only on answers
  for delete
  using (is_admin());
