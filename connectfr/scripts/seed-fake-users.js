#!/usr/bin/env node
/**
 * Seeds fake student / working-professional / speaker profiles for
 * testing the matchmaking algorithm — real Auth users with fake
 * @example.com emails (example.com is IANA-reserved for documentation and
 * testing, so nothing ever gets delivered there).
 *
 * WHY THE ADMIN API: `profiles` has no INSERT policy — the only way a row
 * gets created is via the handle_new_user() trigger firing on an
 * `auth.users` insert (see supabase/schema/0001_initial_schema/03_profiles.sql).
 * So seeding profiles means creating real (fake-email) Auth users through
 * supabase.auth.admin.createUser(), which needs the SERVICE_ROLE key, not
 * the anon key.
 *
 * SETUP
 *   1. Get the service_role key: Supabase Dashboard -> Project Settings ->
 *      API -> service_role (NOT anon/public). Never put this in `.env` —
 *      that file is loaded by Vite and its VITE_-prefixed keys ship to the
 *      browser; a stray SUPABASE_SERVICE_ROLE_KEY there is one typo away
 *      from being bundled into client code.
 *   2. Create connectfr/.env.seed (already gitignored via the repo's
 *      broad `.env.*` rule) with:
 *        SUPABASE_URL=https://rlpyeeuayyvxyfnqtgvb.supabase.co
 *        SUPABASE_SERVICE_ROLE_KEY=<paste it here, not in chat>
 *
 * RUN (from connectfr/):
 *   node --env-file=.env.seed scripts/seed-fake-users.js
 *
 * CLEAN UP: every seeded row is flagged `is_sample = true`. Use
 * scripts/cleanup-fake-users.js to remove them all, or manually:
 *   delete from auth.users where id in (select id from profiles where is_sample = true);
 *   -- cascades to profiles via ON DELETE CASCADE
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n' +
    'Create connectfr/.env.seed and run with: node --env-file=.env.seed scripts/seed-fake-users.js\n' +
    'See the header comment in this file for details.'
  )
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// Must match the live enums exactly — see
// supabase/schema/0003_profile_matching_columns/01_enums.sql. These values
// were discovered on the database, not invented; don't "clean them up"
// without also migrating the enum.
const INTENT = {
  HIRING: 'hiring',
  JOB_HUNTING: 'job_hunting',
  FIND_COFOUNDER: 'find_cofounder',
  MEET_INVESTORS: 'meet_investors',
  FIND_INVESTMENT: 'find_investment',
  MENTOR_OTHERS: 'mentor_others',
  FIND_MENTOR: 'find_mentor',
  PARTNERSHIPS: 'partnerships',
  FIND_CUSTOMERS: 'find_customers',
  LEARN_NETWORK: 'learn_network',
}

const VISIBILITY = { PUBLIC: 'public', ON_MATCH: 'on_match', HIDDEN: 'hidden' }

// Fake accounts only — nobody signs in with this, admin.createUser just
// requires some password.
const FAKE_PASSWORD = 'SeedData-Not-A-Real-Login-123!'

// ----------------------------------------------------------------------
// 18 fake profiles: 7 students, 6 working professionals, 5 speakers.
// Skills/topics/intents deliberately overlap across a few of them
// (Healthcare AI, AI agents, climate tech, robotics, product/design) so
// there's real graph structure to work with — not just 18 disconnected
// nodes.
// ----------------------------------------------------------------------
const users = [
  // ---- Students (role: student, attendeeType: student) ----
  {
    fullName: 'Aisha Khan', email: 'aisha.khan.seed@example.com',
    role: 'student', attendeeType: 'student', college: 'IIT Delhi',
    interests: ['Healthcare AI', 'Medical Imaging'], skills: ['Python', 'PyTorch', 'Computer Vision'],
    building: 'A research project classifying chest X-rays with a lightweight CNN for low-resource clinics.',
    lookingFor: 'ML researchers in healthcare and anyone doing clinical deployment of imaging models.',
    intents: [INTENT.FIND_MENTOR, INTENT.LEARN_NETWORK], offerTags: ['research collaboration'],
    languages: ['English', 'Hindi'],
  },
  {
    fullName: 'Rohan Mehta', email: 'rohan.mehta.seed@example.com',
    role: 'student', attendeeType: 'student', college: 'BITS Pilani',
    interests: ['AI Agents', 'Automation'], skills: ['Python', 'LangChain', 'Prompt Engineering'],
    building: 'A multi-agent research assistant that plans and executes literature reviews.',
    lookingFor: 'People building agent frameworks or orchestration tooling.',
    intents: [INTENT.FIND_COFOUNDER, INTENT.LEARN_NETWORK], offerTags: [],
    languages: ['English', 'Hindi'],
  },
  {
    fullName: 'Priya Nair', email: 'priya.nair.seed@example.com',
    role: 'student', attendeeType: 'student', college: 'VIT Vellore',
    interests: ['Web3', 'Blockchain'], skills: ['Solidity', 'Rust'],
    building: 'A decentralized identity protocol for verifiable credentials.',
    lookingFor: 'Other blockchain devs and early-stage Web3 investors.',
    intents: [INTENT.FIND_INVESTMENT, INTENT.MEET_INVESTORS], offerTags: [],
    languages: ['English', 'Tamil'],
  },
  {
    fullName: 'Karan Singh', email: 'karan.singh.seed@example.com',
    role: 'student', attendeeType: 'student', college: 'IIT Bombay',
    interests: ['Robotics'], skills: ['ROS', 'C++', 'Control Systems'],
    building: 'An autonomous last-mile delivery robot for the campus.',
    lookingFor: 'Hardware engineers and robotics mentors.',
    intents: [INTENT.FIND_MENTOR, INTENT.FIND_COFOUNDER], offerTags: [],
    languages: ['English', 'Hindi', 'Punjabi'],
  },
  {
    fullName: 'Sneha Reddy', email: 'sneha.reddy.seed@example.com',
    role: 'student', attendeeType: 'student', college: 'IIIT Hyderabad',
    interests: ['Voice AI', 'NLP'], skills: ['Python', 'Transformers', 'Speech Recognition'],
    building: 'A regional-language voice assistant for rural healthcare workers.',
    lookingFor: 'Linguists and voice AI engineers.',
    intents: [INTENT.LEARN_NETWORK, INTENT.FIND_MENTOR], offerTags: [],
    languages: ['English', 'Telugu', 'Hindi'],
  },
  {
    fullName: 'Arjun Verma', email: 'arjun.verma.seed@example.com',
    role: 'student', attendeeType: 'student', college: 'NIT Trichy',
    interests: ['Climate Tech'], skills: ['Data Science', 'IoT'],
    building: 'Crop-yield prediction from satellite imagery for smallholder farmers.',
    lookingFor: 'Agritech founders and climate-focused investors.',
    intents: [INTENT.FIND_INVESTMENT, INTENT.PARTNERSHIPS], offerTags: [],
    languages: ['English', 'Tamil'],
  },
  {
    fullName: 'Divya Iyer', email: 'divya.iyer.seed@example.com',
    role: 'student', attendeeType: 'student', college: 'Delhi University',
    interests: ['Product Design', 'Fintech'], skills: ['Figma', 'User Research'],
    building: 'An accessibility-first mobile banking app for visually impaired users.',
    lookingFor: 'Fintech PMs and accessibility researchers.',
    intents: [INTENT.JOB_HUNTING, INTENT.LEARN_NETWORK], offerTags: [],
    languages: ['English', 'Hindi'],
  },

  // ---- Working professionals (role: student, attendeeType: professional) ----
  {
    fullName: 'Meera Kapoor', email: 'meera.kapoor.seed@example.com',
    role: 'student', attendeeType: 'professional', company: 'Razorpay', yearsOfExperience: 4,
    interests: ['Fintech Infra'], skills: ['Go', 'PostgreSQL', 'Distributed Systems'],
    building: 'A payments reconciliation engine, plus a fintech-infra side project on weekends.',
    lookingFor: 'Fellow backend engineers and fintech founders.',
    intents: [INTENT.JOB_HUNTING, INTENT.FIND_COFOUNDER], offerTags: [],
    languages: ['English', 'Hindi'],
  },
  {
    fullName: 'Vikram Rao', email: 'vikram.rao.seed@example.com',
    role: 'student', attendeeType: 'professional', company: 'Swiggy', yearsOfExperience: 9,
    interests: ['Engineering Leadership'], skills: ['Leadership', 'System Design', 'Java'],
    building: 'Scaling the logistics platform engineering team through hypergrowth.',
    lookingFor: 'Engineers to mentor and other EMs to compare notes with.',
    intents: [INTENT.MENTOR_OTHERS, INTENT.LEARN_NETWORK], offerTags: ['mentorship', 'hiring'],
    languages: ['English', 'Hindi', 'Kannada'],
  },
  {
    fullName: 'Ananya Desai', email: 'ananya.desai.seed@example.com',
    role: 'student', attendeeType: 'professional', company: 'Freshworks', yearsOfExperience: 6,
    interests: ['AI in SaaS'], skills: ['Product Strategy', 'SQL', 'A/B Testing'],
    building: 'An AI-assisted support-ticket triage feature.',
    lookingFor: 'AI/ML engineers and other PMs building in SaaS.',
    intents: [INTENT.HIRING, INTENT.PARTNERSHIPS], offerTags: ['hiring'],
    languages: ['English', 'Gujarati'],
  },
  {
    fullName: 'Rahul Chatterjee', email: 'rahul.chatterjee.seed@example.com',
    role: 'student', attendeeType: 'professional', company: 'Carbonly (early-stage)', yearsOfExperience: 5,
    interests: ['Climate Tech'], skills: ['Fundraising', 'Go-to-market'],
    building: 'A carbon-accounting SaaS for mid-market manufacturers.',
    lookingFor: 'Investors and climate-tech engineers.',
    intents: [INTENT.MEET_INVESTORS, INTENT.FIND_INVESTMENT, INTENT.HIRING], offerTags: ['intros'],
    languages: ['English', 'Bengali'],
  },
  {
    fullName: 'Farah Sheikh', email: 'farah.sheikh.seed@example.com',
    role: 'student', attendeeType: 'professional', company: 'Myntra', yearsOfExperience: 3,
    interests: ['Recommender Systems'], skills: ['Python', 'Recommender Systems', 'MLOps'],
    building: 'Personalization engine improvements for the app home feed.',
    lookingFor: 'MLOps engineers and other data scientists.',
    intents: [INTENT.JOB_HUNTING, INTENT.LEARN_NETWORK], offerTags: [],
    languages: ['English', 'Hindi', 'Urdu'],
  },
  {
    fullName: 'Nikhil Bhatt', email: 'nikhil.bhatt.seed@example.com',
    role: 'student', attendeeType: 'professional', company: 'Early-stage VC fund', yearsOfExperience: 7,
    interests: ['Venture Capital', 'Climate Tech', 'AI Infra'], skills: ['Due Diligence', 'Term Sheets'],
    building: 'Sourcing seed-stage deals in AI infrastructure and climate tech.',
    lookingFor: 'Founders building in AI infra or climate tech.',
    intents: [INTENT.FIND_INVESTMENT, INTENT.PARTNERSHIPS], offerTags: ['funding', 'intros'],
    languages: ['English', 'Gujarati', 'Hindi'],
  },

  // ---- Speakers (role: speaker — attendeeType is only for role=student) ----
  {
    fullName: 'Dr. Kavita Iyer', email: 'kavita.iyer.seed@example.com',
    role: 'speaker',
    interests: ['Healthcare AI', 'Clinical Research'], skills: ['Clinical AI', 'Medical Imaging', 'Research'],
    building: 'A keynote on regulatory pathways for deploying clinical AI in India.',
    lookingFor: 'Clinicians and health-tech founders navigating regulatory approval.',
    intents: [INTENT.MENTOR_OTHERS, INTENT.PARTNERSHIPS], offerTags: ['mentorship', 'technical advice'],
    languages: ['English', 'Hindi'],
  },
  {
    fullName: 'Aditya Kulkarni', email: 'aditya.kulkarni.seed@example.com',
    role: 'speaker',
    interests: ['AI Agents', 'LLM Infrastructure'], skills: ['LLMs', 'Distributed Systems', 'Agent Orchestration'],
    building: 'A talk on productionizing multi-agent systems at scale.',
    lookingFor: 'Engineers building agent infrastructure.',
    intents: [INTENT.MENTOR_OTHERS, INTENT.HIRING], offerTags: ['technical advice', 'hiring'],
    languages: ['English', 'Marathi'],
  },
  {
    fullName: 'Ritu Malhotra', email: 'ritu.malhotra.seed@example.com',
    role: 'speaker',
    interests: ['Climate Tech', 'Venture Capital'], skills: ['Venture Capital', 'Climate Policy'],
    building: 'A panel on financing India’s climate transition.',
    lookingFor: 'Climate founders raising seed or Series A.',
    intents: [INTENT.MEET_INVESTORS, INTENT.FIND_INVESTMENT, INTENT.PARTNERSHIPS], offerTags: ['funding', 'intros'],
    languages: ['English', 'Hindi'],
  },
  {
    fullName: 'Suresh Pillai', email: 'suresh.pillai.seed@example.com',
    role: 'speaker',
    interests: ['Robotics', 'Hardware'], skills: ['Robotics', 'Embedded Systems', 'Manufacturing'],
    building: 'A workshop on taking a robotics prototype to production.',
    lookingFor: 'Hardware founders and robotics students.',
    intents: [INTENT.MENTOR_OTHERS, INTENT.FIND_CUSTOMERS], offerTags: ['mentorship'],
    languages: ['English', 'Malayalam', 'Tamil'],
  },
  {
    fullName: 'Neha Joshi', email: 'neha.joshi.seed@example.com',
    role: 'speaker',
    interests: ['Product Design', 'Leadership'], skills: ['Design Systems', 'Product Leadership'],
    building: 'A talk on scaling design teams through hypergrowth.',
    lookingFor: 'Design leaders and product managers.',
    intents: [INTENT.MENTOR_OTHERS, INTENT.LEARN_NETWORK], offerTags: ['mentorship'],
    languages: ['English', 'Hindi', 'Marathi'],
  },
]

async function seedUser(u) {
  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email: u.email,
    password: FAKE_PASSWORD,
    email_confirm: true,
    user_metadata: {
      full_name: u.fullName,
      role: u.role,
      attendee_type: u.attendeeType || null,
      college: u.college || null,
      company: u.company || null,
      years_of_experience: u.yearsOfExperience || null,
      interests: u.interests || [],
      raw_interests: (u.interests || []).join(', '),
    },
  })

  if (createErr) {
    console.error(`✗ ${u.fullName} (${u.email}): ${createErr.message}`)
    return false
  }

  const userId = created.user.id

  // handle_new_user() (0002) doesn't know about the matching columns
  // (0003) — those were added outside this repo's migration history — so
  // they're set here with a follow-up update, same as the real app does
  // via lib/profileDetails.js.
  const { error: updateErr } = await supabase
    .from('profiles')
    .update({
      is_sample: true,
      skills: u.skills || [],
      building: u.building || null,
      looking_for: u.lookingFor || null,
      intents: u.intents || [],
      offer_tags: u.offerTags || [],
      languages: u.languages || [],
      matchmaking_opt_in: true,
      contact_visibility: u.contactVisibility || VISIBILITY.ON_MATCH,
    })
    .eq('id', userId)

  if (updateErr) {
    console.error(`✗ ${u.fullName}: auth user created but matching fields failed: ${updateErr.message}`)
    return false
  }

  console.log(`✓ ${u.fullName} (${u.role}${u.attendeeType ? '/' + u.attendeeType : ''})`)
  return true
}

async function main() {
  console.log(`Seeding ${users.length} fake profiles...\n`)
  let success = 0
  for (const u of users) {
    // eslint-disable-next-line no-await-in-loop
    const ok = await seedUser(u)
    if (ok) success += 1
  }
  console.log(`\nDone: ${success}/${users.length} profiles created.`)
  if (success < users.length) process.exitCode = 1
}

main()
