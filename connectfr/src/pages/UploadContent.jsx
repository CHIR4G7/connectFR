import { useState } from 'react'
import { FileText, Presentation, Mic, FilePen, Upload, Check } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import Tag from '../components/Tag'

const uploadOptions = [
  { id: 'transcript', icon: FileText, label: 'Upload Transcript', formats: 'PDF, TXT, DOCX' },
  { id: 'ppt', icon: Presentation, label: 'Upload PPT', formats: 'PPT, PPTX' },
  { id: 'audio', icon: Mic, label: 'Upload Audio', formats: 'MP3, WAV, M4A' },
  { id: 'summary', icon: FilePen, label: 'Paste Summary', formats: 'Text input' },
]

export default function UploadContent() {
  const [selected, setSelected] = useState(null)
  const [processing, setProcessing] = useState(false)
  const [done, setDone] = useState(false)
  const [summary, setSummary] = useState('')

  const handleUpload = () => {
    if (!selected) return
    setProcessing(true)
    setTimeout(() => {
      setProcessing(false)
      setDone(true)
    }, 2000)
  }

  const handleReset = () => {
    setSelected(null)
    setDone(false)
    setSummary('')
  }

  if (done) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
        <Card className="text-center space-y-4">
          <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto">
            <Check className="w-10 h-10 text-success" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-text-primary">Knowledge Base Ready</h2>
            <p className="text-text-secondary mt-2">Topics extracted from your content</p>
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-medium text-text-secondary mb-4">Topics Extracted</h3>
          <div className="flex flex-wrap gap-3">
            <Tag variant="primary" className="text-base px-4 py-2">Healthcare AI</Tag>
            <Tag variant="secondary" className="text-base px-4 py-2">Medical Imaging</Tag>
            <Tag variant="success" className="text-base px-4 py-2">AI Agents</Tag>
            <Tag variant="warning" className="text-base px-4 py-2">Drug Discovery</Tag>
          </div>
        </Card>

        <Button variant="secondary" onClick={handleReset} className="w-full">
          Upload More Content
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-text-primary">Upload Event Content</h2>
      
      <div className="grid grid-cols-4 gap-4">
        {uploadOptions.map((option) => {
          const Icon = option.icon
          const isSelected = selected === option.id
          return (
            <Card 
              key={option.id}
              hover
              onClick={() => setSelected(option.id)}
              className={`
                text-center p-6 cursor-pointer transition-all
                ${isSelected ? 'border-primary bg-primary/5' : ''}
              `}
            >
              <div className={`w-14 h-14 rounded-xl mx-auto mb-4 flex items-center justify-center ${
                isSelected ? 'bg-primary/10' : 'bg-elevated'
              }`}>
                <Icon className={`w-7 h-7 ${isSelected ? 'text-primary' : 'text-text-secondary'}`} />
              </div>
              <h3 className="font-medium text-text-primary">{option.label}</h3>
              <p className="text-sm text-text-secondary mt-1">{option.formats}</p>
            </Card>
          )
        })}
      </div>

      {selected === 'summary' && (
        <textarea
          className="w-full min-h-[200px] p-4 rounded-lg bg-surface border border-border text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none text-base"
          placeholder="Paste your event summary here..."
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      )}

      <Button 
        onClick={handleUpload} 
        disabled={!selected || (selected === 'summary' && !summary)}
        loading={processing}
        className="w-full shadow-sm"
        size="lg"
      >
        {processing ? (
          <>Processing...</>
        ) : (
          <>
            <Upload className="w-5 h-5" />
            Upload & Process
          </>
        )}
      </Button>
    </div>
  )
}
