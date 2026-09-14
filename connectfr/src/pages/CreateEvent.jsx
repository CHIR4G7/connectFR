import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Check, Upload, FileText, Presentation, File, X } from 'lucide-react'
import Button from '../components/Button'
import Input, { Textarea } from '../components/Input'
import Card from '../components/Card'
import QRCode from '../components/QRCode'
import Tag from '../components/Tag'
import { useEvent } from '../context/EventContext'

const ACCEPTED_TYPES = {
  pdf: { mime: 'application/pdf', extensions: '.pdf', icon: FileText, label: 'PDF' },
  doc: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', extensions: '.docx', icon: FileText, label: 'Word' },
  ppt: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', extensions: '.pptx', icon: Presentation, label: 'PowerPoint' },
}

export default function CreateEvent() {
  const navigate = useNavigate()
  const { createEvent, uploadEventContents } = useEvent()
  const [step, setStep] = useState(1)
  const [uploadStep, setUploadStep] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  })
  const [event, setEvent] = useState(null)
  const [files, setFiles] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadSuccess, setUploadSuccess] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const newEvent = await createEvent(formData.name, formData.description)
      setEvent(newEvent)
      setStep(2)
    } catch (err) {
      setError(err.message || 'Unable to create event')
    } finally {
      setSubmitting(false)
    }
  }

  const handleContinue = () => {
    setUploadStep(true)
  }

  const handleSkip = () => {
    navigate(`/events/${event.id}`)
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/events/${event.id}/details`)
  }

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files)
    const validFiles = selectedFiles.filter(file => {
      const ext = file.name.split('.').pop().toLowerCase()
      return ['pdf', 'docx', 'pptx'].includes(ext)
    })
    setFiles(prev => [...prev, ...validFiles.map(f => ({
      id: Date.now() + Math.random(),
      name: f.name,
      size: f.size,
      type: f.name.split('.').pop().toLowerCase()
    }))])
  }

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const getFileIcon = (type) => {
    const Icon = ACCEPTED_TYPES[type]?.icon || File
    return Icon
  }

  const handleUpload = async () => {
    if (files.length === 0) return
    setError('')
    setUploading(true)

    try {
      await uploadEventContents(event.id, files)
      setUploading(false)
      setUploadSuccess(true)
    } catch (err) {
      setError(err.message || 'Unable to upload event content')
      setUploading(false)
    }
  }

  const handleFinish = () => {
    navigate(`/events/${event.id}`)
  }

  const renderFileUpload = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Upload className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-text-primary">Upload Event Content</h2>
        <p className="text-text-secondary mt-2">Build your knowledge base with transcripts, slides, and documents</p>
      </div>

      <Card>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            {Object.entries(ACCEPTED_TYPES).map(([key, config]) => {
              const Icon = config.icon
              return (
                <div 
                  key={key}
                  className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Icon className="w-8 h-8 text-text-secondary mx-auto mb-2" />
                  <p className="text-sm font-medium text-text-primary">{config.label}</p>
                  <p className="text-xs text-text-secondary">{config.extensions}</p>
                </div>
              )
            })}
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.pptx"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </Card>

      {files.length > 0 && (
        <Card>
          <h3 className="font-semibold text-text-primary mb-4">Selected Files ({files.length})</h3>
          <div className="space-y-3">
            {files.map((file) => {
              const Icon = getFileIcon(file.type)
              return (
                <div key={file.id} className="flex items-center gap-4 p-3 bg-elevated rounded-lg">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text-primary truncate">{file.name}</p>
                    <p className="text-sm text-text-secondary">{formatFileSize(file.size)}</p>
                  </div>
                  <button
                    onClick={() => removeFile(file.id)}
                    className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center hover:bg-border transition-colors"
                  >
                    <X className="w-4 h-4 text-text-secondary" />
                  </button>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      <div className="flex gap-4">
        <Button variant="secondary" onClick={handleSkip} className="flex-1">
          Skip for Now
        </Button>
        <Button 
          onClick={handleUpload} 
          disabled={files.length === 0}
          loading={uploading}
          className="flex-1"
        >
          {uploading ? 'Processing...' : `Upload ${files.length > 0 ? `(${files.length})` : ''}`}
        </Button>
      </div>
    </div>
  )

  const renderUploadSuccess = () => (
    <div className="space-y-6 animate-fade-in">
      <Card className="text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto">
          <Check className="w-8 h-8 text-success" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Content Uploaded!</h2>
          <p className="text-text-secondary mt-2">Your event knowledge base is ready</p>
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-text-primary mb-4">Topics Extracted</h3>
        <div className="flex flex-wrap gap-2">
          <Tag variant="primary">Healthcare AI</Tag>
          <Tag variant="secondary">Medical Imaging</Tag>
          <Tag variant="success">AI Agents</Tag>
          <Tag variant="warning">Drug Discovery</Tag>
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-text-primary mb-3">Files Processed</h3>
        <div className="space-y-2">
          {files.map((file) => (
            <div key={file.id} className="flex items-center gap-3 text-sm">
              <Check className="w-4 h-4 text-success" />
              <span className="text-text-secondary">{file.name}</span>
            </div>
          ))}
        </div>
      </Card>

      <Button onClick={handleFinish} className="w-full shadow-md">
        Continue to Dashboard
        <ArrowRight className="w-4 h-4" />
      </Button>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto">
      {!uploadStep && step === 1 && (
        <>
          <h1 className="text-3xl font-bold text-text-primary mb-8">Create Event</h1>
          <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
            <Card>
              <div className="space-y-6">
                <Input
                  label="Event Name"
                  placeholder="AI Healthcare Summit 2024"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
                
                <Textarea
                  label="Event Description"
                  placeholder="Describe your event..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>
            </Card>

            {error && (
              <p className="text-sm text-error">{error}</p>
            )}

            <Button type="submit" className="w-full shadow-md" loading={submitting}>
              Create Event
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        </>
      )}

      {!uploadStep && step === 2 && event && (
        <div className="space-y-6 animate-fade-in">
          <Card className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8 text-success" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-text-primary">Event Created!</h2>
              <p className="text-text-secondary mt-2">Share this code with attendees</p>
            </div>
          </Card>

          <Card className="text-center space-y-4">
            <p className="text-sm text-text-secondary">Event Code</p>
            <p className="text-5xl font-mono font-bold tracking-wider text-primary">
              {event.code}
            </p>
          </Card>

          <div className="flex justify-center">
            <QRCode value={`${window.location.origin}/events/${event.id}/details`} size={240} />
          </div>

          <div className="flex gap-4">
            <Button variant="secondary" onClick={handleCopyLink} className="flex-1">
              Copy Event Link
            </Button>
            <Button onClick={handleContinue} className="flex-1 shadow-md">
              Continue
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          {error && (
            <p className="text-sm text-error">{error}</p>
          )}
        </div>
      )}

      {uploadStep && !uploadSuccess && renderFileUpload()}
      {uploadStep && uploadSuccess && renderUploadSuccess()}
    </div>
  )
}
