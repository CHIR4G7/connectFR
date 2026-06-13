export default function Input({ 
  label,
  error,
  className = '',
  ...props 
}) {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-text-secondary">
          {label}
        </label>
      )}
      <input
        className={`
          w-full h-12 px-4 rounded-lg
          bg-surface border border-border
          text-text-primary placeholder:text-text-secondary/60
          focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
          transition-all duration-150
          ${error ? 'border-error focus:ring-error/30 focus:border-error' : ''}
          ${className}
        `}
        {...props}
      />
      {error && (
        <p className="text-sm text-error">{error}</p>
      )}
    </div>
  )
}

export function Textarea({ 
  label,
  error,
  className = '',
  ...props 
}) {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-text-secondary">
          {label}
        </label>
      )}
      <textarea
        className={`
          w-full min-h-[120px] px-4 py-3 rounded-lg resize-none
          bg-surface border border-border
          text-text-primary placeholder:text-text-secondary/60
          focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
          transition-all duration-150
          ${error ? 'border-error focus:ring-error/30 focus:border-error' : ''}
          ${className}
        `}
        {...props}
      />
      {error && (
        <p className="text-sm text-error">{error}</p>
      )}
    </div>
  )
}

export function Select({ 
  label,
  error,
  options = [],
  className = '',
  ...props 
}) {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-text-secondary">
          {label}
        </label>
      )}
      <select
        className={`
          w-full h-12 px-4 rounded-lg appearance-none
          bg-surface border border-border
          text-text-primary
          focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
          transition-all duration-150
          cursor-pointer
          ${error ? 'border-error focus:ring-error/30 focus:border-error' : ''}
          ${className}
        `}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="text-sm text-error">{error}</p>
      )}
    </div>
  )
}
