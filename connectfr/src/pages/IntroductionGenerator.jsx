import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Copy, RefreshCw, Check } from 'lucide-react'
import Card from '../components/Card'
import Button from '../components/Button'
import Tag from '../components/Tag'
import { useEvent } from '../context/EventContext'
import { mockMatches } from '../data/mockData'

export default function IntroductionGenerator() {
  const { matchId } = useParams()
  const { getMatchById } = useEvent()
  const match = getMatchById(matchId) || mockMatches.find(m => m.id === matchId)
  const [copied, setCopied] = useState(false)
  const [regenerating, setRegenerating] = useState(false)

  const handleCopy = () => {
    if (match?.introduction) {
      navigator.clipboard.writeText(match.introduction)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleRegenerate = () => {
    setRegenerating(true)
    setTimeout(() => {
      setRegenerating(false)
    }, 1500)
  }

  if (!match) {
    return (
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-text-primary">Introduction</h1>
        <Card className="text-center mt-6">
          <p className="text-text-secondary">Match not found</p>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-text-primary">Introduction</h1>
        <p className="text-text-secondary mt-2">Generated networking message</p>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-xl text-text-primary">{match.matchedUser.name}</h2>
            <p className="text-text-secondary capitalize text-lg">{match.matchedUser.role}</p>
          </div>
          <Tag variant="success" className="text-base px-4 py-2">{match.score}% match</Tag>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-lg font-medium text-text-secondary">Generated Message</h3>
        <div className="bg-elevated rounded-lg p-6">
          <p className="text-lg leading-relaxed whitespace-pre-wrap text-text-primary">
            {match.introduction}
          </p>
        </div>
      </Card>

      <div className="flex gap-4">
        <Button 
          variant="secondary" 
          onClick={handleCopy}
          className="flex-1"
          size="lg"
        >
          {copied ? (
            <>
              <Check className="w-5 h-5" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-5 h-5" />
              Copy
            </>
          )}
        </Button>
        <Button 
          variant="secondary" 
          onClick={handleRegenerate}
          loading={regenerating}
          className="flex-1"
          size="lg"
        >
          <RefreshCw className="w-5 h-5" />
          Regenerate
        </Button>
      </div>
    </div>
  )
}
