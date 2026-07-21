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

## Verifying changes

There's no live Postgres in this environment to fully apply-and-exercise the schema, so validate any edit here by re-running `build.sh` and parsing the result against a real Postgres grammar, e.g.:

```bash
pip install pglast --break-system-packages
python3 -c "import pglast; print(len(pglast.parse_sql(open('../migrations/0001_init.sql').read())), 'statements parsed OK')"
```

Before treating a change as final, still apply it to a real Supabase project (or `supabase start` locally) and walk through the signup → join event → upload → ask → answer → match flow for each role.
