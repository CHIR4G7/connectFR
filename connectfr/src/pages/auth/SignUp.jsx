import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Mail, UserPlus } from 'lucide-react'
import Button from '../../components/Button'
import Input, { Textarea, Select } from '../../components/Input'
import Card from '../../components/Card'
import { useAuth } from '../../context/AuthContext'

const roleOptions = [
  { value: 'student', label: 'Student / Attendee' },
  { value: 'speaker', label: 'Speaker' },
]

export default function SignUp() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'student',
    interests: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null) // { needsEmailConfirmation, role }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    setLoading(true)

    try {
      const { needsEmailConfirmation } = await signUp(formData)

      if (needsEmailConfirmation) {
        setResult({ needsEmailConfirmation: true, role: formData.role })
      } else {
        navigate('/events', { replace: true })
      }
    } catch (err) {
      setError(err.message || 'Unable to create account')
    } finally {
      setLoading(false)
    }
  }

  if (result?.needsEmailConfirmation) {
    return (
      <div className="max-w-md mx-auto text-center">
        <Card className="space-y-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <Mail className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-text-primary">Check your email</h2>
            <p className="text-text-secondary mt-2">
              We sent a confirmation link to <strong>{formData.email}</strong>. Click it to
              activate your account, then sign in.
            </p>
          </div>
          {result.role === 'speaker' && (
            <p className="text-sm text-text-secondary bg-elevated rounded-lg p-3">
              Speaker accounts also need admin approval before you can upload content —
              you'll be notified once that's done.
            </p>
          )}
          <Link to="/login">
            <Button className="w-full shadow-md">Go to Sign In</Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <UserPlus className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-3xl font-bold text-text-primary">Create your account</h1>
        <p className="text-text-secondary mt-2">Join EventIQ as a student or speaker</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            label="Full Name"
            placeholder="Alex Chen"
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            required
            autoComplete="name"
          />

          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
            autoComplete="email"
          />

          <Input
            label="Password"
            type="password"
            placeholder="At least 6 characters"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
            autoComplete="new-password"
          />

          <Select
            label="I am a..."
            options={roleOptions}
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            required
          />
          {formData.role === 'speaker' && (
            <p className="text-sm text-text-secondary -mt-3">
              Speaker accounts need admin approval before you can upload content.
            </p>
          )}

          <Textarea
            label="Interests (optional)"
            placeholder="Healthcare AI, AI Agents, Startups"
            value={formData.interests}
            onChange={(e) => setFormData({ ...formData, interests: e.target.value })}
          />

          {error && <p className="text-sm text-error">{error}</p>}

          <Button type="submit" className="w-full shadow-md" loading={loading}>
            Create Account
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>
      </Card>

      <p className="text-center text-text-secondary mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-primary font-medium">
          Sign in
        </Link>
      </p>
    </div>
  )
}
