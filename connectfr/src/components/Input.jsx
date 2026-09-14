export default function Input({
  label,
  error,
  icon: Icon,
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
      <div className="relative">
        {Icon && (
          <Icon className="w-4 h-4 text-text-secondary/70 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
        <input
          className={`
            w-full h-12 rounded-xl
            ${Icon ? 'pl-11 pr-4' : 'px-4'}
            bg-surface border border-border
            text-text-primary placeholder:text-text-secondary/60
            focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
            transition-all duration-150
            ${error ? 'border-error focus:ring-error/30 focus:border-error' : ''}
            ${className}
          `}
          {...props}
        />
      </div>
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
          w-full min-h-[120px] px-4 py-3 rounded-xl resize-none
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
          w-full h-12 px-4 rounded-xl appearance-none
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
