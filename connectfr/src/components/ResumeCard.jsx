import { useEffect, useRef, useState } from 'react'
import { FileText, Loader2, Trash2, UploadCloud } from 'lucide-react'
import Card from './Card'
import Button from './Button'
import Tag from './Tag'
import { useAuth } from '../context/AuthContext'
import { deleteResume, getLatestResume, uploadResume } from '../lib/resumes'

const MAX_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

const statusVariant = {
  pending: 'default',
  processing: 'warning',
  completed: 'success',
  failed: 'error',
}

const statusLabel = {
  pending: 'Uploaded',
  processing: 'Processing',
  completed: 'Processed',
  failed: 'Failed',
}

/**
 * Self-contained resume upload card: reads the signed-in user straight off
 * useAuth() rather than the page's own state, so it works regardless of
 * whatever data source the rest of that page happens to be using.
 *
 * Storage-only for now — extraction_status will sit at 'pending' forever
 * until a backend job actually parses resumes (see
 * supabase/schema/0002_profile_matchmaking/03_resumes.sql).
 */
export default function ResumeCard() {
  const { user } = useAuth()
  const fileInputRef = useRef(null)
  const [resume, setResume] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function load() {
      if (!user?.id) {
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const data = await getLatestResume(user.id)
        if (isMounted) setResume(data)
      } catch (err) {
        if (isMounted) setError(err.message || 'Unable to load resume')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [user?.id])

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !user?.id) return

    setError('')

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please upload a PDF, DOC, or DOCX file.')
      return
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('File is too large — 5MB max.')
      return
    }

    setBusy(true)
    try {
      if (resume) {
        await deleteResume(resume)
      }
      const uploaded = await uploadResume(user.id, file)
      setResume(uploaded)
    } catch (err) {
      setError(err.message || 'Unable to upload resume')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!resume) return
    setBusy(true)
    setError('')
    try {
      await deleteResume(resume)
      setResume(null)
    } catch (err) {
      setError(err.message || 'Unable to delete resume')
    } finally {
      setBusy(false)
    }
  }

  if (!user?.id) return null

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-medium text-text-secondary">Resume</h2>
          <p className="text-sm text-text-secondary/80 mt-0.5">
            Stored securely — used for matchmaking once parsing is live.
          </p>
        </div>
        {loading && <Loader2 className="w-5 h-5 text-text-secondary animate-spin" />}
      </div>

      {error && <p className="text-sm text-error">{error}</p>}

      {!loading && resume && (
        <div className="flex items-center gap-4 p-4 rounded-xl bg-elevated">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-text-primary truncate">{resume.file_name}</p>
            <p className="text-sm text-text-secondary">
              Uploaded {new Date(resume.created_at).toLocaleDateString()}
            </p>
          </div>
          <Tag variant={statusVariant[resume.extraction_status] || 'default'}>
            {statusLabel[resume.extraction_status] || resume.extraction_status}
          </Tag>
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            className="p-2 rounded-lg text-text-secondary hover:text-error hover:bg-error/10 transition-colors disabled:opacity-50"
            aria-label="Delete resume"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {!loading && !resume && (
        <p className="text-sm text-text-secondary">No resume uploaded yet.</p>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx"
        className="hidden"
        onChange={handleFileChange}
      />
      <Button
        type="button"
        variant="secondary"
        size="md"
        loading={busy}
        onClick={() => fileInputRef.current?.click()}
      >
        <UploadCloud className="w-4 h-4" />
        {resume ? 'Replace Resume' : 'Upload Resume'}
      </Button>
    </Card>
  )
}
