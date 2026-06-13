import { Link } from 'react-router-dom'
import { CalendarDays, Users, Zap } from 'lucide-react'
import Button from '../components/Button'

export default function LandingPage() {
  return (
    <div className="min-h-[calc(100vh-200px)] flex flex-col justify-center">
      <div className="max-w-4xl mx-auto w-full">
        <div className="text-center space-y-8 animate-fade-in">
          <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-primary/10 text-primary text-base font-medium mb-6">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <span className="text-white text-xs font-bold">in</span>
            </div>
            AI Powered Event Intelligence
          </div>
          
          <h1 className="text-6xl font-bold tracking-tight text-text-primary">
            Turn Event Knowledge Into
            <br />
            <span className="text-primary">Meaningful Connections</span>
          </h1>
          
          <p className="text-xl text-text-secondary max-w-2xl mx-auto">
            Connect attendees, answer questions and unlock insights from every event.
          </p>
        </div>

        <div className="mt-16 flex justify-center gap-4 animate-fade-in stagger-1">
          <Link to="/create-event" className="inline-block">
            <Button size="lg" className="px-12 shadow-lg">
              <Zap className="w-5 h-5" />
              Create Event
            </Button>
          </Link>
          
          <Link to="/join" className="inline-block">
            <Button variant="secondary" size="lg" className="px-12">
              <Users className="w-5 h-5" />
              Join Event
            </Button>
          </Link>

          <Link to="/events" className="inline-block">
            <Button variant="secondary" size="lg" className="px-12">
              <CalendarDays className="w-5 h-5" />
              View Events
            </Button>
          </Link>
        </div>

        <div className="mt-20 flex justify-center gap-16 animate-fade-in stagger-2">
          <div className="text-center space-y-2">
            <p className="text-4xl font-bold text-primary">AI</p>
            <p className="text-base text-text-secondary">Powered Answers</p>
          </div>
          <div className="text-center space-y-2">
            <p className="text-4xl font-bold text-primary">3 min</p>
            <p className="text-base text-text-secondary">Quick Onboard</p>
          </div>
          <div className="text-center space-y-2">
            <p className="text-4xl font-bold text-primary">Real-time</p>
            <p className="text-base text-text-secondary">Insights</p>
          </div>
        </div>

        <div className="mt-16 animate-fade-in stagger-2">
          <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
            <div className="flex items-center justify-between gap-6">
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold text-text-primary">Live Events From The Database</h2>
                <p className="text-base text-text-secondary max-w-2xl">
                  Browse all created events, open their dashboards, or jump straight into the join flow.
                </p>
              </div>

              <Link to="/events">
                <Button>
                  <CalendarDays className="w-5 h-5" />
                  Browse Events
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
