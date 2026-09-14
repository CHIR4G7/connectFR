import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Briefcase, GraduationCap, Mail, Mic2 } from 'lucide-react'
import Button from '../../components/Button'
import Input from '../../components/Input'
import TagInput from '../../components/TagInput'
import SegmentedSelect from '../../components/SegmentedSelect'
import Card from '../../components/Card'
import AuthShell from '../../components/AuthShell'
import GoogleSignInButton from '../../components/GoogleSignInButton'
import { useAuth } from '../../context/AuthContext'

const roleOptions = [
  { value: 'student', label: 'Student / Attendee', icon: GraduationCap },
  { value: 'speaker', label: 'Speaker', icon: Mic2 },
]

const attendeeTypeOptions = [
  { value: 'student', label: 'Student', icon: GraduationCap },
  { value: 'professional', label: 'Working Professional', icon: Briefcase },
]

export default function SignUp() {
  const { signUp, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'student',
    attendeeType: 'student',
    college: '',
    company: '',
    yearsOfExperience: '',
    interests: [],
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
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
      const { needsEmailConfirmation } = await signUp({
        ...formData,
        attendeeType: formData.role === 'student' ? formData.attendeeType : null,
        college: formData.role === 'student' && formData.attendeeType === 'student' ? formData.college : null,
        company: formData.role === 'student' && formData.attendeeType === 'professional' ? formData.company : null,
        yearsOfExperience:
          formData.role === 'student' && formData.attendeeType === 'professional' && formData.yearsOfExperience
            ? Number(formData.yearsOfExperience)
            : null,
      })

      if (needsEmailConfirmation) {
        setResult({ needsEmailConfirmation: true, role: formData.role })
      } else {
        // Straight to profile completion once, right after signup — from
        // here on it's reachable only via the account dropdown ("My
        // Profile"), not the main nav.
        navigate('/profile/complete', { replace: true })
      }
    } catch (err) {
      setError(err.message || 'Unable to create account')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError('')
    setGoogleLoading(true)
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(err.message || 'Unable to continue with Google')
      setGoogleLoading(false)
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
            <Button className="w-full">Go to Sign In</Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <AuthShell
      showBrandPanel={false}
      eyebrow="Create account"
      heading="Join EventIQ"
      subtitle="Set up your account as a student or speaker."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-medium">
            Sign in
          </Link>
        </>
      }
    >
      <GoogleSignInButton onClick={handleGoogleSignIn} loading={googleLoading} />

      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 border-t border-border" />
        <span className="text-sm text-text-secondary">OR</span>
        <div className="flex-1 border-t border-border" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <SegmentedSelect
          label="I am a..."
          options={roleOptions}
          value={formData.role}
          onChange={(role) => setFormData({ ...formData, role })}
          helperText={
            formData.role === 'speaker'
              ? 'Speaker accounts need admin approval before you can upload content.'
              : undefined
          }
        />

        {formData.role === 'student' && (
          <SegmentedSelect
            label="Which best describes you?"
            options={attendeeTypeOptions}
            value={formData.attendeeType}
            onChange={(attendeeType) => setFormData({ ...formData, attendeeType })}
            helperText="Helps us match you with the right people at events — totally optional."
          />
        )}

        <Input
          label="Full Name"
          placeholder="Alex Chen"
          value={formData.fullName}
          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
          required
          autoComplete="name"
        />

        {formData.role === 'student' && formData.attendeeType === 'student' && (
          <Input
            label="College (optional)"
            placeholder="Indian Institute of Technology, Delhi"
            value={formData.college}
            onChange={(e) => setFormData({ ...formData, college: e.target.value })}
          />
        )}

        {formData.role === 'student' && formData.attendeeType === 'professional' && (
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Company (optional)"
              placeholder="Acme Inc."
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
            />
            <Input
              label="Years of Experience (optional)"
              type="number"
              min="0"
              max="60"
              placeholder="3"
              value={formData.yearsOfExperience}
              onChange={(e) => setFormData({ ...formData, yearsOfExperience: e.target.value })}
            />
          </div>
        )}

        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          required
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
        />

        <Input
          label="Password"
          type="password"
          placeholder="At least 6 characters"
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          required
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
        />

        <TagInput
          label="Interests (optional)"
          placeholder="Type an interest and press Enter — e.g. Healthcare AI"
          value={formData.interests}
          onChange={(interests) => setFormData({ ...formData, interests })}
        />

        {error && <p className="text-sm text-error">{error}</p>}

        <Button type="submit" className="w-full" loading={loading}>
          Create Account
          <ArrowRight className="w-4 h-4" />
        </Button>
      </form>
    </AuthShell>
  )
}
