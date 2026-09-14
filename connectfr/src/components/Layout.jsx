import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Menu, User, UserCog, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Layout({ children }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, profile, isAdmin, signOut } = useAuth()

  useEffect(() => {
    setIsMenuOpen(false)
    setIsUserMenuOpen(false)
  }, [location])

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  // "Home" is / — the marketing page signed out, or a redirect straight to
  // /events (all events, with search) signed in (see HomeRoute), so it
  // already covers what a separate "Events" link would. Create Event only
  // shows for admins, matching the RLS design where only admins can create
  // events. Profile access lives in the account dropdown (next to Sign
  // Out), not here — it's a once-at-signup, edit-occasionally action, not
  // primary nav.
  const navLinks = [
    { to: '/', label: 'Home' },
    ...(isAdmin ? [{ to: '/create-event', label: 'Create Event' }] : []),
    ...(isAuthenticated ? [{ to: '/matches', label: 'Matches' }] : []),
  ]

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-surface border-b border-border shadow-sm">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-white font-bold text-lg">in</span>
            </div>
            <span className="font-bold text-xl text-text-primary">EventIQ</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-text-secondary hover:text-text-primary transition-colors font-medium"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-4">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen((open) => !open)}
                  className="flex items-center gap-2 px-3 h-10 rounded-lg bg-elevated hover:bg-border transition-colors"
                >
                  <User className="w-4 h-4 text-text-secondary" />
                  <span className="text-sm font-medium text-text-primary">
                    {profile?.full_name || 'Account'}
                  </span>
                  {profile?.role && (
                    <span className="text-xs capitalize text-text-secondary">
                      ({profile.role})
                    </span>
                  )}
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 top-12 w-48 bg-surface border border-border rounded-lg shadow-lg py-2 animate-fade-in">
                    <Link
                      to="/profile/complete"
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-text-primary hover:bg-elevated transition-colors"
                    >
                      <UserCog className="w-4 h-4" />
                      My Profile
                    </Link>
                    <div className="my-1 border-t border-border" />
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-text-primary hover:bg-elevated transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-text-secondary hover:text-text-primary transition-colors font-medium"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-4 h-10 rounded-lg bg-primary hover:bg-primary-hover text-white font-medium flex items-center transition-colors"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden w-10 h-10 rounded-lg bg-elevated flex items-center justify-center hover:bg-border transition-colors"
          >
            {isMenuOpen ? (
              <X className="w-5 h-5 text-text-secondary" />
            ) : (
              <Menu className="w-5 h-5 text-text-secondary" />
            )}
          </button>
        </div>

        {isMenuOpen && (
          <nav className="md:hidden absolute top-16 left-0 right-0 bg-surface border-b border-border shadow-lg animate-fade-in">
            <div className="max-w-[480px] mx-auto px-4 py-4 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium"
                >
                  {link.label}
                </Link>
              ))}

              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile/complete"
                    className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium"
                  >
                    My Profile
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="w-full text-left px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium"
                  >
                    Sign Out ({profile?.full_name || 'Account'})
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium">
                    Sign In
                  </Link>
                  <Link to="/signup" className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium">
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-[1200px] mx-auto w-full px-6 py-8">
        {children}
      </main>

      {location.pathname !== '/signup' && (
        // <footer className="bg-surface border-t border-border py-8 mt-auto">
        //   <div className="max-w-[1200px] mx-auto px-6 text-center">
        //     <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
        //       EventIQ Demo
        //     </span>
        //   </div>
        // </footer>
        <></>
      )}
    </div>
  )
}
