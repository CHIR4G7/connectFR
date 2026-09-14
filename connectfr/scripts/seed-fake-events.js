#!/usr/bin/env node
/**
 * Seeds a handful of realistic events for people to browse/join — these
 * show up on EventsList.jsx (the "All Events" page, which is also the
 * signed-in home page — see HomeRoute.jsx).
 *
 * Uses the SERVICE_ROLE key to bypass RLS: events_insert_admin_only
 * requires profiles.role = 'admin', and none of the seeded fake users are
 * admins (see seed-fake-users.js — deliberately, since nobody can
 * self-register as admin). `created_by` is set to whichever profile
 * happens to come back first from a query — it's an audit-only FK the app
 * never displays, not a permission gate, so it doesn't matter which user.
 *
 * SETUP / RUN: same as seed-fake-users.js — needs connectfr/.env.seed with
 * SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY:
 *   node --env-file=.env.seed scripts/seed-fake-events.js
 *
 * CLEAN UP: scripts/cleanup-fake-events.js removes exactly these events by
 * event_code (events has no is_sample column like profiles/resumes do, so
 * this script's own EVENT_CODES list is the source of truth for what to
 * remove — keep the two files in sync if you edit the event list).
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n' +
    'Run with: node --env-file=.env.seed scripts/seed-fake-events.js'
  )
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

function daysFromNow(days, hour) {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + days)
  d.setUTCHours(hour, 0, 0, 0)
  return d.toISOString()
}

// Themes deliberately line up with the seeded fake users (seed-fake-users.js)
// so joining + a future "who's here" roster makes sense — e.g. Aisha Khan
// and Dr. Kavita Iyer both fit the Healthcare AI event.
const events = [
  {
    title: 'AI Agents & LLM Infra Summit 2026',
    event_code: 'AGENTS26',
    description: 'A day of talks and workshops on productionizing multi-agent systems, orchestration frameworks, and LLM infrastructure at scale.',
    start_time: daysFromNow(14, 9),
    end_time: daysFromNow(14, 17),
  },
  {
    title: 'Healthcare AI Builders Conference',
    event_code: 'HEALTHAI26',
    description: 'Clinicians, researchers, and engineers on deploying AI in real clinical settings — regulatory pathways, medical imaging, and diagnostic tools.',
    start_time: daysFromNow(21, 9),
    end_time: daysFromNow(21, 17),
  },
  {
    title: 'Climate Tech India Forum',
    event_code: 'CLIMATE26',
    description: 'Founders, investors, and policy folks tackling climate tech in India — carbon accounting, agritech, and financing the transition.',
    start_time: daysFromNow(28, 9),
    end_time: daysFromNow(29, 17),
  },
  {
    title: 'Robotics & Hardware Meetup',
    event_code: 'ROBOTICS26',
    description: 'Hands-on workshops and talks on taking robotics prototypes to production — embedded systems, manufacturing, and autonomous systems.',
    start_time: daysFromNow(10, 10),
    end_time: daysFromNow(10, 16),
  },
  {
    title: 'Product & Design Leadership Summit',
    event_code: 'PRODUCT26',
    description: 'Product managers and design leaders on scaling teams, design systems, and AI-assisted product development.',
    start_time: daysFromNow(35, 9),
    end_time: daysFromNow(35, 17),
  },
  {
    title: 'Fintech & Backend Engineering Con',
    event_code: 'FINTECH26',
    description: 'Backend engineers and fintech builders on distributed systems, payments infrastructure, and scaling engineering teams.',
    start_time: daysFromNow(42, 9),
    end_time: daysFromNow(42, 17),
  },
]

async function main() {
  const { data: anyProfile, error: profileErr } = await supabase
    .from('profiles')
    .select('id')
    .limit(1)
    .single()

  if (profileErr || !anyProfile) {
    console.error('Need at least one profile to set as created_by — run seed-fake-users.js first.')
    process.exit(1)
  }

  console.log(`Seeding ${events.length} events...\n`)
  let success = 0
  for (const e of events) {
    // eslint-disable-next-line no-await-in-loop
    const { error } = await supabase.from('events').insert({ ...e, created_by: anyProfile.id })
    if (error) {
      console.error(`✗ ${e.title} (${e.event_code}): ${error.message}`)
    } else {
      console.log(`✓ ${e.title} (${e.event_code})`)
      success += 1
    }
  }
  console.log(`\nDone: ${success}/${events.length} events created.`)
  if (success < events.length) process.exitCode = 1
}

main()
