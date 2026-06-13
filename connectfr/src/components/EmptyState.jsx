import { FileQuestion, Users, Brain, Link2 } from 'lucide-react'

const icons = {
  attendees: Users,
  questions: FileQuestion,
  matches: Link2,
  content: Brain,
}

const messages = {
  attendees: 'No attendees have joined yet.',
  questions: 'No questions submitted yet.',
  matches: 'Generate matches to discover connections.',
  content: 'Upload content to build your event knowledge base.',
}

export default function EmptyState({ type = 'questions', title, description }) {
  const Icon = icons[type] || FileQuestion
  const defaultMessage = messages[type] || 'Nothing here yet.'

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-16 h-16 rounded-2xl bg-elevated flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-text-secondary" />
      </div>
      <h3 className="text-lg font-semibold text-text-primary mb-2">
        {title || 'Nothing here'}
      </h3>
      <p className="text-text-secondary max-w-xs">
        {description || defaultMessage}
      </p>
    </div>
  )
}
