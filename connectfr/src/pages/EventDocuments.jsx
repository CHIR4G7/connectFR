import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, CheckCircle2, Clock, Database, File, FileQuestion, FileText, Presentation } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import Tag from '../components/Tag'
import { useEvent } from '../context/EventContext'
import { mockEvent } from '../data/mockData'

const contentTypeConfig = {
  TRANSCRIPT: {
    label: 'Transcript',
    icon: FileText,
    variant: 'primary'
  },
  PPT: {
    label: 'Slides',
    icon: Presentation,
    variant: 'secondary'
  },
  SUMMARY: {
    label: 'Document',
    icon: File,
    variant: 'success'
  }
}

function formatDate(value) {
  if (!value) return 'Recently uploaded'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently uploaded'

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

function getDocumentConfig(contentType) {
  return contentTypeConfig[contentType] ?? contentTypeConfig.SUMMARY
}

export default function EventDocuments() {
  const { eventId } = useParams()
  const { currentEvent, uploadEventDocument } = useEvent()
  const event = currentEvent || { ...mockEvent, id: eventId }
  const documents = event.content ?? []
  const processedCount = documents.filter((document) => document.status !== 'pending').length
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [uploadResult, setUploadResult] = useState(null)
  const fileInputRef = useRef(null)

  const handleFileSelection = async (eventTarget) => {
    const selectedFile = eventTarget.target.files?.[0]
    if (!selectedFile) return

    setUploadError('')
    setUploadResult(null)
    setUploading(true)

    try {
      const response = await uploadEventDocument({
        eventId: event.id,
        speakerId: '1',
        title: selectedFile.name,
        file: selectedFile
      })
      setUploadResult(response)
    } catch (error) {
      setUploadError(error.message || 'Unable to upload document')
    } finally {
      setUploading(false)
      eventTarget.target.value = ''
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center gap-6">
        <Link to={`/events/${eventId}`}>
          <Button variant="ghost" size="lg" aria-label="Back to event dashboard">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-text-primary">Event Info</h1>
          <p className="text-text-secondary mt-1">{event.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
            <Database className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold text-text-primary">{documents.length}</p>
            <p className="text-sm text-text-secondary">Documents</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-success/10 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 text-success" />
          </div>
          <div>
            <p className="text-2xl font-bold text-text-primary">{processedCount}</p>
            <p className="text-sm text-text-secondary">Processed</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-secondary/10 flex items-center justify-center">
            <Calendar className="w-6 h-6 text-secondary" />
          </div>
          <div>
            <p className="text-2xl font-bold text-text-primary">{event.topics?.length ?? 0}</p>
            <p className="text-sm text-text-secondary">Topics</p>
          </div>
        </Card>
      </div>

      <Card className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-text-primary">Ask Event Questions</h2>
          <p className="text-text-secondary mt-1">
            Open the Q&A screen to ask questions about this event and its uploaded documents.
          </p>
        </div>
        <Link to={`/events/${event.id}/questions`}>
          <Button size="md">
            <FileQuestion className="w-4 h-4" />
            Ask Questions
          </Button>
        </Link>
      </Card>

      <Card className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-text-primary">Event Documents</h2>
            <p className="text-text-secondary mt-1">Files used by the event knowledge base</p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.doc,.docx,.ppt,.pptx"
              onChange={handleFileSelection}
            />
            <Button
              variant="secondary"
              size="md"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              Add Documents
            </Button>
          </div>
        </div>

        {uploadError && (
          <div className="rounded-xl border border-error/20 bg-error/5 px-4 py-3 text-sm text-error">
            {uploadError}
          </div>
        )}

        {uploadResult && (
          <div className="rounded-xl border border-success/20 bg-success/5 px-4 py-4">
            <div className="flex items-center gap-2 text-success font-medium">
              <CheckCircle2 className="w-4 h-4" />
              Document uploaded successfully
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-text-secondary">
              <p>Document ID: <span className="text-text-primary">{uploadResult.documentId}</span></p>
              <p>File Name: <span className="text-text-primary">{uploadResult.fileName}</span></p>
              <p>Chunks: <span className="text-text-primary">{uploadResult.chunkCount}</span></p>
              <p>Status: <span className="text-text-primary">{uploadResult.status}</span></p>
              <p>Vector Collection: <span className="text-text-primary">{uploadResult.vectorCollection}</span></p>
              <p>Markdown Backup: <span className="text-text-primary break-all">{uploadResult.backupMarkdownPath}</span></p>
            </div>
          </div>
        )}

        {documents.length > 0 ? (
          <div className="divide-y divide-border">
            {documents.map((document) => {
              const config = getDocumentConfig(document.contentType)
              const Icon = config.icon
              const isPending = document.status === 'pending'

              return (
                <div key={document.id} className="py-4 first:pt-0 last:pb-0 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-elevated flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6 text-text-secondary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-text-primary truncate">{document.title}</h3>
                      <Tag variant={config.variant}>{config.label}</Tag>
                    </div>
                    <p className="text-sm text-text-secondary mt-1 truncate">{document.filePath}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-2 text-sm font-medium text-text-primary">
                      {isPending ? (
                        <Clock className="w-4 h-4 text-warning" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-success" />
                      )}
                      {isPending ? 'Pending' : 'Processed'}
                    </div>
                    <p className="text-sm text-text-secondary mt-1">{formatDate(document.uploadedAt)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="py-12 text-center">
            <FileText className="w-12 h-12 text-text-secondary mx-auto mb-4" />
            <h3 className="font-semibold text-text-primary">No documents uploaded yet</h3>
            <p className="text-text-secondary mt-2">Upload transcripts, slides, or documents to build the event knowledge base.</p>
          </div>
        )}
      </Card>

      <Card className="space-y-4">
        <h2 className="text-xl font-semibold text-text-primary">Event Topics</h2>
        <div className="flex flex-wrap gap-3">
          {(event.topics ?? []).map((topic) => (
            <span key={topic} className="px-4 py-2 rounded-full bg-primary/10 text-primary font-medium">
              {topic}
            </span>
          ))}
        </div>
      </Card>
    </div>
  )
}
