import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, ChevronRight, RefreshCw, Ticket } from 'lucide-react'
import Card from '../components/Card'
import Button from '../components/Button'
import Tag from '../components/Tag'
import { useEvent } from '../context/EventContext'

export default function EventsList() {
  const { listEvents, setCurrentEvent } = useEvent()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-text-primary">All Events</h1>
          <p className="text-lg text-text-secondary">
            Browse live events pulled from the database.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={async () => {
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
          }}
          loading={loading}
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {error && (
        <Card>
          <p className="text-error">{error}</p>
        </Card>
      )}

      {!loading && events.length === 0 && (
        <Card className="text-center py-12 space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
            <CalendarDays className="w-7 h-7 text-primary" />
          </div>
          <h2 className="text-xl font-semibold text-text-primary">No events found</h2>
          <p className="text-text-secondary">Create your first event to see it here.</p>
          <div className="flex justify-center">
            <Link to="/create-event">
              <Button>Create Event</Button>
            </Link>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-6">
        {events.map((event) => (
          <Card key={event.id} hover className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold text-text-primary">{event.name}</h2>
                <Tag variant="primary">{event.code}</Tag>
              </div>
              <p className="text-text-secondary">
                {event.description || 'No description available for this event yet.'}
              </p>
            </div>

            <div className="flex items-center gap-3 text-sm text-text-secondary">
              <CalendarDays className="w-4 h-4" />
              <span>{event.createdAt ? new Date(event.createdAt).toLocaleString() : 'Recently created'}</span>
            </div>

            <div className="flex gap-3">
              <Link
                to={`/events/${event.id}`}
                className="flex-1"
                onClick={() => setCurrentEvent(event)}
              >
                <Button className="w-full">
                  <Ticket className="w-4 h-4" />
                  Open Dashboard
                </Button>
              </Link>

              <Link
                to={`/join?code=${event.code}`}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-border text-text-primary hover:border-primary/30 hover:text-primary transition-colors"
              >
                Join
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
