# Supabase schema — source files

This folder is the human-maintained source of truth for the database schema. Each numbered `NNNN_initial_schema/` folder holds one logical migration, split into small files by functionality so nobody has to scroll through a 700-line SQL file to find "the events table" or "the answers RLS policy."

**Supabase CLI does not read this folder.** It only applies flat `.sql` files it finds directly in `supabase/migrations/`, not files nested in subfolders. So the actual deployable artifact is `supabase/migrations/0001_init.sql` — a generated file, built by concatenating everything in `0001_initial_schema/` in filename order via `build.sh`.

**Workflow:** edit the split files here, never hand-edit the generated migration directly, then run:

```bash
./build.sh 0001_initial_schema
```

This regenerates `supabase/migrations/0001_init.sql` from scratch. For the *next* migration (e.g. adding a notifications feature later), create a new folder `0002_notifications/` with its own split files and run `./build.sh 0002_notifications`.

## `0001_initial_schema/` — file order and why

The files are numbered in dependency order — each one only references things already created in an earlier-numbered file (extensions/enums/helper functions first, then tables roughly in the order the application touches them, with each table's own RLS policies living right next to its `create table`, rather than one giant policy block at the end):

| File | Contents |
|---|---|
| `00_extensions.sql` | `pgcrypto`, `vector` (pgvector) |
| `01_enums.sql` | All Postgres enum types (`app_role`, `speaker_verification_status`, `ingestion_status`, `answer_type`, `answer_status`, `match_confidence`, `job_type`, `job_status`) |
| `02_helper_functions.sql` | `set_updated_at()`, `is_admin()`, `is_verified_speaker()` — used by policies in every file after this one |
| `03_profiles.sql` | `profiles` table, self-registration trigger (`handle_new_user`), role-change guard trigger (`protect_profile_role`), and its RLS policies |
| `04_events.sql` | `events` table + RLS (admin-only create/manage, any authenticated user can browse) |
| `05_event_participants.sql` | `event_participants` table, the `event_participant_directory()` networking-roster function, + RLS |
| `06_event_documents.sql` | `event_documents` table (speaker uploads) + RLS |
| `07_document_chunks.sql` | `document_chunks` table (pgvector embeddings, replaces the old external Chroma store) + RLS |
| `08_questions_and_answers.sql` | `questions` + `answers` tables + RLS |
| `09_matches_and_introductions.sql` | `matches` + `introductions` tables + RLS |
| `10_processing_jobs.sql` | `processing_jobs` table (internal, unused today) + RLS |

Full design rationale, the role capability matrix, and open decisions to double-check are in `backend2/docs/database-v2-supabase.md`.

## `0002_profile_matchmaking/` — file order and why

| File | Contents |
|---|---|
| `01_enums.sql` | `profile_attendee_type` ('student' \| 'professional') — deliberately separate from `app_role`, which governs permissions, not "what kind of person is this" |
| `02_profiles_matchmaking_fields.sql` | Adds `attendee_type`, `college`, `company`, `years_of_experience`, `auth_provider` to `profiles`; extends `handle_new_user()` to populate them (and to write `interests` jsonb directly from structured signup tags) and `protect_profile_role()` to also lock `auth_provider` |
| `03_resumes.sql` | `resumes` table (metadata only) + RLS, plus the `resumes` Storage bucket and its `storage.objects` policies (private, 5MB cap, PDF/DOC/DOCX only, one folder per user) |

`extraction_status`/`extracted_data` on `resumes` are placeholders for a future AI parsing job — nothing populates them yet, since `backend2` has no LLM provider wired up as of this migration. Every resume row sits at `extraction_status = 'pending'` until that job exists.

## `0003_profile_matching_columns/` — file order and why, and why this exists at all

**This migration documents schema that already existed live** when it was
written — `building`/`looking_for` text fields, real `vector(768)`
embedding columns (`building_embedding`/`looking_for_embedding`, HNSW
cosine indexes), `intents`/`skills`/`offer_tags`/`languages`,
`matchmaking_opt_in`, and `contact_visibility` — all added directly to
`profiles` (no separate table), by someone/something working outside this
repo's migration history entirely. It was discovered when a first attempt
at this feature (a `profile_details` table with a different, invented
shape and enum values) hit "type already exists" on `supabase db push`.

**Lesson for next time:** before designing a new migration for a feature
that might already be underway elsewhere, run the inspection queries below
against the linked project first — don't assume the schema files here are
the full picture of what's live.

```bash
supabase migration list                          # local vs remote applied versions
supabase db query --linked "select column_name from information_schema.columns where table_name = 'profiles'"
```

| File | Contents |
|---|---|
| `01_enums.sql` | `profile_intent`, `profile_contact_visibility` — guarded (`do $$ if not exists ... $$`) since these already exist live; values match what's actually live, not the original spec's naming |
| `02_profiles_matching_columns.sql` | The `profiles` columns above, all `add column if not exists`, plus the two HNSW indexes — also guarded, safe to run against a database that already has them |

Both files are idempotent specifically *because* they're describing
already-live state rather than introducing something new — if you're
adding a genuinely new column in a future migration, plain (non-guarded)
`alter table` is still correct; only reach for the `if not exists` /
`do $$ ... $$` pattern when reconciling drift like this.

Two things this schema deliberately does **not** do, as far as this
migration goes:
- **No scoring/matching logic lives in this repo.** Something generates
  `building_embedding`/`looking_for_embedding` and presumably runs the
  actual similarity search, but it isn't `backend2` (still no LLM/embedding
  provider configured there) and isn't checked into this repository —
  treat it as an external system until proven otherwise.
- **No cross-user visibility in the frontend.** `contact_visibility` is
  read/written by `CompleteProfile` as a preference, but nothing in
  `connectfr/` reads *another* user's profile — there's no
  attendee-directory/matching UI here. If one gets built, prefer a scoped
  `SECURITY DEFINER` function (like `event_participant_directory()`) over
  a blanket cross-user `profiles` SELECT policy.

## `0004_fix_event_participants_recursion/` — file order and why

| File | Contents |
|---|---|
| `01_fix_recursion.sql` | `my_event_participant_event_ids()` (new `SECURITY DEFINER` helper) + replaces `event_participants_select` to use it |

Fixes a real bug from the original `0001` schema: `event_participants_select`'s `USING` clause ran a `SELECT` against `event_participants` from within a policy defined *on* `event_participants` — every query against the table re-evaluates its own policies, so that inner `SELECT` re-triggered the same policy forever, until Postgres gave up with `infinite recursion detected in policy for relation "event_participants"`. This was silent until someone actually tried to join an event (the app never exercised this path against a live Postgres before). Confirmed live in the browser both before (500 error reproduced, exact error message captured) and after this fix was identified. Same pattern as `is_admin()`/`event_participant_directory()` elsewhere in this schema — wrap the self-referencing lookup in a `SECURITY DEFINER` function so the inner query doesn't re-trigger RLS.

**If you add a new RLS policy that queries its own table from inside a `USING`/`WITH CHECK` clause, stop and wrap that inner query in a `SECURITY DEFINER` function first** — this exact bug will recur otherwise, and it won't surface until the policy actually runs against real data, not at migration-apply time.

## Verifying changes

There's no live Postgres in this environment to fully apply-and-exercise the schema, so validate any edit here by re-running `build.sh` and parsing the result against a real Postgres grammar, e.g.:

```bash
uv run --with pglast python3 -c "import pglast; print(len(pglast.parse_sql(open('../migrations/0001_init.sql').read())), 'statements parsed OK')"
```

(`uv run --with pglast` avoids the externally-managed-environment error `pip install --break-system-packages` runs into on newer macOS/Homebrew Pythons — and `backend2` already uses `uv`, so no new toolchain to install.)

Before treating a change as final, still apply it to a real Supabase project (or `supabase start` locally) and walk through the signup → join event → upload → ask → answer → match flow for each role.
