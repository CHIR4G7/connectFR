import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Users } from 'lucide-react'
import Card from '../components/Card'
import Button from '../components/Button'
import Tag from '../components/Tag'
import EmptyState from '../components/EmptyState'
import { useAuth } from '../context/AuthContext'
import { useEvent } from '../context/EventContext'
import { supabase } from '../lib/supabaseClient'
import { initials } from '../lib/format'

function useCountdown(targetIso) {
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (!targetIso) return
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [targetIso])

  if (!targetIso) return null

  const diff = new Date(targetIso).getTime() - now
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true }

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    started: false,
  }
}

function CountdownBox({ value, label }) {
  return (
    <div className="flex-1 bg-primary rounded-xl py-3 text-center text-white">
      <p className="text-2xl font-bold tabular-nums">{String(value).padStart(2, '0')}</p>
      <p className="text-xs uppercase tracking-wide text-white/80">{label}</p>
    </div>
  )
}

function formatDateTime(iso) {
  if (!iso) return 'Date TBA'
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function EventDetail() {
  const { eventId } = useParams()
  const { user } = useAuth()
  const { joinEvent } = useEvent()

  const [event, setEvent] = useState(null)
  const [roster, setRoster] = useState([])
  const [hasJoined, setHasJoined] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState('')

  const countdown = useCountdown(event?.start_time)

  useEffect(() => {
    let isMounted = true

    async function load() {
      setLoading(true)
      setError('')

      try {
        const { data: eventRow, error: eventError } = await supabase
          .from('events')
          .select('*')
          .eq('id', eventId)
          .single()

        if (eventError || !eventRow) {
          throw new Error('Event not found')
        }

        if (!isMounted) return
        setEvent(eventRow)

        const { data: participation } = await supabase
          .from('event_participants')
          .select('id')
          .eq('event_id', eventId)
          .eq('user_id', user.id)
          .maybeSingle()

        if (!isMounted) return
        setHasJoined(Boolean(participation))

        // Only returns rows if the caller is already a participant (or
        // admin) — see event_participant_directory() in
        // 05_event_participants.sql. Empty for a non-participant is
        // expected, not an error.
        const { data: directory } = await supabase.rpc('event_participant_directory', {
          p_event_id: eventId,
        })

        if (!isMounted) return
        setRoster(directory || [])
      } catch (err) {
        if (isMounted) setError(err.message || 'Unable to load this event')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    if (user?.id) load()

    return () => {
      isMounted = false
    }
  }, [eventId, user?.id])

  const handleJoin = async () => {
    if (!event) return
    setJoinError('')
    setJoining(true)
    try {
      await joinEvent(event.event_code)
      setHasJoined(true)
      const { data: directory } = await supabase.rpc('event_participant_directory', {
        p_event_id: eventId,
      })
      setRoster(directory || [])
    } catch (err) {
      setJoinError(err.message || 'Unable to join event')
    } finally {
      setJoining(false)
    }
  }

  if (loading) {
    return <div className="text-center py-16 text-text-secondary">Loading event…</div>
  }

  if (error || !event) {
    return (
      <Card>
        <EmptyState
          type="attendees"
          title="Event not found"
          description={error || "This event doesn't exist or may have been removed."}
        />
      </Card>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="flex items-start gap-5">
        <div className="w-16 h-16 shrink-0 rounded-2xl bg-gradient-to-br from-primary to-[#00305e] text-white flex items-center justify-center text-xl font-semibold">
          {initials(event.title)}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">{event.title}</h1>
            <Tag variant="primary">{event.event_code}</Tag>
          </div>
          <p className="text-text-secondary">{event.description || 'No description available yet.'}</p>
        </div>
      </div>

      {countdown && !countdown.started && (
        <Card>
          <p className="text-sm font-medium text-text-secondary mb-3">Starts in</p>
          <div className="flex gap-3">
            <CountdownBox value={countdown.days} label="Days" />
            <CountdownBox value={countdown.hours} label="Hours" />
            <CountdownBox value={countdown.minutes} label="Minutes" />
            <CountdownBox value={countdown.seconds} label="Seconds" />
          </div>
        </Card>
      )}

      <Card className="grid sm:grid-cols-2 gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-sm text-text-secondary">Starts</p>
            <p className="font-medium text-text-primary">{formatDateTime(event.start_time)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-sm text-text-secondary">Ends</p>
            <p className="font-medium text-text-primary">{formatDateTime(event.end_time)}</p>
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-text-secondary" />
          <h2 className="text-lg font-semibold text-text-primary">Who's going</h2>
        </div>
        {roster.length > 0 ? (
          <div className="flex items-center flex-wrap gap-3">
            {roster.slice(0, 8).map((person) => (
              <div
                key={person.user_id}
                className="flex items-center gap-2 pr-3 pl-1.5 py-1.5 rounded-full bg-elevated"
              >
                <div className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center">
                  {initials(person.full_name)}
                </div>
                <span className="text-sm text-text-primary">{person.full_name}</span>
              </div>
            ))}
            {roster.length > 8 && (
              <span className="text-sm text-text-secondary">+{roster.length - 8} more</span>
            )}
          </div>
        ) : (
          <p className="text-sm text-text-secondary">
            {hasJoined
              ? "No one else has joined yet — be the first to invite someone!"
              : 'Join to see who else is going.'}
          </p>
        )}
      </Card>

      {joinError && <p className="text-sm text-error text-center">{joinError}</p>}

      <div className="flex justify-center gap-3">
        {hasJoined ? (
          <>
            <span className="inline-flex items-center gap-2 px-4 h-12 text-success font-medium">
              <CheckCircle2 className="w-5 h-5" />
              You're in
            </span>
            <Link to={`/events/${event.id}/home`}>
              <Button>Go to Event Home</Button>
            </Link>
          </>
        ) : (
          <Button onClick={handleJoin} loading={joining}>
            Join Event
          </Button>
        )}
      </div>
    </div>
  )
}
