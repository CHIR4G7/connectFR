import { Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import LandingPage from '../pages/LandingPage'

/**
 * `/` is the marketing landing page for signed-out visitors. For a
 * signed-in student it redirects straight to /events instead — that's
 * their actual home (all upcoming events, with search), not a hero page
 * they've already seen.
 */
export default function HomeRoute() {
  const { isAuthenticated, initializing } = useAuth()

  if (initializing) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    )
  }

  return isAuthenticated ? <Navigate to="/events" replace /> : <LandingPage />
}
