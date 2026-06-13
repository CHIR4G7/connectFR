import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, FileText, Presentation, AlignLeft } from 'lucide-react'
import Card from '../components/Card'
import Tag, { ConfidenceBadge } from '../components/Tag'
import Button from '../components/Button'
import { useEvent } from '../context/EventContext'
import { mockQuestions } from '../data/mockData'

export default function SpeakerAssistant() {
  const { questionId } = useParams()
  const { getQuestionById } = useEvent()
  const [question, setQuestion] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function loadQuestion() {
      setLoading(true)
      const fetchedQuestion = await getQuestionById(questionId)

      if (isMounted) {
        setQuestion(fetchedQuestion || mockQuestions.find((q) => q.id === questionId) || null)
        setLoading(false)
      }
    }

    loadQuestion()

    return () => {
      isMounted = false
    }
  }, [getQuestionById, questionId])

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto">
        <Card className="text-center mt-6">
          <p className="text-text-secondary">Loading question...</p>
        </Card>
      </div>
    )
  }

  if (!question) {
    return (
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-text-primary">Question</h1>
        <Card className="text-center mt-6">
          <p className="text-text-secondary">Question not found</p>
        </Card>
      </div>
    )
  }

  const sources = question.answer?.sources || []

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/events/1/questions">
        <Button variant="ghost" size="lg">
          <ArrowLeft className="w-5 h-5" />
          Back to Questions
        </Button>
      </Link>

      <div>
        <h1 className="text-3xl font-bold text-text-primary">AI Answer</h1>
        <p className="text-text-secondary mt-2">Powered by event knowledge base</p>
      </div>

      <Card className="space-y-4">
        <h3 className="text-lg font-medium text-text-secondary">Question</h3>
        <p className="text-xl font-medium text-text-primary">{question.text}</p>
      </Card>

      {question.answer && (
        <>
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-text-secondary">AI Generated Answer</h3>
              <ConfidenceBadge score={question.answer.confidence} />
            </div>
            <p className="text-lg leading-relaxed whitespace-pre-wrap text-text-primary">
              {question.answer.text}
            </p>
          </Card>

          <Card className="space-y-4">
            <h3 className="text-lg font-medium text-text-secondary">Sources</h3>
            <div className="flex flex-wrap gap-3">
              {sources.includes('Transcript') && (
                <Tag variant="primary" className="text-base px-4 py-2">
                  <FileText className="w-4 h-4 mr-2" />
                  Transcript
                </Tag>
              )}
              {sources.includes('Summary') && (
                <Tag variant="secondary" className="text-base px-4 py-2">
                  <AlignLeft className="w-4 h-4 mr-2" />
                  Summary
                </Tag>
              )}
              {sources.includes('Slides') && (
                <Tag variant="success" className="text-base px-4 py-2">
                  <Presentation className="w-4 h-4 mr-2" />
                  Slides
                </Tag>
              )}
            </div>
          </Card>
        </>
      )}

      {!question.answer && (
        <Card className="text-center">
          <p className="text-text-secondary">Answer is being generated...</p>
        </Card>
      )}
    </div>
  )
}
