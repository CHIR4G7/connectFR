import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Copy, Users, FileQuestion, Link2, Brain, QrCode, TrendingUp, FileText } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import StatsCard from '../components/StatsCard'
import QRCode from '../components/QRCode'
import { useEvent } from '../context/EventContext'
import { mockEvent } from '../data/mockData'

export default function EventDashboard() {
  const { eventId } = useParams()
  const { currentEvent } = useEvent()
  const event = currentEvent || { ...mockEvent, id: eventId }
  const [showQR, setShowQR] = useState(false)

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/events/${event.id}/details`)
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-2 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-text-primary">{event.name}</h1>
              <p className="text-text-secondary mt-2 text-lg">{event.description}</p>
            </div>
            <button 
              onClick={() => setShowQR(!showQR)}
              className="w-12 h-12 rounded-lg bg-elevated flex items-center justify-center hover:bg-border transition-colors"
            >
              <QrCode className="w-6 h-6 text-text-secondary" />
            </button>
          </div>

          <div className="flex items-center gap-6 p-5 bg-elevated rounded-lg">
            <div>
              <p className="text-sm text-text-secondary">Event Code</p>
              <p className="text-3xl font-mono font-bold text-primary">{event.code}</p>
            </div>
            <Button variant="secondary" size="lg" onClick={handleCopyLink}>
              <Copy className="w-5 h-5" />
              Copy Link
            </Button>
          </div>

          {showQR && (
            <div className="flex justify-center pt-4 animate-fade-in">
              <QRCode value={`${window.location.origin}/events/${event.id}/details`} size={200} />
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-sm font-medium text-text-secondary mb-4">Quick Stats</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xl font-bold text-text-primary">{event.stats.attendees}</p>
                <p className="text-sm text-text-secondary">Attendees</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center">
                <FileQuestion className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-xl font-bold text-text-primary">{event.stats.questions}</p>
                <p className="text-sm text-text-secondary">Questions</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <Link2 className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-xl font-bold text-text-primary">{event.stats.matches}</p>
                <p className="text-sm text-text-secondary">Matches</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <StatsCard icon={Users} value={event.stats.attendees} label="Attendees" color="primary" />
        <StatsCard icon={FileQuestion} value={event.stats.questions} label="Questions" color="secondary" />
        <StatsCard icon={Link2} value={event.stats.matches} label="Matches" color="success" />
        <StatsCard icon={Brain} value={event.stats.aiAnswers} label="AI Answers" color="warning" />
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-text-primary">Manage Event</h2>
        
        <div className="grid grid-cols-2 gap-4">
          <Link to={`/events/${event.id}/insights`}>
            <Card hover className="flex items-center gap-5 p-6">
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                <TrendingUp className="w-7 h-7 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg text-text-primary">Event Insights</h3>
                <p className="text-sm text-text-secondary">View audience intelligence</p>
              </div>
            </Card>
          </Link>

          <Link to={`/events/${event.id}/documents`}>
            <Card hover className="flex items-center gap-5 p-6">
              <div className="w-14 h-14 rounded-xl bg-secondary/10 flex items-center justify-center">
                <FileText className="w-7 h-7 text-secondary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg text-text-primary">Event Info</h3>
                <p className="text-sm text-text-secondary">View all event documents</p>
              </div>
            </Card>
          </Link>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-text-primary">Event Topics</h2>
        <Card>
          <div className="flex flex-wrap gap-3">
            {event.topics.map((topic) => (
              <span key={topic} className="px-4 py-2 rounded-full bg-primary/10 text-primary font-medium">
                {topic}
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
