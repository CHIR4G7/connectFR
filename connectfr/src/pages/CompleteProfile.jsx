import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Sparkles } from 'lucide-react'
import Card from '../components/Card'
import Button from '../components/Button'
import { Textarea } from '../components/Input'
import TagInput from '../components/TagInput'
import SegmentedSelect from '../components/SegmentedSelect'
import ChipMultiSelect from '../components/ChipMultiSelect'
import Checkbox from '../components/Checkbox'
import ResumeCard from '../components/ResumeCard'
import { useAuth } from '../context/AuthContext'
import { getMatchingProfile, saveMatchingProfile, updateTopics } from '../lib/profileDetails'

// Values must match the live profile_intent / profile_contact_visibility
// enums exactly (see supabase/schema/0003_profile_matching_columns) —
// these were created outside this repo and use different naming than the
// original spec (e.g. `find_investment`, not `find_investment_targets`).
const intentOptions = [
  { value: 'hiring', label: 'Hiring' },
  { value: 'job_hunting', label: 'Job hunting' },
  { value: 'find_cofounder', label: 'Find a co-founder' },
  { value: 'meet_investors', label: 'Meet investors' },
  { value: 'find_investment', label: 'Find investment targets' },
  { value: 'mentor_others', label: 'Mentor others' },
  { value: 'find_mentor', label: 'Find a mentor' },
  { value: 'partnerships', label: 'Partnerships / BD' },
  { value: 'find_customers', label: 'Find customers' },
  { value: 'learn_network', label: 'Just learn & network' },
]

const contactVisibilityOptions = [
  { value: 'public', label: 'Always visible' },
  { value: 'on_match', label: 'After mutual match' },
  { value: 'hidden', label: 'Never (platform only)' },
]

const emptyForm = {
  topics: [],
  skills: [],
  offerSummary: '',
  offerTags: [],
  seekSummary: '',
  intents: [],
  languages: [],
  matchmakingOptIn: false,
  contactVisibility: 'on_match',
}

function fromProfileRow(row, topics) {
  if (!row) return {}
  return {
    topics: topics || [],
    skills: row.skills || [],
    offerSummary: row.building || '',
    offerTags: row.offer_tags || [],
    seekSummary: row.looking_for || '',
    intents: row.intents || [],
    languages: row.languages || [],
    matchmakingOptIn: row.matchmaking_opt_in || false,
    contactVisibility: row.contact_visibility || 'on_match',
  }
}

function toProfilePayload(form) {
  return {
    building: form.offerSummary || null,
    looking_for: form.seekSummary || null,
    intents: form.intents,
    skills: form.skills,
    offer_tags: form.offerTags,
    languages: form.languages,
    matchmaking_opt_in: form.matchmakingOptIn,
    contact_visibility: form.contactVisibility,
  }
}

export default function CompleteProfile() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [formData, setFormData] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function load() {
      if (!user?.id) {
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const row = await getMatchingProfile(user.id)
        if (isMounted) {
          setFormData({
            ...emptyForm,
            ...fromProfileRow(row, profile?.interests),
          })
          setIsEditing(Boolean(row?.matchmaking_opt_in || row?.building || row?.looking_for))
        }
      } catch (err) {
        if (isMounted) setError(err.message || 'Unable to load your profile')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [user?.id, profile])

  const setText = (key) => (e) => setFormData((prev) => ({ ...prev, [key]: e.target.value }))
  const setValue = (key) => (value) => setFormData((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaved(false)

    if (!formData.matchmakingOptIn) {
      setError('Please confirm consent to be matched with other participants to continue.')
      return
    }

    setSaving(true)
    try {
      await saveMatchingProfile(user.id, toProfilePayload(formData))
      await updateTopics(user.id, formData.topics)
      await refreshProfile()
      setSaved(true)
      setIsEditing(true)
    } catch (err) {
      setError(err.message || 'Unable to save your profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="text-center py-16 text-text-secondary">Loading your profile…</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto">
          <Sparkles className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-text-primary">
          {isEditing ? 'Edit your profile' : 'Complete your profile'}
        </h1>
        <p className="text-text-secondary max-w-xl mx-auto">
          Everything here is optional except the consent checkbox at the bottom — but the more you
          fill in, the better we can match you with the right people at events.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="space-y-5">
          <h2 className="text-lg font-semibold text-text-primary">About you</h2>
          <TagInput
            label="Skills / tech stack (optional)"
            placeholder="Type a skill and press Enter — e.g. PostgreSQL"
            value={formData.skills}
            onChange={setValue('skills')}
          />
          <TagInput
            label="Topics you care about (optional)"
            placeholder="Type a topic and press Enter — e.g. Voice AI"
            value={formData.topics}
            onChange={setValue('topics')}
          />
          <Textarea
            label="What are you building / working on right now? (optional)"
            placeholder="A couple lines is plenty — this is what people see when we explain why you matched."
            value={formData.offerSummary}
            onChange={setText('offerSummary')}
          />
          <TagInput
            label="What can you offer / help with? (optional)"
            placeholder="Type and press Enter — e.g. mentorship, hiring, intros"
            value={formData.offerTags}
            onChange={setValue('offerTags')}
          />
        </Card>

        <ResumeCard />

        <Card className="space-y-5">
          <h2 className="text-lg font-semibold text-text-primary">Who you want to meet</h2>
          <Textarea
            label="Who would be a great person for you to meet here? (optional)"
            placeholder="A couple lines — the more specific, the better the match."
            value={formData.seekSummary}
            onChange={setText('seekSummary')}
          />
          <ChipMultiSelect
            label="Your intent at events (optional)"
            options={intentOptions}
            value={formData.intents}
            onChange={setValue('intents')}
          />
        </Card>

        <Card className="space-y-5">
          <h2 className="text-lg font-semibold text-text-primary">Logistics</h2>
          <TagInput
            label="Languages you speak (optional)"
            placeholder="Type and press Enter — e.g. English, Hindi"
            value={formData.languages}
            onChange={setValue('languages')}
          />
        </Card>

        <Card className="space-y-5">
          <h2 className="text-lg font-semibold text-text-primary">Privacy &amp; consent</h2>
          <SegmentedSelect
            label="Who can see your contact links"
            options={contactVisibilityOptions}
            columns={3}
            value={formData.contactVisibility}
            onChange={setValue('contactVisibility')}
          />
          <Checkbox
            label="I consent to being shown to and matched with other participants"
            description="Required — without this, your profile is never surfaced to anyone else."
            checked={formData.matchmakingOptIn}
            onChange={setValue('matchmakingOptIn')}
            required
          />
        </Card>

        {error && <p className="text-sm text-error text-center">{error}</p>}
        {saved && (
          <p className="text-sm text-success text-center flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Profile saved.
          </p>
        )}

        <div className="flex justify-center gap-3">
          <Button type="submit" loading={saving}>
            Save profile
          </Button>
          <Button type="button" variant="secondary" onClick={() => navigate('/events')}>
            {isEditing ? 'Back to Events' : 'Skip for now'}
          </Button>
        </div>
      </form>
    </div>
  )
}
