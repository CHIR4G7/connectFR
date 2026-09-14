import { Loader2 } from 'lucide-react'

const variants = {
  primary: 'bg-primary hover:bg-primary-hover text-white shadow-sm',
  secondary: 'bg-surface hover:bg-elevated text-text-primary border border-border',
  ghost: 'bg-transparent hover:bg-elevated text-text-primary',
  success: 'bg-success hover:bg-success/90 text-white shadow-sm',
}

const sizes = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-base',
  lg: 'h-12 px-6 text-base',
}

export default function Button({ 
  children, 
  variant = 'primary', 
  size = 'lg', 
  loading = false, 
  disabled = false,
  className = '',
  ...props 
}) {
  return (
    <button
      className={`
        inline-flex items-center justify-center gap-2 font-medium rounded-xl
        transition-all duration-150 ease-out
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2
        active:scale-[0.98]
        disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  )
}
