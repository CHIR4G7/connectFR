import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, UserPlus } from 'lucide-react'
import Button from '../components/Button'
import Input, { Textarea, Select } from '../components/Input'
import Card from '../components/Card'
import { useEvent } from '../context/EventContext'

const roleOptions = [
  { value: '', label: 'Select your role' },
  { value: 'student', label: 'Student' },
  { value: 'developer', label: 'Developer' },
  { value: 'researcher', label: 'Researcher' },
  { value: 'founder', label: 'Founder' },
  { value: 'professional', label: 'Professional' },
  { value: 'other', label: 'Other' },
]

export default function JoinEvent() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { joinEvent } = useEvent()
  const [formData, setFormData] = useState({
    code: searchParams.get('code') || '',
    name: '',
    role: '',
    interests: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.code || !formData.name || !formData.role) {
      setError('Please fill in all required fields')
      return
    }

    setError('')
    setLoading(true)

    try {
      const result = await joinEvent(formData.code, formData.name, formData.role, formData.interests)
      navigate(`/events/${result.event.id}/home`)
    } catch (err) {
      setError(err.message || 'Unable to join event')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto">
      <div className="text-center mb-8">
        <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <UserPlus className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-3xl font-bold text-text-primary">Join Event</h1>
        <p className="text-text-secondary mt-2">Enter your details to get started</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            label="Event Code"
            placeholder="AIHS24"
            value={formData.code}
            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
            required
          />

          <Input
            label="Your Name"
            placeholder="Alex Chen"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <Select
            label="Role"
            options={roleOptions}
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            required
          />

          <Textarea
            label="Interests"
            placeholder="Healthcare AI, AI Agents, Startups"
            value={formData.interests}
            onChange={(e) => setFormData({ ...formData, interests: e.target.value })}
          />

          {error && (
            <p className="text-sm text-error">{error}</p>
          )}

          <Button type="submit" className="w-full shadow-md" loading={loading}>
            Join Event
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>
      </Card>
    </div>
  )
}
