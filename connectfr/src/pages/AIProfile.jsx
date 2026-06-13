import { useEffect, useState } from 'react'
import { Sparkles, Lightbulb, Users } from 'lucide-react'
import Card from '../components/Card'
import Tag from '../components/Tag'
import { useEvent } from '../context/EventContext'
import { mockUser } from '../data/mockData'

export default function AIProfile() {
  const { currentUser, backendUrl } = useEvent()
  const user = currentUser || mockUser
  const [profile, setProfile] = useState({
    ...user,
    profile: `${user.role} interested in ${user.interests.join(' and ')}.`
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadProfile() {
      setLoading(true)
      setError('')

      const storedUserId =
        window.localStorage.getItem('eventiqUserId') ||
        window.localStorage.getItem('userId') ||
        window.localStorage.getItem('eventiq_user_id')

      if (!storedUserId) {
        if (isMounted) {
          setProfile({
            ...user,
            profile: `${user.role} interested in ${user.interests.join(' and ')}.`
          })
          setLoading(false)
        }
        return
      }

      try {
        const response = await fetch(`${backendUrl}/attendees/attendees/by-user/${storedUserId}`, {
          headers: {
            accept: 'application/json'
          }
        })

        const payload = await response.json().catch(() => null)

        if (!response.ok) {
          throw new Error(
            payload?.detail?.message ||
            payload?.message ||
            payload?.detail ||
            'Unable to load AI profile'
          )
        }

        const attendee = payload?.data ?? payload

        if (isMounted) {
          setProfile({
            id: attendee.userId,
            name: attendee.name,
            role: attendee.profile?.role || attendee.role || user.role,
            interests: attendee.profile?.interests || [],
            profile:
              attendee.profile?.summary ||
              `${attendee.role || user.role} interested in ${attendee.interests || ''}.`
          })
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to load AI profile')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadProfile()

    return () => {
      isMounted = false
    }
  }, [backendUrl, user])

  const suggestedTopics = [
    'Transformer Architectures',
    'Federated Learning',
    'Multimodal AI',
    'Clinical Decision Support'
  ]

  const suggestedConnections = [
    { name: 'Dr. Sarah Johnson', role: 'Researcher', shared: 'Medical Imaging' },
    { name: 'Michael Park', role: 'Developer', shared: 'AI Agents' },
    { name: 'Emily Rodriguez', role: 'Founder', shared: 'Startups' }
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto mb-4">
          <Sparkles className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-text-primary">AI Profile</h1>
        <p className="text-text-secondary mt-2">Your AI-generated attendee profile</p>
      </div>

      {error && (
        <Card>
          <p className="text-sm text-error">{error}</p>
        </Card>
      )}

      <Card className="space-y-4">
        <h2 className="text-lg font-medium text-text-secondary">Profile Summary</h2>
        <p className="text-xl leading-relaxed text-text-primary">
          {loading ? 'Loading AI profile...' : profile.profile}
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-6">
        <Card>
          <h2 className="text-lg font-medium text-text-secondary mb-4">Interest Tags</h2>
          <div className="flex flex-wrap gap-3">
            {(profile.interests || []).map((interest) => (
              <Tag key={interest} variant="primary" className="text-base px-4 py-2">{interest}</Tag>
            ))}
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-6 h-6 text-warning" />
            <h2 className="text-lg font-semibold text-text-primary">Suggested Topics</h2>
          </div>
          <div className="space-y-2">
            {suggestedTopics.map((topic) => (
              <div key={topic} className="flex items-center gap-3 text-base">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-text-primary">{topic}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-6 h-6 text-primary" />
          <h2 className="text-lg font-semibold text-text-primary">Suggested Connections</h2>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {suggestedConnections.map((conn) => (
            <div key={conn.name} className="flex items-center justify-between p-4 bg-elevated rounded-lg">
              <div>
                <p className="font-semibold text-text-primary">{conn.name}</p>
                <p className="text-sm text-text-secondary">{conn.role}</p>
              </div>
              <Tag variant="success">{conn.shared}</Tag>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
