import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Users, FileQuestion, Link2, Brain, TrendingUp } from 'lucide-react'
import Card from '../components/Card'
import StatsCard from '../components/StatsCard'
import Tag from '../components/Tag'
import Button from '../components/Button'
import { useEvent } from '../context/EventContext'
import { mockEvent, mockInsights } from '../data/mockData'

export default function EventInsights() {
  const { eventId } = useParams()
  const { currentEvent } = useEvent()
  const event = currentEvent || { ...mockEvent, id: eventId }
  const insights = mockInsights

  const maxTopic = Math.max(...insights.mostAskedTopics.map(t => t.count))

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center gap-6">
        <Link to={`/events/${eventId}`}>
          <Button variant="ghost" size="lg">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-text-primary">Event Insights</h1>
          <p className="text-text-secondary mt-1">{event.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatsCard icon={Users} value={event.stats.attendees} label="Attendees" color="primary" />
        <StatsCard icon={FileQuestion} value={event.stats.questions} label="Questions" color="secondary" />
        <StatsCard icon={Link2} value={event.stats.matches} label="Matches" color="success" />
        <StatsCard icon={Brain} value={event.stats.aiAnswers} label="AI Answers" color="warning" />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <Card className="space-y-5">
          <h2 className="text-xl font-semibold text-text-primary">Audience Breakdown</h2>
          <div className="space-y-4">
            {insights.attendeeBreakdown.map((item) => (
              <div key={item.label} className="flex items-center gap-4">
                <div className="w-28 text-base text-text-secondary">{item.label}</div>
                <div className="flex-1 h-8 bg-elevated rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${item.value}%`,
                      backgroundColor: item.color 
                    }}
                  />
                </div>
                <div className="w-12 text-base text-right font-medium text-text-primary">{item.value}%</div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-5">
          <h2 className="text-xl font-semibold text-text-primary">Most Asked Topics</h2>
          <div className="space-y-4">
            {insights.mostAskedTopics.map((topic, index) => (
              <div key={topic.label} className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-text-primary">{topic.label}</span>
                    <span className="text-text-secondary">{topic.count}</span>
                  </div>
                  <div className="h-3 bg-elevated rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${(topic.count / maxTopic) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="space-y-5">
        <h2 className="text-xl font-semibold text-text-primary">Top Interests</h2>
        <div className="flex flex-wrap gap-3">
          {insights.topInterests.map((item) => (
            <Tag 
              key={item.label} 
              variant="primary"
              className="text-lg px-5 py-2.5"
            >
              {item.label}
              <span className="ml-2 opacity-60">({item.count})</span>
            </Tag>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center gap-3">
          <TrendingUp className="w-6 h-6 text-success" />
          <h2 className="text-xl font-semibold text-text-primary">Engagement Summary</h2>
        </div>
        <p className="text-lg text-text-secondary leading-relaxed">
          {insights.engagementSummary}
        </p>
      </Card>
    </div>
  )
}
