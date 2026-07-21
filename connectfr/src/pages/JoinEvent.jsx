import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, UserPlus } from 'lucide-react'
import Button from '../components/Button'
import Input from '../components/Input'
import Card from '../components/Card'
import { useEvent } from '../context/EventContext'
import { useAuth } from '../context/AuthContext'

export default function JoinEvent() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { joinEvent } = useEvent()
  const { profile } = useAuth()
  const [code, setCode] = useState(searchParams.get('code') || '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!code) {
      setError('Please enter an event code')
      return
    }

    setError('')
    setLoading(true)

    try {
      const result = await joinEvent(code)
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
        <p className="text-text-secondary mt-2">
          {profile?.full_name ? `Joining as ${profile.full_name}` : 'Enter the event code to get started'}
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            label="Event Code"
            placeholder="AIHS24"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            required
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
