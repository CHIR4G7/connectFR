# EventIQ Database Reference

Describes the current relational schema as defined in `backend2/app/models/models.py` (SQLAlchemy ORM, async SQLAlchemy engine). The database itself is SQLite today (`eventiq.db`, MVP choice per `app/core/config.py`), created at startup via `Base.metadata.create_all` (`init_db()` in `app/core/database.py`) — there are no migration files (no Alembic), so the live schema is whatever the current model definitions describe.

All primary keys are `String(36)` UUIDs generated in Python (`uuid.uuid4()`), not database-native UUID or serial columns — worth deciding whether to keep as `text`/`uuid` in Postgres or switch to Postgres-native `gen_random_uuid()` during the Supabase migration.

In addition to the relational tables below, the application also persists content into a **Chroma vector store** on local disk (`CHROMA_PERSIST_DIR`, one collection per event named `event_{event_id}`) and writes plain markdown backups of ingested documents to disk (`BACKUP_TEXT_DIR`). These are not relational tables but are part of the current data architecture and are natural candidates to move into Postgres + `pgvector` under Supabase.

---

## Tables

### `events`
The top-level entity — a conference/event a creator sets up and attendees join via a short code.

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID |
| `title` | String(255), not null | |
| `description` | Text, nullable | |
| `event_code` | String(20), unique, not null, indexed | Random 6-char human-friendly join code (excludes ambiguous chars O/0/I/1) |
| `start_time` | DateTime, nullable | Defined but not set anywhere in current routes (no route accepts start/end time on create) |
| `end_time` | DateTime, nullable | Same — unused today |
| `created_at` | DateTime | defaults to `utcnow()` |
| `updated_at` | DateTime | defaults to `utcnow()`, updates `onupdate` |

Relationships: has many `EventDocument` (cascade delete), `EventAttendee` (cascade delete), `Question` (cascade delete).

### `users`
A person, independent of any specific event. Reused if the same person joins multiple events (see `EventAttendee` join table).

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID |
| `name` | String(100), not null | |
| `email` | String(255), nullable | Not unique/indexed at the DB level — validated as a required, pattern-matched field only at the `AttendeeCreate` schema level, but the actual `POST /attendees` route doesn't use that schema (see api.md gap #3), so duplicate/malformed emails aren't actually prevented today |
| `role` | String(50), nullable | Free-text self-reported role (e.g. "Student", "Founder") |
| `raw_interests` | Text, nullable | Free-text interests as typed by the user, before AI tagging |
| `is_sample` | String(5), default `"false"` | Stored as string `"true"`/`"false"` rather than a boolean — a schema smell worth fixing (should be `Boolean` in Postgres) |
| `created_at` | DateTime | defaults to `utcnow()` |

Relationships: has one `UserProfile` (cascade delete), has many `EventAttendee` (cascade delete) — i.e. one user can attend many events, one row per event.

### `user_profiles`
The AI-generated (currently rule-based keyword tagging, not LLM) structured profile derived from a user's `raw_interests`/`role`.

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID |
| `user_id` | String(36), FK → `users.id` (CASCADE), not null, **unique** | 1:1 with `users` |
| `role` | String(50), nullable | May differ from `users.role` if AI normalizes it |
| `interests` | JSON, default `[]` | List of tag strings from a fixed taxonomy (e.g. "Healthcare AI", "AI Agents") |
| `summary` | Text, nullable | Short generated summary |
| `created_at` | DateTime | |
| `updated_at` | DateTime | |

Relationship: belongs to one `User`.

### `event_attendees`
Join table representing a specific user's membership/participation in a specific event. This is the entity most other tables (`questions`, `matches`) hang off of — i.e. the domain model treats "attendee" as *(user, event)*, not just *user*.

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID |
| `event_id` | String(36), FK → `events.id` (CASCADE), not null, indexed | |
| `user_id` | String(36), FK → `users.id` (CASCADE), not null, indexed | |
| `joined_at` | DateTime | defaults to `utcnow()` |

No unique constraint on `(event_id, user_id)` — nothing in the DB prevents the same user from being inserted as an attendee of the same event twice (the app doesn't currently guard against this either — `POST /attendees` always inserts a fresh `User` + `EventAttendee`, it doesn't check if that email already joined that event).

Relationships: belongs to `Event` and `User`; has many `Question` (as the asker, cascade delete via `SET NULL` on the question's FK — see below) and `Match` (cascade delete).

### `questions`
A question submitted by an attendee (or anonymously) during an event.

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID |
| `event_id` | String(36), FK → `events.id` (CASCADE), not null | |
| `event_attendee_id` | String(36), FK → `event_attendees.id` (**SET NULL** on delete), nullable | Nullable — questions can be submitted without an attendee ID (anonymous) |
| `question_text` | Text, not null | |
| `topic` | String(255), nullable | Intended to hold an "extracted topic" but no code currently populates this field |
| `created_at` | DateTime | |

Relationships: belongs to `Event` and (optionally) `EventAttendee`; has one `Answer` (cascade delete).

### `answers`
The AI- (or, in principle, manually-) generated answer to a question. 1:1 with `questions`.

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID |
| `question_id` | String(36), FK → `questions.id` (CASCADE), not null, **unique** | 1:1 with `questions` |
| `answer_text` | Text, nullable | |
| `answer_type` | String(20), default `"AI"` | Intended values: `AI`, `MANUAL` — but no route ever creates a `MANUAL` answer |
| `confidence` | Float, nullable | 0–1 (or similar) confidence score from the RAG pipeline |
| `sources` | JSON, default `[]` | List of source topic/document identifiers used to generate the answer |
| `status` | String(20), default `"PENDING"` | Intended values: `PENDING`, `APPROVED`, `REJECTED` — but no route ever transitions this away from `PENDING` (see api.md gap #7) |
| `created_at` | DateTime | |
| `approved_at` | DateTime, nullable | Never set by any current route |

Relationship: belongs to one `Question`.

### `event_documents`
Metadata for a speaker/organizer-uploaded content file (transcript, slides, etc.), whose actual chunk embeddings live in the external Chroma vector store, not in this table.

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID (also used as part of the vector-store chunk IDs, `{document_id}:{index}`) |
| `event_id` | String(36), FK → `events.id` (CASCADE), not null, indexed | |
| `speaker_id` | String(100), not null, indexed | Free-text identifier for the speaker who owns this content — not a FK to any `users`/speaker table; speakers are not modeled as first-class entities anywhere in the schema today |
| `title` | String(255), not null | |
| `file_name` | String(255), not null | Original uploaded filename |
| `file_type` | String(20), not null | Extension without the dot (`pdf`, `docx`, `pptx`, `txt`, `md`) |
| `file_path` | Text, not null | Local disk path under `uploads/{event_id}/{document_id}.{ext}` — will need to become a Supabase Storage object path/URL |
| `vector_collection` | String(255), not null | Name of the Chroma collection this doc's chunks were embedded into (`event_{event_id}`) |
| `embedding_provider` | String(50), default `"chroma"` | Misnamed — Chroma is the vector store, not the embedding provider (that's Gemini); not corrected anywhere |
| `ingestion_status` | String(20), default `"PENDING"` | `PENDING` → `PROCESSING` → `COMPLETED`/`FAILED` |
| `chunk_count` | Integer, default 0 | Number of chunks produced by the text splitter |
| `metadata_json` | JSON, default `{}` | Ad hoc extra metadata: `persist_directory`, `source_file`, `backup_markdown_path`, and on failure `error` |
| `created_at` | DateTime | |
| `processed_at` | DateTime, nullable | Never actually set by the upload route (it sets `created_at` implicitly via default, but no code assigns `processed_at`) |

Relationship: belongs to `Event`.

### `matches`
A generated match between an attendee and a "topic" derived from event content (not a match between two attendees, despite what the frontend's `technical-architecture.md` mock data (`userId`/`matchedUserId`) suggests the original design may have intended — the actual backend implementation matches attendees to *content topics*, not to each other).

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID |
| `event_attendee_id` | String(36), FK → `event_attendees.id` (CASCADE), not null | |
| `matched_topic` | String(255), not null | The best-matching topic/content chunk found via vector search |
| `score` | Float, not null | 0–100 scale (thresholds: ≥90 EXCELLENT, ≥75 STRONG, ≥60 RELEVANT, else WEAK) |
| `confidence` | String(20), not null | Stored as free string, not an enum/check-constraint, mirroring the `MatchConfidence` Python enum (`EXCELLENT`/`STRONG`/`RELEVANT`/`WEAK`) |
| `reason` | Text, nullable | Human-readable explanation of the match |
| `created_at` | DateTime | |

No de-duplication — `POST /api/ai/ai/matches` always inserts a new row, so an attendee can accumulate many `matches` rows over repeated calls.

Relationships: belongs to `EventAttendee`; has one `Introduction` (cascade delete).

### `introductions`
An AI-generated networking message tied to a specific match. 1:1 with `matches`.

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID |
| `match_id` | String(36), FK → `matches.id` (CASCADE), not null, **unique** | 1:1 with `matches` |
| `message` | Text, not null | Generated intro text (capped ~150 words by the generator, not by the DB) |
| `created_at` | DateTime | |

Relationship: belongs to one `Match`.

### `processing_jobs`
A generic async-job tracking table. **Defined in the model but not currently used by any route** — no code creates, updates, or reads `ProcessingJob` rows anywhere in `app/api/routes/`. Likely scaffolding for a future background-job system (e.g. Celery, given `REDIS_URL` is configured but unused) to track long-running operations like bulk content processing, profile generation, or match generation for an entire event at once.

| Column | Type | Notes |
|---|---|---|
| `id` | String(36), PK | UUID |
| `event_id` | String(36), FK → `events.id` (CASCADE), not null | |
| `job_type` | String(50), not null | Intended values (per comment): `PROCESS_CONTENT`, `GENERATE_PROFILES`, `GENERATE_MATCHES`, `GENERATE_INSIGHTS` |
| `status` | String(20), default `"PENDING"` | Mirrors `JobStatus` enum: `PENDING`/`PROCESSING`/`COMPLETED`/`FAILED` |
| `result` | JSON, default `{}` | |
| `error_message` | Text, nullable | |
| `created_at` | DateTime | |
| `completed_at` | DateTime, nullable | |

No relationship back to `Event` is declared (no `back_populates` on the `Event` side), so this is a one-directional FK only.

---

## Entity-Relationship Summary

```
events (1) ──< event_documents (many)         [event owns uploaded content]
events (1) ──< event_attendees (many)         [event has attendees]
events (1) ──< questions (many)               [event has questions]
events (1) ──< processing_jobs (many)         [unused today]

users (1) ──1 user_profiles (one)             [user has one AI profile]
users (1) ──< event_attendees (many)          [same user can attend many events]

event_attendees (1) ──< questions (many, nullable FK)   [attendee asked question, or anonymous]
event_attendees (1) ──< matches (many)                  [attendee has many generated matches over time]

questions (1) ──1 answers (one)               [question has one answer]
matches (1) ──1 introductions (one)           [match has one generated intro]
```

Textual relationship list:
- One **event** has many **event_documents**, many **event_attendees**, many **questions** (and, unused today, many **processing_jobs**).
- One **user** has one **user_profile** and can be an **event_attendee** in many different events (one `event_attendees` row per event joined).
- One **event_attendee** (i.e., one user's participation in one event) can ask many **questions** and accumulate many **matches**.
- One **question** has at most one **answer**.
- One **match** has at most one **introduction**.
- **event_documents** are *not* linked to any relational chunk/embedding table — actual chunk content + vectors live only in the external Chroma store, keyed by `vector_collection` (= `event_{event_id}`) and chunk IDs `{document_id}:{index}`.
- **speaker_id** on `event_documents` is a free-text field, not a foreign key — there is no `speakers` table. If multi-speaker features grow, this is a normalization gap.

---

## Notable schema gaps / smells to resolve in the Supabase design

1. **No migrations** — schema is defined only in `models.py` and created via `create_all`; a Supabase/Postgres rewrite should introduce proper migrations (Supabase CLI migrations or Alembic) from day one.
2. **`is_sample` as a string** (`"true"`/`"false"`) instead of boolean.
3. **No unique constraint on `(event_id, user_id)`** in `event_attendees` — duplicate joins are possible.
4. **`email` has no uniqueness/index** at the DB level, despite being a natural lookup key.
5. **`confidence` (matches) and `status`/`answer_type` (answers) are free strings**, not DB enums or check constraints — easy to introduce typos; Postgres enums or check constraints would be safer.
6. **`processing_jobs` table is entirely unused** — either wire it up to real async job tracking or drop it from the new schema.
7. **`topic` on `questions` and `processed_at`/`embedding_provider` on `event_documents` are dead/unpopulated columns** — worth deciding whether to implement the intended behavior or remove them.
8. **No `speakers` table** — `speaker_id` is a loose string on `event_documents`; consider normalizing if speaker profiles/auth become relevant.
9. **Vector data lives outside Postgres entirely** (local Chroma + local markdown backups) — the biggest structural change for the Supabase migration is likely consolidating this into Postgres with the `pgvector` extension (embedding column on a new `document_chunks` table keyed by `event_documents.id`), and moving uploaded files + markdown backups into Supabase Storage buckets.
10. **No Row Level Security equivalent today** — since there's no auth, there's no concept of "this event/attendee's data is private." Moving to Supabase means designing RLS policies around event ownership (creator) and attendee identity (likely via Supabase Auth `auth.uid()` mapped to `users.id`).
</content>
