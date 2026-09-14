import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'

const defaultFeatures = [
  'AI-matched connections at every event',
  'Ask questions, get instant AI-backed answers',
  'Turn shared interests into real introductions',
]

/**
 * Shared frame for the auth pages. Two layouts:
 *  - showBrandPanel (default): split panel, brand gradient on the left,
 *    form on the right — used by Login.
 *  - showBrandPanel={false}: a single centered card with a small logo
 *    lockup instead of the gradient panel — used by SignUp, since that
 *    form is already long enough without a decorative panel competing
 *    with it for attention.
 */
export default function AuthShell({
  eyebrow,
  heading,
  subtitle,
  features = defaultFeatures,
  children,
  footer,
  showBrandPanel = true,
}) {
  if (!showBrandPanel) {
    return (
      <div className="max-w-md mx-auto">
        <div className="rounded-card border border-border shadow-card-hover bg-surface p-8 sm:p-10">
          <div className="mb-8">
            <Link to="/" className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-white font-bold text-base">in</span>
              </div>
              <span className="font-bold text-lg text-text-primary">EventIQ</span>
            </Link>
            {eyebrow && (
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wide mb-4">
                {eyebrow}
              </span>
            )}
            <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">{heading}</h1>
            {subtitle && <p className="text-text-secondary mt-2">{subtitle}</p>}
          </div>

          {children}

          {footer && <div className="mt-6 text-center text-text-secondary">{footer}</div>}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="grid md:grid-cols-2 rounded-card overflow-hidden border border-border shadow-card-hover bg-surface">
        <div className="relative hidden md:flex flex-col justify-between p-10 bg-gradient-to-br from-primary to-[#00305e] text-white overflow-hidden">
          <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-white/10" />
          <div className="absolute bottom-10 -left-10 w-40 h-40 rounded-full bg-white/10" />
          <div className="absolute top-1/3 right-8 w-16 h-16 rounded-2xl bg-white/10 rotate-12" />

          <Link to="/" className="relative flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
              <span className="text-primary font-bold text-lg">in</span>
            </div>
            <span className="font-bold text-xl">EventIQ</span>
          </Link>

          <div className="relative space-y-6">
            <h2 className="text-3xl font-bold leading-tight">
              Your Next Connection Starts Here
            </h2>
            <ul className="space-y-4">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-white/90">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative text-sm text-white/60">
            Built for students, speakers and event organizers.
          </p>
        </div>

        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-8">
            {eyebrow && (
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wide mb-4">
                {eyebrow}
              </span>
            )}
            <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">{heading}</h1>
            {subtitle && <p className="text-text-secondary mt-2">{subtitle}</p>}
          </div>

          {children}

          {footer && <div className="mt-6 text-center text-text-secondary">{footer}</div>}
        </div>
      </div>
    </div>
  )
}
