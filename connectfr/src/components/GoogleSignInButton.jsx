function GoogleMark(props) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...props}>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.28 1.5-1.13 2.77-2.4 3.62v3.01h3.86c2.26-2.08 3.56-5.14 3.56-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.86-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.11C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.27c-.24-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.62H1.29A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.11z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.11C6.22 6.88 8.87 4.75 12 4.75z"
      />
    </svg>
  )
}

/**
 * Requires the Google provider to be configured in the Supabase dashboard
 * (Authentication -> Providers -> Google) with real Google Cloud OAuth
 * credentials — see AuthContext.signInWithGoogle. Nothing here works until
 * that's set up.
 */
export default function GoogleSignInButton({ onClick, loading = false, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className={`
        w-full inline-flex items-center justify-center gap-3 h-12 rounded-xl
        border border-border bg-surface text-text-primary font-medium text-sm
        hover:bg-elevated transition-colors duration-150
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
    >
      <GoogleMark />
      {loading ? 'Redirecting…' : 'Continue with Google'}
    </button>
  )
}
