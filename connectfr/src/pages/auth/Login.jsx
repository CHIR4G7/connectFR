import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Button from '../../components/Button'
import Input from '../../components/Input'
import AuthShell from '../../components/AuthShell'
import GoogleSignInButton from '../../components/GoogleSignInButton'
import { useAuth } from '../../context/AuthContext'

export default function Login() {
  const { signIn, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const redirectTo = location.state?.from?.pathname || '/events'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await signIn(formData)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to sign in')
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

  return (
    <AuthShell
      eyebrow="Sign in"
      heading="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={
        <>
          Don't have an account?{' '}
          <Link to="/signup" className="text-primary font-medium">
            Sign up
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
          placeholder="••••••••"
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
          required
          autoComplete="current-password"
        />

        {error && <p className="text-sm text-error">{error}</p>}

        <Button type="submit" className="w-full" loading={loading}>
          Sign In
          <ArrowRight className="w-4 h-4" />
        </Button>
      </form>
    </AuthShell>
  )
}
