export default function Card({ 
  children, 
  className = '', 
  hover = false,
  onClick,
  ...props 
}) {
  return (
    <div 
      className={`
        bg-surface rounded-card border border-border shadow-card p-6
        ${hover ? 'hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  )
}
