import { Navigate, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

/**
 * Gate a route behind authentication, and optionally behind a role.
 *
 * <ProtectedRoute><CreateEvent /></ProtectedRoute>                 -> any signed-in user
 * <ProtectedRoute allowedRoles={['admin']}><CreateEvent /></ProtectedRoute>  -> admin only
 *
 * This is a client-side convenience (better UX than a page that just fails
 * every request) — the real enforcement is always the RLS policies in
 * supabase/schema, so there's no security issue if someone bypasses this.
 *
 * DEV-ONLY BYPASS: set VITE_SKIP_AUTH=true in connectfr/.env (gitignored,
 * local-only) to stop redirecting to /login while developing. `import.meta.env.DEV`
 * is false in a production build regardless of that flag, so this can't ship
 * live even if someone forgets to unset it. It only skips the redirect —
 * pages still call Supabase with whatever session you actually have (or
 * none), so anything gated by RLS (most real data) will still come back
 * empty/erroring unless you're genuinely logged in. For working data during
 * dev, log in with one of the seeded accounts from scripts/seed-fake-users.js
 * instead of relying on this.
 */
const SKIP_AUTH = import.meta.env.DEV && import.meta.env.VITE_SKIP_AUTH === 'true'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, initializing, profile, profileLoading } = useAuth()
  const location = useLocation()

  if (SKIP_AUTH) {
    return children
  }

  if (initializing || (isAuthenticated && profileLoading && !profile)) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(profile?.role)) {
    return (
      <div className="max-w-xl mx-auto text-center py-16 space-y-3">
        <h1 className="text-2xl font-bold text-text-primary">Not available</h1>
        <p className="text-text-secondary">
          Your account doesn't have access to this page.
        </p>
      </div>
    )
  }

  return children
}
