#!/usr/bin/env node
/**
 * Removes exactly the events seed-fake-events.js created, by event_code
 * (events has no is_sample flag like profiles/resumes, so this fixed list
 * is the source of truth — keep it in sync with that file). Deleting an
 * event cascades to event_participants, so any test joins go with it.
 *
 * SETUP / RUN: same as seed-fake-events.js — needs connectfr/.env.seed:
 *   node --env-file=.env.seed scripts/cleanup-fake-events.js
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n' +
    'Run with: node --env-file=.env.seed scripts/cleanup-fake-events.js'
  )
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const EVENT_CODES = ['AGENTS26', 'HEALTHAI26', 'CLIMATE26', 'ROBOTICS26', 'PRODUCT26', 'FINTECH26']

async function main() {
  const { data, error } = await supabase
    .from('events')
    .delete()
    .in('event_code', EVENT_CODES)
    .select('title, event_code')

  if (error) {
    console.error('Failed to delete seeded events:', error.message)
    process.exit(1)
  }

  if (!data.length) {
    console.log('No seeded events found to remove.')
    return
  }

  data.forEach((e) => console.log(`✓ removed ${e.title} (${e.event_code})`))
  console.log(`\nDone: ${data.length} removed.`)
}

main()
