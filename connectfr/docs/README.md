# EventIQ UI — Design System Guide

This document is the reference for building or editing any screen in `connectfr/`.
Read it before adding a page or component so new work stays visually consistent
with the rest of the app instead of drifting into one-off styling.

Stack: React 18 + Vite + Tailwind CSS + `lucide-react` icons + React Router.
No component library (MUI, shadcn, etc.) is used — every UI primitive lives in
`src/components/` and is intentionally small and hand-rolled.

## Design language

The app is a clean, whitespace-forward, card-based interface — closer to a
modern SaaS product (Unstop, Linear, Notion) than a dense enterprise dashboard.
Concretely that means:

- **White/near-white surfaces, not gray.** `background` is a very light
  neutral (`#F7F8FA`), cards are pure white (`surface`) with a thin border —
  contrast comes from spacing and soft shadows, not filled panels.
- **Soft, generous rounding.** Cards and the auth panel use `rounded-card`
  (16px). Buttons and inputs use `rounded-xl` (12px). Nothing in the app uses
  sharp corners.
- **Shadows are quiet.** `shadow-card` is a 1–2px hairline shadow for resting
  state; `shadow-card-hover` (a soft 24px blur) only appears on hover/focus,
  never as a permanent decoration.
- **One accent color.** `primary` (`#0A66C2`) carries every call-to-action,
  active state, and highlight. Secondary/success/warning/error exist for
  status only — never use them as a second "brand" color.
- **Icons, not illustrations.** All visual flourish comes from `lucide-react`
  icons inside colored rounded squares/circles (see "Icon chips" below), plus
  abstract blurred circles for decorative panels (see `AuthShell`). Don't add
  stock illustrations, fake stock-photo avatars, or a profile-photo upload —
  there's no `avatar_url` column anywhere in the schema (see the
  `profiles`-matching-columns note below), so there's nowhere to persist one.

## Design tokens (`tailwind.config.js`)

| Token | Value | Use for |
|---|---|---|
| `primary` / `primary-hover` | `#0A66C2` / `#004182` | CTAs, links, active nav, focus rings |
| `secondary` | `#057642` | Secondary status accents only (rare) |
| `success` / `warning` / `error` | green / amber / red | Status text, tags, banners |
| `background` | `#F7F8FA` | `<body>` / page background only |
| `surface` | `#FFFFFF` | Cards, inputs, header, dropdowns |
| `elevated` | `#F1F3F6` | Subtle fill *inside* a card (icon chip backgrounds, skeleton bones) |
| `text-primary` / `text-secondary` | near-black / slate gray | Headings & body / meta & helper text |
| `border` | `#E4E7EC` | All hairline borders |
| `rounded-card` | `16px` | Cards, the auth split-panel, modals |
| `shadow-card` / `shadow-card-hover` | hairline / soft 24px | Resting / hover elevation |
| `font-sans` | Inter | All UI text |
| `font-mono` | JetBrains Mono | Event codes / anything code-like (rare) |

Never hardcode a hex color or one-off border-radius in a page — add or reuse a
token instead so a future palette change stays a one-file edit.

**Type scale:** `index.css` sets `html { font-size: 87.5% }` (14px root
instead of the browser default 16px), which scales every rem-based
`text-*`/spacing utility down uniformly. This is the *only* lever for
"the app feels too big/small" — don't fight it by hand-picking a smaller
`text-*` class on individual pages; if something still reads too large after
the global scale, it's almost always because it's using a bigger class than
the content warrants (e.g. `text-xl` for what's really body copy).

## Component inventory (`src/components/`)

- **`Button`** — variants `primary | secondary | ghost | success`, sizes
  `sm | md | lg` (default `lg`). Always put the icon *before* the label as a
  child, e.g. `<Button><Plus className="w-4 h-4" />Create</Button>`. Use
  `loading` instead of manually swapping icons for a spinner.
- **`Card`** — the base surface for any grouped content. Pass `hover` when
  the whole card is clickable/a link (adds lift + shadow on hover); omit it
  for static content. Compose spacing inside with `space-y-*` utilities, not
  extra `Card`s nested in `Card`s.
- **`Input` / `Textarea` / `Select`** (all in `Input.jsx`) — always pass
  `label`; pass `error` for inline validation text. `Input` accepts an
  optional `icon` prop (a lucide component) for a leading icon, used for
  search fields — see `EventsList`.
- **`Tag`** / **`ConfidenceBadge`** — pill labels. `variant` picks the color
  from the same token set as everything else (`default | primary | secondary
  | success | warning | error`). Use `ConfidenceBadge` specifically for
  AI-confidence scores; use `Tag` for everything else (topics, codes, status).
- **`StatsCard`** — icon-chip + big number + label, for dashboard stat rows.
- **`EmptyState`** — standardized "nothing here yet" block. `type` picks a
  default icon/message (`attendees | questions | matches | content`);
  override with `title`/`description` when the default copy doesn't fit.
- **`Skeleton` / `CardSkeleton` / `StatsSkeleton`** — use these for loading
  states instead of a spinner whenever the loaded content is card/stat
  shaped. A bare `Loader2` spinner is only for full-page/route-level loading
  (see `ProtectedRoute`).
- **`AuthShell`** — the frame shared by `Login` and `SignUp`. Two modes via
  `showBrandPanel` (default `true`): the split gradient-panel-plus-form
  layout (`Login`), or a single centered card with just a small logo lockup
  (`showBrandPanel={false}`, used by `SignUp` — that form is long enough
  without a decorative panel competing with it). Pick per-page based on how
  much the form already has going on, not by copying whichever one you saw
  last.
- **`GoogleSignInButton`** — the "Continue with Google" button (official
  4-color G mark, not a lucide icon). Pair it with `useAuth().signInWithGoogle()`
  and put it above an "OR" divider, before the email/password form — see
  `Login`/`SignUp` for the exact divider markup. Requires the Google
  provider to actually be configured in the Supabase dashboard; see the
  comment on `signInWithGoogle` in `AuthContext.jsx`.
- **`TagInput`** — hashtag/keyword entry: Enter or `,` turns the current
  draft into a chip, Backspace on an empty draft removes the last chip,
  each chip has its own remove button. `value`/`onChange` are always a plain
  `string[]` — never store or pass a comma-joined string. Use this for any
  "list of short user-typed keywords" field (interests, skills, topics);
  don't reach for `Textarea` + manual `.split(',')` parsing again.
- **`ResumeCard`** — self-contained resume upload/replace/delete card (see
  `CompleteProfile`). Reads the signed-in user from `useAuth()` directly
  rather than taking it as a prop, so it can be dropped into any
  authenticated page without wiring. Talks to Supabase Storage + the
  `resumes` table through `src/lib/resumes.js` — don't call
  `supabase.storage`/`supabase.from('resumes')` directly from a page
  component, go through that module.
- **`SegmentedSelect`** — single-select, rendered as a grid of toggle pills
  (`columns` prop: 2/3/4). For "exactly one of a small fixed set" —
  role, seniority, contact-visibility, working-style. Don't hand-roll this
  toggle-button pattern again (`SignUp`'s role/attendee-type pickers and
  `CompleteProfile`'s seniority/contact-visibility/working-style all use it).
- **`ChipMultiSelect`** — same pill styling as `SegmentedSelect` but for
  "pick any number of these" from a controlled vocabulary — intent,
  role/function, desired-seniority. `value`/`onChange` are a plain
  `string[]`, like `TagInput`. The difference from `TagInput`: this is a
  **fixed** option list (renders every option, toggles selection); `TagInput`
  is **freeform** (user types new tags). Use `ChipMultiSelect` when the
  values feed scoring that needs a normalized vocabulary (an enum column in
  the DB); use `TagInput` when any user-typed value is fine (skills,
  topics, languages).
- **`Checkbox`** — label + optional description + native checkbox, styled
  to match. Use for real booleans/consent (see `CompleteProfile`'s
  `matchmaking_opt_in`), not as a substitute for `SegmentedSelect` on a
  2-option field — a checkbox reads as "on/off", a `SegmentedSelect` with 2
  options reads as "pick A or B"; use whichever matches how the choice
  actually feels.
- **`Layout`** — the app chrome (header, nav, footer). Page components never
  render their own header/nav; they only return their content, which
  `Layout` wraps in a `max-w-[1200px]` container. Top-level `navLinks` is
  for primary navigation only (Events, Join, Matches, admin-only Create
  Event) — profile access ("My Profile") deliberately lives inside the
  account dropdown next to Sign Out instead, both desktop and mobile,
  because it's a once-at-signup / edit-occasionally action, not something
  someone clicks every session. Don't add it back to `navLinks` without a
  reason to reverse that call.

### Icon chips

The recurring "colored rounded square/circle with a centered icon" pattern
(used in `AttendeeHome` quick actions, `StatsCard`, `EmptyState`) always
follows this shape — reuse it rather than inventing a new size:

```jsx
<div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
  <IconName className="w-5 h-5 text-primary" />
</div>
```

Common sizes: `w-10 h-10` (compact, inline with text), `w-12 h-12` (stat
cards), `w-14 h-14` (quick-action cards), `w-16–20 h-16–20` (page-level
hero icon). Background is always the icon's semantic color at `/10` opacity;
the icon itself is the solid color.

## Layout conventions

- Page-level vertical rhythm: wrap the page's root element in
  `className="space-y-8"` and let each section be a direct child — don't
  hand-tune margins between sections.
- Card grids: `grid sm:grid-cols-2 gap-6` is the standard two-up card grid
  (see `EventsList`). Don't go past 2 columns for content-rich cards; dense
  3+ column grids are only for small icon-chip actions (see `AttendeeHome`'s
  quick-action row, `grid-cols-3 gap-4`).
- Forms live inside a `Card` (or `AuthShell`) with `className="space-y-5"`
  (or `space-y-6` for shorter forms) between fields — never `space-y-2` or
  tighter between full form fields.
- Entry animation: add `animate-fade-in` to a section that should fade/slide
  in on mount, and stagger siblings with `stagger-1` … `stagger-5` (50ms
  increments). Used for hero/landing content, not for routine list re-renders.

## Icons and copy

- Icon source is exclusively `lucide-react`. Inline icons next to text are
  `w-4 h-4`; never mix in a different icon set.
- Don't ship a control that has no working behavior behind it. Auth is
  email/password plus Google (`AuthContext` — `signIn`/`signUp`/
  `signInWithGoogle`); there's still no LinkedIn/Microsoft button even
  though the Unstop inspiration has them, because nothing backs that yet —
  add it only once that provider is real. Note that `GoogleSignInButton`
  itself calling `signInWithGoogle()` doesn't guarantee Google actually
  works: Supabase also needs the provider turned on in its dashboard with
  real Google Cloud credentials, which is an external config step, not
  something in this codebase. `profiles.auth_provider` tracks which
  provider created an account, set server-side from Supabase Auth's own
  metadata (see `supabase/schema/0002_profile_matchmaking`) — never trust a
  client-sent provider value for this.
- Similarly, don't add filter/sort controls that don't map to a real field.
  `EventsList`'s search box works because `name`/`description`/`code` are
  real columns; it doesn't have category filter pills because events don't
  have a `topics`/`category` column in the DB today (see `normalizeEvent` in
  `EventContext.jsx`). Add that filter once the data backs it.

## Profile / matchmaking data model

`profiles` (see `supabase/schema/0002_profile_matchmaking/`) carries the
fields matchmaking will eventually use — know these before building
anything profile-related so you don't re-derive or duplicate them client-side:

| Column | Meaning |
|---|---|
| `role` | Permissions role: `student \| speaker \| admin`. Governs what the account can *do* (create events, upload content). |
| `attendee_type` | `student \| professional`, nullable. What kind of person this is, independent of `role` — only ever collected today when `role = 'student'` (see `SignUp`). Don't conflate this with `role`. |
| `college` | Only meaningful (and only ever set) when `attendee_type = 'student'`. |
| `company` / `years_of_experience` | Only meaningful when `attendee_type = 'professional'`. |
| `interests` | `jsonb` string array — the actual tags, written directly from `TagInput` at signup now (no more free-text parsing needed for new signups). |
| `raw_interests` | Legacy comma-joined string, kept in sync for backward compatibility; don't add new reads of it. |
| `auth_provider` | System-derived (`'email'`, or an OAuth provider name once that exists). Not user-editable — see the auth-screens note above. |

All of the above except `role`/`speaker_status`/`auth_provider` are freely
self-editable by the owning user (standard `profiles_update_self_or_admin`
RLS policy). `interests` (topics) is edited both at signup (`SignUp`) and
later on `CompleteProfile` — both write the same column, so keep them in
sync if you touch either.

`resumes` is a separate table (also in `0002_profile_matchmaking`), one row
per uploaded resume, file bytes in the private `resumes` Storage bucket.
`extraction_status` sits at `'pending'` forever right now — **there is no AI
parsing job yet** (`backend2` has no LLM provider configured as of this
writing). Don't build UI that implies parsing is happening (e.g. a progress
spinner promising insights) until a real backend job exists to back it.

### The matching columns on `profiles` — read this before touching `CompleteProfile`

`building`, `looking_for`, `building_embedding`, `looking_for_embedding`,
`intents`, `skills`, `offer_tags`, `languages`, `matchmaking_opt_in`,
`contact_visibility` all live directly on `profiles` (see
`supabase/schema/0003_profile_matching_columns`) — **not** a separate
table. `CompleteProfile` edits them through `src/lib/profileDetails.js`'s
`getMatchingProfile`/`saveMatchingProfile`, which just select/update those
`profiles` columns by name.

This matters because it wasn't our design: that schema — including two
real `vector(768)` embedding columns with HNSW indexes — already existed
live on the database before anyone here knew about it, built outside this
repo's migration history. An earlier version of this page assumed a
separate `profile_details` table with invented field names
(`offer_summary`, `consent_to_match`, `seniority`, `role_function`,
avatar/headline/social-links, …); that got scrapped once `supabase db push`
surfaced the real schema. **Trust the live database over any doc,
including this one, for what the matching columns actually are** — if you
suspect drift, run the inspection queries in
`supabase/schema/README.md`'s `0003_profile_matching_columns` section
before changing anything.

Concretely, two things this means for `CompleteProfile`:
- The field list is intentionally smaller than a "full registration spec"
  would suggest — no avatar, no seniority, no role/function, no social
  links, no availability. Those don't exist as columns. Don't re-add UI for
  them without a migration adding the column first.
- `intents` and `contact_visibility` are real Postgres enums
  (`profile_intent`, `profile_contact_visibility`) whose values are
  *not* what you'd guess from the field names — e.g. `find_investment`,
  not `find_investment_targets`; `on_match`, not `after_mutual_match`. The
  option lists at the top of `CompleteProfile.jsx` are the source of truth
  for exact spellings; copy from there, don't retype.

Two things this still deliberately does not do:
- **No scoring/matching logic in this repo.** Something generates the
  embedding columns and presumably runs similarity search on them, but
  it's an external system as far as this codebase is concerned —
  `backend2` still has no LLM/embedding provider wired up.
- **No cross-user visibility.** `contact_visibility` is read/written as a
  preference; nothing in `connectfr/` reads another user's `profiles` row.
  If an attendee-directory/matching UI gets built here later, prefer a
  scoped `SECURITY DEFINER` function (like `event_participant_directory()`)
  over a blanket cross-user `profiles` SELECT policy.

## Adding a new page — checklist

1. Build it from the components above; only reach for a raw `<div>` +
   Tailwind classes for layout glue, not for anything a component already
   solves (buttons, inputs, cards, tags, empty/loading states).
2. Root element is `<div className="space-y-8">…</div>` — no manual header,
   `Layout` provides it.
3. Loading state uses `CardSkeleton`/`StatsSkeleton` (or route-level
   `Loader2` if the whole page is gated); error state is a `Card` with
   `text-error` copy; empty state is `EmptyState`.
4. Any new color, radius, or shadow value goes into `tailwind.config.js` as a
   token first — don't inline a hex code or arbitrary Tailwind value in the
   page.
5. Keep `focus-visible` states working — `Button` and the `Input` family
   already have them; if you build a custom clickable element, add
   `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40`
   to match.

## Seeding fake data

`scripts/seed-fake-users.js` creates 18 fake student/professional/speaker
profiles (real Auth users, `@example.com` emails) with realistic
skills/topics/intents for testing matching — see the header comment in
that file for setup. Needs the service_role key in a local
`connectfr/.env.seed` (gitignored, template at `.env.seed.example`), never
the anon key from `connectfr/.env`. `scripts/cleanup-fake-users.js` removes
everything it created (`profiles.is_sample = true`).
