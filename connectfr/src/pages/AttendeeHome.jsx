import { useParams, Link } from 'react-router-dom'
import { MessageCircle, Users, Sparkles, ChevronRight, Brain } from 'lucide-react'
import Card from '../components/Card'
import Tag from '../components/Tag'
import { useEvent } from '../context/EventContext'
import { mockAvailableEvents, mockEvent, mockUser } from '../data/mockData'

export default function AttendeeHome() {
  const { eventId } = useParams()
  const { currentEvent, currentUser } = useEvent()
  const event = currentEvent || { ...mockEvent, id: eventId }
  const user = currentUser || mockUser
  const recommendedEvents = mockAvailableEvents
    .map((availableEvent) => {
      const overlap = availableEvent.topics.filter((topic) =>
        user.interests.some((interest) => interest.toLowerCase() === topic.toLowerCase())
      )

      return {
        ...availableEvent,
        overlap,
        score: overlap.length
      }
    })
    .filter((availableEvent) => availableEvent.score > 0)
    .sort((a, b) => b.score - a.score)

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-2 space-y-5">
          <div className="flex items-center gap-3 text-sm text-text-secondary">
            <span>{event.name}</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-primary">Home</span>
          </div>
          
          <div>
            <h1 className="text-3xl font-bold text-text-primary">Hello {user.name}</h1>
            <p className="text-text-secondary text-lg capitalize mt-1">{user.role}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-base text-text-secondary">Interested in</span>
            {user.interests.map((interest) => (
              <Tag key={interest} variant="primary" className="text-base px-3 py-1.5">{interest}</Tag>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-medium text-text-secondary mb-4">Quick Stats</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xl font-bold text-text-primary">3</p>
                <p className="text-sm text-text-secondary">Questions</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-xl font-bold text-text-primary">5</p>
                <p className="text-sm text-text-secondary">Matches</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Link to={`/events/${event.id}/questions`}>
          <Card hover className="flex items-center gap-5 p-6">
            <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
              <MessageCircle className="w-7 h-7 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg text-text-primary">Ask Question</h3>
              <p className="text-sm text-text-secondary">Get AI-powered answers</p>
            </div>
            <ChevronRight className="w-6 h-6 text-text-secondary" />
          </Card>
        </Link>

        <Link to="/matches">
          <Card hover className="flex items-center gap-5 p-6">
            <div className="w-14 h-14 rounded-xl bg-secondary/10 flex items-center justify-center">
              <Users className="w-7 h-7 text-secondary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg text-text-primary">View Matches</h3>
              <p className="text-sm text-text-secondary">Discover connections</p>
            </div>
            <ChevronRight className="w-6 h-6 text-text-secondary" />
          </Card>
        </Link>

        <Link to="/profile/complete">
          <Card hover className="flex items-center gap-5 p-6">
            <div className="w-14 h-14 rounded-xl bg-success/10 flex items-center justify-center">
              <Sparkles className="w-7 h-7 text-success" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg text-text-primary">My Profile</h3>
              <p className="text-sm text-text-secondary">Edit your details</p>
            </div>
            <ChevronRight className="w-6 h-6 text-text-secondary" />
          </Card>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-text-primary">Top Event Topics</h2>
          <Card>
            <div className="flex flex-wrap gap-3">
              {event.topics.map((topic) => (
                <Tag key={topic} variant="default" className="text-base px-4 py-2">{topic}</Tag>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-text-primary">Recent Questions</h2>
          <Card className="space-y-3">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-elevated flex items-center justify-center flex-shrink-0">
                <Brain className="w-5 h-5 text-text-secondary" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-text-primary">What are the latest advances in medical imaging AI?</p>
                <p className="text-sm text-success mt-2">AI Answer Available</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-text-primary">Available Events For You</h2>
        <div className="grid grid-cols-2 gap-6">
          {recommendedEvents.map((availableEvent) => (
            <Card key={availableEvent.id} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-lg font-semibold text-text-primary">{availableEvent.name}</h3>
                  <Tag variant="primary">{availableEvent.score} tag match</Tag>
                </div>
                <p className="text-sm text-text-secondary">{availableEvent.description}</p>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium text-text-primary">Demo Speaker</p>
                <p className="text-sm text-text-secondary">{availableEvent.speakerName}</p>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-text-primary">Matching Tags</p>
                <div className="flex flex-wrap gap-2">
                  {availableEvent.overlap.map((topic) => (
                    <Tag key={topic} variant="primary">{topic}</Tag>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-sm text-text-secondary">
                <span>Event Code: {availableEvent.code}</span>
                <Link to={`/events/${availableEvent.id}/details`} className="text-primary font-medium">
                  View Event
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
