import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import Tag, { ConfidenceBadge } from '../components/Tag'
import EmptyState from '../components/EmptyState'
import { useEvent } from '../context/EventContext'
import { mockQuestions } from '../data/mockData'

export default function AskQuestion() {
  const { addQuestion } = useEvent()
  const [question, setQuestion] = useState('')
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!question.trim()) return

    setError('')
    setLoading(true)

    try {
      const newQuestion = await addQuestion(question)
      setQuestions((prev) => [newQuestion, ...prev])
      setQuestion('')
    } catch (err) {
      setError(err.message || 'Unable to submit question')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-text-primary">Ask Question</h1>
        <p className="text-text-secondary mt-2">Get AI-powered answers from event knowledge</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            className="w-full min-h-[150px] p-4 rounded-lg bg-surface border border-border text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none text-lg"
            placeholder="What would you like to ask?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />

          <Button type="submit" disabled={!question.trim()} loading={loading} className="w-full shadow-sm" size="lg">
            <MessageCircle className="w-5 h-5" />
            Ask Question
          </Button>
        </form>
      </Card>

      {error && (
        <p className="text-sm text-error">{error}</p>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-text-primary">My Questions</h2>
        
        {(questions.length === 0 && mockQuestions.length === 0) ? (
          <EmptyState type="questions" />
        ) : (
          <div className="space-y-4">
            {(questions.length > 0 ? questions : mockQuestions).map((q, index) => (
              <Link key={q.id} to={`/questions/${q.id}`}>
                <Card hover className="space-y-3 animate-fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                  <p className="text-lg font-medium text-text-primary">{q.text}</p>
                  <div className="flex items-center gap-3">
                    {q.status === 'answered' ? (
                      <>
                        <Tag variant="success">AI Answer Available</Tag>
                        <ConfidenceBadge score={q.answer.confidence} />
                      </>
                    ) : (
                      <Tag variant="warning">Pending</Tag>
                    )}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
