# EventIQ — Supabase Database Design (v2)

Companion to `database.md` (the old SQLite/pre-Supabase schema). This document covers the redesigned schema in `supabase/migrations/0001_init.sql`, built around three global roles — **student**, **speaker**, **admin** — with Row Level Security (RLS) enforcing what each role can do at the database layer itself, not just in application code.

The SQL has been parsed against a real Postgres grammar (via `pglast`/`libpg_query`) to confirm it's syntactically valid; a full apply-and-exercise pass against a live Supabase project (or local `supabase start`) is still recommended before treating it as final — see "Before you run this" at the end.

---

## 1. Role model (decisions made)

These were confirmed with you before designing the schema, and drive every RLS policy below:

- **Role is global, not per-event.** A user's `role` lives on their `profiles` row and applies everywhere — no "student in Event A, speaker in Event B" split. If that changes later, `role` would need to move onto `event_participants` instead (see §6).
- **Admin is a global platform role**, not "whoever created the event." Only accounts with `profiles.role = 'admin'` can create or manage events at all; students and speakers cannot self-serve event creation.
- **Speakers self-register, then need admin verification.** Anyone can sign up and pick "speaker" as their intent, but `profiles.speaker_status` starts at `pending` and must be flipped to `verified` by an admin before that account can actually upload content. This mirrors how the old `is_sample` flag worked but adds a real gate.

## 2. Schema at a glance

```
auth.users (Supabase-managed)
      │ 1:1 (trigger-created)
      ▼
profiles  ── role: student | speaker | admin
      │              speaker_status: pending | verified | rejected (speakers only)
      │
      ├──< event_participants >── events           (many-to-many: who's registered to which event)
      │         │                     │
      │         │                     ├──< event_documents ── speaker's uploaded content
      │         │                     │         │
      │         │                     │         └──< document_chunks (pgvector embeddings)
      │         │                     │
      │         │                     ├──< questions ──1 answers
      │         │                     │
      │         │                     └──< processing_jobs (unused today, kept for async jobs)
      │         │
      │         └──< matches ──1 introductions
      │
      └── (profile fields: raw_interests, interests jsonb, profile_summary)
```

Key structural changes from the old SQLite schema (full detail in §4):
- `users` + `user_profiles` merged into one `profiles` table (they were always 1:1).
- `event_attendees` renamed `event_participants` and generalized: both students *and* speakers get a row here (a speaker must join an event before uploading to it).
- `event_documents.speaker_id` is now a real foreign key to `profiles`, not a free-text string.
- New `document_chunks` table with a `vector(1536)` column (pgvector) — replaces the external Chroma store entirely, so embeddings live in Postgres alongside everything else and can be secured by the same RLS system.
- All previously free-string "enum-ish" columns (`role`, `ingestion_status`, `answer_type`/`status`, `confidence`, `job_type`/`status`) are now real Postgres `enum` types.
- Added the `(event_id, user_id)` uniqueness constraint the old `event_attendees` table was missing.

## 3. Role capability matrix

What each role can actually do, as enforced by the RLS policies in `0001_init.sql` (not just app-level convention — a leaked/misused JWT for a student account cannot do the speaker/admin rows below, the database itself will reject it):

| Capability | Student | Speaker (verified) | Admin |
|---|---|---|---|
| Sign up / get a `profiles` row | ✅ (self) | ✅ (self, starts `speaker_status='pending'`) | — (promoted by an existing admin, never self-serve) |
| Edit own name / interests | ✅ | ✅ | ✅ |
| Change own `role` or `speaker_status` | ❌ (blocked by trigger) | ❌ | ✅ (for any user) |
| View another user's full profile | ❌ | ❌ | ✅ |
| See names/roles of others in a shared event ("who's here") | ✅ via `event_participant_directory()` | ✅ | ✅ |
| Browse/discover events | ✅ | ✅ | ✅ |
| Create / edit / delete an event | ❌ | ❌ | ✅ |
| Join an event (`event_participants` row) | ✅ (self) | ✅ (self) | ✅ (on behalf of anyone) |
| Upload content (`event_documents`) for an event | ❌ | ✅, only if verified **and** joined that event, only their own docs | ✅ (any) |
| View uploaded content list for an event | ✅ (if a participant) | ✅ (own docs + any doc in events they've joined) | ✅ |
| Ask a question in an event | ✅ (if a participant) | ✅ (if a participant) | ✅ |
| Delete/retract own question | ✅ | ✅ | ✅ |
| Tag a question's `topic` | ❌ | ✅ (only for events where they're the speaker) | ✅ |
| Generate/edit/approve-reject an AI answer | ❌ | ✅ (only for their own event's questions) | ✅ |
| View a question's answer | ✅ (asker or any participant) | ✅ (any participant) | ✅ |
| Generate/view own matches | ✅ (own only) | — (matches are student-facing) | ✅ (all) |
| See matches that point at their own content | — | ✅ | ✅ |
| Generate/view introductions | ✅ (own matches only) | ❌ | ✅ |
| `processing_jobs` (internal) | ❌ | ❌ | ✅ |

This table is the direct, human-readable version of the `create policy ...` statements in the migration — if you want to change a capability, find the corresponding policy and adjust the `using`/`with check` clause rather than editing this table alone.

## 4. Table-by-table changes vs. the old schema

| Old table(s) | New table | What changed |
|---|---|---|
| `users` + `user_profiles` | `profiles` | Merged into one row (1:1 always held). Added `role` (enum, default `student`), `speaker_status` (enum, nullable, only used for speakers), `is_sample` as a real `boolean` (was a string `"true"`/`"false"`). Row creation now happens automatically via an `auth.users` trigger (`handle_new_user`) — there is no direct INSERT policy, so app code can no longer create arbitrary profile rows; it must go through Supabase Auth signup. |
| `event_attendees` | `event_participants` | Renamed to reflect that speakers register too, not just attendees. Added `unique (event_id, user_id)` to close the old duplicate-join gap. |
| `event_documents` | `event_documents` | `speaker_id` changed from a free `String(100)` to `uuid references profiles(id)` — speakers are now real accounts, not arbitrary strings. `file_path` → `storage_path` (Supabase Storage object key instead of a local disk path). `embedding_provider`/`vector_collection` columns dropped — no longer needed once chunks live in `document_chunks` (below) rather than an external Chroma collection. |
| *(none — external Chroma)* | `document_chunks` | New table. One row per chunk, with a `vector(1536)` column, `event_id` (denormalized for simpler RLS/query scoping), and a `unique(document_id, chunk_index)` constraint. An `ivfflat` cosine-similarity index is included; tune `lists` and consider `hnsw` once there's real data volume. |
| `questions` | `questions` | Same shape, `event_attendee_id` renamed `asked_by` and now points straight at `profiles` (was `event_attendees`) — simpler joins, and matches the fact that "who asked" is a person, not a membership row. |
| `answers` | `answers` | Added `answered_by uuid references profiles(id)` so a speaker's moderation action (approve/reject/edit) is attributable — the old schema had a `status` field nothing ever set. |
| `matches` | `matches` | Added optional `matched_document_id` so a match can point at the specific speaker document it came from — enables the new "speaker can see matches pointing at their content" capability, and gives a real FK trail instead of just a free-text `matched_topic` string. |
| `introductions` | `introductions` | Unchanged in shape. |
| `processing_jobs` | `processing_jobs` | Unchanged in shape; still unused by any application logic today, kept for a future async-job system. Now fully admin-gated via RLS (`for all using (is_admin())`). |

## 5. How the "interest algorithm" fits in

You mentioned not to worry about how interests get turned into structured tags — that's intentionally kept as an **application-layer concern**, not something built into the schema:

- `profiles.raw_interests` stores what the student typed at signup.
- `profiles.interests` (jsonb array) and `profiles.profile_summary` store the output of whatever tagging approach you use — currently the existing rule-based `profile_generator.py` keyword matcher, portable as-is to a Supabase Edge Function or a backend job that runs after signup / whenever `raw_interests` changes.
- Nothing in the RLS design assumes a particular algorithm; you can swap rule-based tagging for an LLM call later without touching any policy.

## 6. Decisions baked in — flag if any of these don't match intent

- **Anonymous questions still require login.** `questions.asked_by` is nullable (so "anonymous" questions are representable), but the INSERT policy still requires the poster to be a signed-in participant of that event — true unauthenticated/public Q&A would need a separate, more permissive policy using the `anon` role. Said differently: "anonymous" here means *hidden from other students*, not *no-login-required*.
- **Any event participant can see all uploaded content and all questions/answers for that event** (not just their own). This matches "a conference Q&A board" more than a private DM system — let me know if content should be restricted further (e.g., only the uploading speaker sees their own docs until published).
- **Admins are a small, fully-trusted set** with blanket access to every table (per your "global only" answer) — there's no per-event admin/organizer scoping. If you later want individual admins restricted to events they created, that's a policy change on `events`/`event_participants`/etc. from `is_admin()` to `is_admin() and created_by = auth.uid()`-style checks.
- **Vector similarity search should go through a `SECURITY DEFINER` RPC**, not raw `SELECT`s against `document_chunks`, once you wire up the RAG query path — the migration includes a comment noting this; the actual `match_document_chunks(...)` function isn't written yet since it depends on how you want to expose it (student-facing Q&A vs. speaker-facing content search may want different scoping).
- **Promoting a speaker to admin (or demoting an admin) must clear `speaker_status` in the same update.** The `speaker_status_only_for_speakers` check constraint requires `speaker_status is null` whenever `role <> 'speaker'` — if an admin panel changes someone's role away from `speaker` without also setting `speaker_status = null`, the update will fail the constraint (by design, to force an explicit decision rather than leaving stale verification state around).

## 7. Before you run this

1. **Not yet executed against a live database.** No Postgres was available in this sandbox to `supabase db push`/apply the migration end-to-end; it has only been parsed for syntax correctness against the real Postgres grammar (92 statements, zero errors). Run it against a throwaway Supabase project or `supabase start` locally and walk through the signup → join event → upload → ask → answer → match flow before trusting it in production.
2. **pgvector dimension (1536)** matches the current `EMBEDDING_DIMENSIONS` setting — if the final embedding model differs, update the `vector(1536)` column definition before applying.
3. **Enum values sent from the client must be sanitized.** `handle_new_user()` casts `raw_user_meta_data->>'role'` straight to the `app_role` enum; if your signup form only ever sends `'student'`/`'speaker'` this is fine, but a malformed/unexpected string in that metadata field will raise a Postgres error at signup time rather than failing gracefully in the app — worth validating client-side too.
4. This migration is additive/fresh-schema (`create table ...`) — it does not include a data-migration script from the old SQLite `eventiq.db`. If there's existing data to carry over (real events/attendees, not just the sample ones), that needs a separate one-off migration script mapping old string IDs/emails to new `auth.users` accounts (Supabase Auth requires either inviting each user or having them re-register, since you can't set arbitrary passwords for imported accounts without an admin-side invite flow).
</content>
