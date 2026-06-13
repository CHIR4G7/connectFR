const variants = {
  default: 'bg-elevated text-text-primary',
  primary: 'bg-primary/10 text-primary',
  secondary: 'bg-secondary/10 text-secondary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  error: 'bg-error/10 text-error',
}

export default function Tag({ children, variant = 'default', className = '' }) {
  return (
    <span 
      className={`
        inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium
        ${variants[variant]}
        ${className}
      `}
    >
      {children}
    </span>
  )
}

export function ConfidenceBadge({ score }) {
  const getVariant = (score) => {
    if (score >= 90) return 'success'
    if (score >= 70) return 'primary'
    if (score >= 50) return 'warning'
    return 'error'
  }

  return (
    <Tag variant={getVariant(score)}>
      {score}% confident
    </Tag>
  )
}
