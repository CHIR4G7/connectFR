#!/usr/bin/env node
/**
 * Removes every profile seeded by seed-fake-users.js (profiles.is_sample =
 * true). Deleting the auth.users row cascades to profiles automatically
 * (ON DELETE CASCADE — see 03_profiles.sql), so that's the only delete
 * call needed per user.
 *
 * SETUP / RUN: same as seed-fake-users.js — needs connectfr/.env.seed with
 * SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY, run from connectfr/:
 *   node --env-file=.env.seed scripts/cleanup-fake-users.js
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n' +
    'Run with: node --env-file=.env.seed scripts/cleanup-fake-users.js'
  )
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function main() {
  const { data: sampleProfiles, error } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('is_sample', true)

  if (error) {
    console.error('Failed to list sample profiles:', error.message)
    process.exit(1)
  }

  if (!sampleProfiles.length) {
    console.log('No sample profiles to remove.')
    return
  }

  console.log(`Removing ${sampleProfiles.length} sample profiles...\n`)
  let removed = 0
  for (const p of sampleProfiles) {
    // eslint-disable-next-line no-await-in-loop
    const { error: delErr } = await supabase.auth.admin.deleteUser(p.id)
    if (delErr) {
      console.error(`✗ ${p.full_name}: ${delErr.message}`)
    } else {
      console.log(`✓ removed ${p.full_name}`)
      removed += 1
    }
  }
  console.log(`\nDone: ${removed}/${sampleProfiles.length} removed.`)
}

main()
