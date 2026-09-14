import { supabase } from './supabaseClient'

// The matching engine reads/writes these columns directly on `profiles` —
// there is no separate profile_details table (see
// supabase/schema/0003_profile_matching_columns for why: this schema
// already existed live, built outside this repo, complete with real
// pgvector embedding columns — profile_details was an earlier, wrong
// guess at the shape and was scrapped once that was discovered).
const MATCHING_COLUMNS =
  'building, looking_for, intents, skills, offer_tags, languages, matchmaking_opt_in, contact_visibility'

export async function getMatchingProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select(MATCHING_COLUMNS)
    .eq('id', userId)
    .single()

  if (error) {
    throw new Error(error.message || 'Unable to load your profile')
  }

  return data
}

export async function saveMatchingProfile(userId, fields) {
  const { error } = await supabase.from('profiles').update(fields).eq('id', userId)
  if (error) {
    throw new Error(error.message || 'Unable to save your profile')
  }
}

// Topics/interests predate this feature (see 0002_profile_matchmaking) but
// are edited on the same "complete your profile" page, so it lives here too.
export async function updateTopics(userId, topics) {
  const { error } = await supabase.from('profiles').update({ interests: topics }).eq('id', userId)
  if (error) {
    throw new Error(error.message || 'Unable to save topics')
  }
}
