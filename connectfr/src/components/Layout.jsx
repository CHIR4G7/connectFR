import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'

export default function Layout({ children }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setIsMenuOpen(false)
  }, [location])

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
            <Link to="/" className="text-text-secondary hover:text-text-primary transition-colors font-medium">
              Home
            </Link>
            <Link to="/events" className="text-text-secondary hover:text-text-primary transition-colors font-medium">
              Events
            </Link>
            <Link to="/create-event" className="text-text-secondary hover:text-text-primary transition-colors font-medium">
              Create Event
            </Link>
            <Link to="/join" className="text-text-secondary hover:text-text-primary transition-colors font-medium">
              Join Event
            </Link>
            <Link to="/profile" className="text-text-secondary hover:text-text-primary transition-colors font-medium">
              AI Profile
            </Link>
            <Link to="/matches" className="text-text-secondary hover:text-text-primary transition-colors font-medium">
              Matches
            </Link>
          </nav>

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
              <Link to="/" className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium">
                Home
              </Link>
              <Link to="/events" className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium">
                Events
              </Link>
              <Link to="/create-event" className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium">
                Create Event
              </Link>
              <Link to="/join" className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium">
                Join Event
              </Link>
              <Link to="/profile" className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium">
                AI Profile
              </Link>
              <Link to="/matches" className="block px-4 py-3 rounded-lg hover:bg-elevated transition-colors text-text-primary font-medium">
                Matches
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-[1200px] mx-auto w-full px-6 py-8">
        {children}
      </main>

      <footer className="bg-surface border-t border-border py-8 mt-auto">
        <div className="max-w-[1200px] mx-auto px-6 text-center">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
            EventIQ Demo
          </span>
        </div>
      </footer>
    </div>
  )
}
