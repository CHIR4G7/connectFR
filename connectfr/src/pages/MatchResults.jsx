import { Link } from 'react-router-dom'
import { Sparkles, ChevronRight } from 'lucide-react'
import Card from '../components/Card'
import Tag, { ConfidenceBadge } from '../components/Tag'
import Button from '../components/Button'
import EmptyState from '../components/EmptyState'
import { useEvent } from '../context/EventContext'
import { mockMatches } from '../data/mockData'

export default function MatchResults() {
  const { matches, generateMatches } = useEvent()
  const displayMatches = matches.length > 0 ? matches : mockMatches

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-text-primary">Your Best Matches</h1>
        <p className="text-text-secondary mt-2">AI-generated connection recommendations</p>
      </div>

      {displayMatches.length === 0 ? (
        <Card className="text-center space-y-6 py-12">
          <EmptyState type="matches" />
          <Button onClick={generateMatches} size="lg">
            <Sparkles className="w-5 h-5" />
            Generate Matches
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-6">
          {displayMatches.map((match, index) => (
            <Link key={match.id} to={`/introduction/${match.id}`}>
              <Card 
                hover 
                className="space-y-5 p-6 animate-fade-in" 
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-bold text-xl text-text-primary">{match.matchedUser.name}</h3>
                    <p className="text-text-secondary capitalize text-lg">{match.matchedUser.role}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-4xl font-bold text-primary">{match.score}%</div>
                    <ConfidenceBadge score={match.score} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {match.matchedUser.interests.map((interest) => (
                    <Tag key={interest} variant="default" className="text-base px-3 py-1">{interest}</Tag>
                  ))}
                </div>

                <p className="text-base text-text-secondary">{match.reason}</p>

                <Button variant="secondary" className="w-full">
                  Generate Introduction
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
