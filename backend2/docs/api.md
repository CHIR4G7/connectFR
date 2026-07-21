# EventIQ Backend API Reference

This document describes the FastAPI backend (`backend2/`) **after** the Supabase split: plain CRUD/reads now go straight from the React frontend to Supabase (protected by the RLS policies in `supabase/`), and this API only serves the operations that need Python/AI logic (embeddings, LangChain, Gemini calls). See `database-v2-supabase.md` for the schema and role model those RLS policies enforce.

## What changed and why

Previously every route in this API was plain CRUD with no auth at all (see the "Gaps" section at the bottom — that's the pre-Supabase state, kept for history). Once Supabase + RLS took over as the source of truth for who can read/write what, duplicating that logic in FastAPI stopped making sense — a request that reaches Postgres through this API instead of through Supabase's own client either has to carry the user's real JWT (in which case Supabase's RLS already does the job) or bypasses RLS entirely (in which case FastAPI would have to reimplement every authorization check in Python). So the rule applied: **if an endpoint was just a `select`/`insert`/`update` with no processing, it was removed** — the frontend now calls Supabase directly for it. What's left is only the endpoints that call into `app/services/` for embeddings, RAG, matchmaking, or LLM generation.

**Important caveat — this is not fully wired up yet.** The endpoints below still read/write the old SQLite tables via the SQLAlchemy models in `app/models/models.py` (`Event`, `User`, `EventAttendee`, `Question`, `Answer`, `EventDocument`, `Match`, `Introduction`). Once the frontend starts writing events/attendees/questions directly into **Supabase Postgres** instead, these endpoints won't see that data at all — they're pointed at a different database. Before this API is usable end-to-end, it still needs to be reconnected to point at the actual Supabase Postgres instance (and decide how it authenticates to it — forwarding the caller's JWT through Supabase's REST API so RLS applies, vs. a service-role connection for the parts that are deliberately service-role-only, like `document_chunks` writes). That reconnection hasn't been done yet; today's change only removed the now-redundant routes and left the remaining ones structurally in place.

## Overview

- Framework: FastAPI, async (SQLAlchemy async engine, currently SQLite: `sqlite+aiosqlite:///./eventiq.db` — see caveat above)
- Base path prefix: `/api`
- CORS: all origins/methods/headers allowed (`allow_origins=["*"]`)
- Response shape: `{"success": bool, "data": ...}` on success, `{"success": false, "message": ..., "code": ...}` on error via `HTTPException`.
- Interactive docs: `/docs` (Swagger) and `/redoc`.
- **No authentication is implemented in this API yet.** Once reconnected to Supabase, these endpoints need to read the caller's JWT (from an `Authorization: Bearer` header set by the frontend) so they know who's calling and can forward that identity to Supabase where relevant.

Routers mounted in `app/main.py` (the double-prefix bug from the old design — e.g. `/api/events/events` — is fixed for the routes that remain, since each router's internal prefix now matches cleanly):

| Router file | Mounted at | Contains |
|---|---|---|
| `routes/attendees.py` | `/api/attendees` | Profile generation only |
| `routes/content.py` | `/api/content` | Document upload/ingestion + RAG query |
| `routes/questions.py` | `/api/questions` | Answer generation only |
| `routes/ai.py` | `/api/ai` | Match/introduction generation + insights |

`routes/events.py` was removed entirely — event create/get/list/join-by-code is now plain Supabase CRUD under RLS (admin-only create, any authenticated user can browse — see `events_*` policies in the migration).

Root-level (no prefix):
- `GET /` — liveness message
- `GET /health` — `{"status": "healthy"}`

---

## Attendees (`app/api/routes/attendees.py`)

Everything that used to live here — joining an event, bulk sample-attendee seeding, and reading an attendee/profile — is now plain Supabase CRUD: joining is an insert into `event_participants` (self-registration, RLS-checked), and profile signup happens via Supabase Auth (the `handle_new_user` trigger creates the `profiles` row). Only the AI step stays:

### `POST /api/attendees/{attendee_id}/profile/generate`
Idempotent: if a profile already exists, returns it as-is; otherwise runs `profile_generator` (rule-based keyword tagging, not an LLM call despite living next to Gemini-backed services) against the user's raw interests/role and persists the result.
- 404 `ATTENDEE_NOT_FOUND` if the attendee doesn't exist.
- In the target Supabase design, this is the step that fills in `profiles.interests`/`profiles.profile_summary` from `profiles.raw_interests` — it should eventually read/write those columns directly via the user's forwarded JWT rather than the local `EventAttendee`/`User`/`UserProfile` models shown here.

---

## Content (`app/api/routes/content.py`)

The speaker/organizer document ingestion + RAG query surface. **Still writes to Chroma, not pgvector** — the schema design already replaces Chroma with the `document_chunks` pgvector table, but `rag_pipeline.py` hasn't been migrated to write there yet. That's the next real piece of work on this file.

### `POST /api/content/upload`
Upload a speaker's content file (multipart form: `event_id, speaker_id, title, file`). Validates extension (`.pdf/.docx/.pptx/.txt/.md`), stores the file, chunks + embeds it via `rag_pipeline.ingest_document`, and records ingestion status/chunk count.
- Listing an event's uploaded documents (metadata only) is no longer here — that's a plain Supabase read now (RLS scopes it to event participants, the owning speaker, and admins).

### `POST /api/content/query`
Ad-hoc semantic search + LLM-synthesized answer over an event's ingested content. Runs a similarity search (currently against Chroma) and synthesizes an answer from the top-k passages via whatever LLM provider is configured.
- No event-existence check — will just return empty results against a nonexistent collection rather than a 404.

---

## Questions (`app/api/routes/questions.py`)

Asking a question and listing an event's questions are now plain Supabase CRUD (RLS: any event participant can ask/view; the asker can retract their own). Only answer generation stays:

### `POST /api/questions/{question_id}/answer`
Generates (or returns the cached) AI answer via `speaker_assistant.answer_question` — a separate RAG pipeline from `/content/query` above, using `vector_store`/`embedding_service` rather than LangChain's Chroma wrapper directly. Checks for "escalation" topics (personal/financial/medical/legal/employment) and returns a canned deflection instead of an AI answer for those.
- Persists an `Answer` row with `status="PENDING"`. In the Supabase design, moving this to `APPROVED`/`REJECTED` is a speaker action (`answers_update` policy) — there's still no endpoint anywhere that performs that transition, so the moderation workflow the schema supports is not wired up yet.

---

## AI / Matchmaking (`app/api/routes/ai.py`)

### `POST /api/ai/matches`
Generates a match for an attendee against event content topics via `matchmaking_engine`, scoring EXCELLENT (≥90) / STRONG (≥75) / RELEVANT (≥60) / WEAK. No de-duplication — repeated calls create repeated match rows.
- Listing previously-generated matches is no longer here — plain Supabase read now (`matches_select` policy scopes a student to their own matches, and a speaker to matches pointing at their own content).

### `POST /api/ai/introductions`
Generates (or returns cached) an intro message for a match via `introduction_generator`, capped ~150 words.
- Still passes `event_title=""` hardcoded — the event's actual title is never looked up here, a pre-existing gap.

### `GET /api/ai/insights/{event_id}`
On-the-fly audience analytics (role distribution, top interest tags) for an event — not persisted anywhere. Thinner than what `event_insights.py`'s `EventInsightsEngine` supports (`topQuestions`, `questionCategories` aren't wired in); that service is still unused dead code.

---

## Services (business logic layer, not directly routed)

- **`gemini_client.py`** — LLM provider wrapper (text generation + embeddings).
- **`embedding.py`** / **`vector_store.py`** — used by `matchmaking.py` and `speaker_assistant.py`; architecturally separate from the LangChain-`Chroma` path in `rag_pipeline.py`. Both paths need to move to pgvector eventually — right now neither does.
- **`chunking.py`** — separate chunking helper from the one actually used in `rag_pipeline.py`; overlapping purpose, candidate for consolidation.
- **`rag_pipeline.py`** — document loading, markdown backup, chunking, and **Chroma** ingestion for `/content/upload` and `/content/query`. Needs to be repointed at `document_chunks` (pgvector) per the new schema.
- **`profile_generator.py`** — rule-based keyword tagging of interests into a fixed taxonomy, domain-specific to a healthcare-conference use case.
- **`matchmaking.py`** — embeds attendee role+interests, queries the vector store for the closest content topic.
- **`speaker_assistant.py`** — RAG answer engine with a hardcoded escalation/deflection list.
- **`introduction_generator.py`** — templated LLM prompt for a networking intro message.
- **`event_insights.py`** — fuller insights engine than what's wired into `GET /api/ai/insights/{event_id}` today; still unused.

---

## Remaining work to actually go live on Supabase

1. **Reconnect this API to Supabase Postgres.** Right now it still points at local SQLite — none of the endpoints above will see real data until this is repointed, and a decision is needed on *how*: forward the caller's JWT through Supabase's REST API (so RLS applies automatically, no authorization logic duplicated in Python) vs. a service-role connection for parts that are deliberately service-role-gated (`document_chunks` writes).
2. **Migrate `rag_pipeline.py`/`vector_store.py`/`embedding.py` off Chroma and onto the `document_chunks` pgvector table.**
3. **Add JWT verification** so these endpoints know who's calling (needed for both of the above).
4. **No answer moderation workflow** — `answers_update` (speaker approve/reject) exists as an RLS policy but no endpoint calls it yet.
5. **Dead/unfinished code carried over from before:** `event_title=""` hardcoded in introductions, `EventInsightsEngine` unused, two parallel vector-search code paths.

## History: gaps identified before the Supabase split (for reference)

These applied to the old, fully-CRUD version of this API and motivated moving CRUD to Supabase in the first place — kept here for context, most are now resolved by the RLS design in `database-v2-supabase.md` rather than by code in this repo:

1. No auth at all, on any route.
2. Route path duplication bug (`/api/events/events`, `/api/ai/ai`, etc.) from double-prefixing — fixed for the routes that remain.
3. Query params instead of JSON bodies on several POST endpoints, despite matching Pydantic schemas existing unused in `schemas.py`.
4. No pagination implemented anywhere despite schema support.
5. SQLite + local disk storage (uploads, Chroma, markdown backups) — storage/uploads still need to move to Supabase Storage.
</content>
