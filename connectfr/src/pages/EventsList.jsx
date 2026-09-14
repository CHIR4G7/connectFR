import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, ChevronRight, RefreshCw, Search, Ticket } from 'lucide-react'
import Card from '../components/Card'
import Button from '../components/Button'
import Input from '../components/Input'
import Tag from '../components/Tag'
import EmptyState from '../components/EmptyState'
import { CardSkeleton } from '../components/Skeleton'
import { useEvent } from '../context/EventContext'
import { useAuth } from '../context/AuthContext'
import { initials } from '../lib/format'

function relativeTime(date) {
  if (!date) return 'Recently created'
  const diffMs = Date.now() - new Date(date).getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays <= 0) return 'Posted today'
  if (diffDays === 1) return 'Posted 1 day ago'
  if (diffDays < 30) return `Posted ${diffDays} days ago`
  const diffMonths = Math.floor(diffDays / 30)
  return `Posted ${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`
}

export default function EventsList() {
  const { listEvents, setCurrentEvent } = useEvent()
  const { isAdmin } = useAuth()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadEvents() {
      setLoading(true)
      setError('')

      try {
        const data = await listEvents()
        if (isMounted) {
          setEvents(data)
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to load events')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadEvents()

    return () => {
      isMounted = false
    }
  }, [listEvents])

  const handleRefresh = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await listEvents()
      setEvents(data)
    } catch (err) {
      setError(err.message || 'Unable to refresh events')
    } finally {
      setLoading(false)
    }
  }

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return events

    return events.filter((event) =>
      event.name?.toLowerCase().includes(query) ||
      event.description?.toLowerCase().includes(query) ||
      event.code?.toLowerCase().includes(query)
    )
  }, [events, search])

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold text-text-primary">All Events</h1>
          <p className="text-lg text-text-secondary">
            Find an event, see what it's about, and join in a couple clicks.
          </p>
        </div>

        <Button variant="secondary" onClick={handleRefresh} loading={loading}>
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      <Input
        icon={Search}
        placeholder="Search events by name, description or code"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-lg"
      />

      {error && (
        <Card>
          <p className="text-error">{error}</p>
        </Card>
      )}

      {loading && (
        <div className="grid sm:grid-cols-2 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      )}

      {!loading && events.length === 0 && (
        <Card className="space-y-4">
          <EmptyState
            type="attendees"
            title="No events found"
            description="Create your first event to see it here."
          />
          <div className="flex justify-center">
            <Link to="/create-event">
              <Button>Create Event</Button>
            </Link>
          </div>
        </Card>
      )}

      {!loading && events.length > 0 && filteredEvents.length === 0 && (
        <Card>
          <EmptyState
            type="attendees"
            title="No matches"
            description={`Nothing matches "${search}". Try a different search.`}
          />
        </Card>
      )}

      {!loading && filteredEvents.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-6">
          {filteredEvents.map((event) => (
            <Card key={event.id} hover className="flex flex-col gap-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br from-primary to-[#00305e] text-white flex items-center justify-center font-semibold">
                  {initials(event.name)}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-semibold text-text-primary truncate">{event.name}</h2>
                    <Tag variant="primary" className="shrink-0">{event.code}</Tag>
                  </div>
                  <p className="text-sm text-text-secondary line-clamp-2">
                    {event.description || 'No description available for this event yet.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <CalendarDays className="w-4 h-4" />
                <span>{relativeTime(event.createdAt)}</span>
              </div>

              <div className="flex gap-3 mt-auto pt-1">
                {isAdmin && (
                  <Link
                    to={`/events/${event.id}`}
                    onClick={() => setCurrentEvent(event)}
                  >
                    <Button variant="secondary">
                      <Ticket className="w-4 h-4" />
                      Open Dashboard
                    </Button>
                  </Link>
                )}

                <Link to={`/events/${event.id}/details`} className="flex-1">
                  <Button className="w-full">
                    View Event
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
