const columnClasses = {
  2: 'grid-cols-2',
  3: 'grid-cols-2 sm:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-4',
}

/**
 * Single-select control rendered as a grid of toggle pills, for a small
 * fixed set of mutually-exclusive options — e.g. role, seniority,
 * contact-visibility. For "pick any number of these", use ChipMultiSelect
 * instead.
 */
export default function SegmentedSelect({
  label,
  options,
  value,
  onChange,
  columns = 2,
  helperText,
  className = '',
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      {label && <span className="block text-sm font-medium text-text-secondary">{label}</span>}
      <div className={`grid gap-3 ${columnClasses[columns] || columnClasses[2]}`}>
        {options.map(({ value: optValue, label: optLabel, icon: Icon }) => {
          const active = value === optValue
          return (
            <button
              key={optValue}
              type="button"
              onClick={() => onChange(optValue)}
              className={`
                flex items-center gap-2 justify-center h-12 rounded-xl border font-medium text-sm
                transition-all duration-150
                ${active
                  ? 'bg-primary/10 border-primary text-primary'
                  : 'bg-surface border-border text-text-secondary hover:border-primary/30'}
              `}
            >
              {Icon && <Icon className="w-4 h-4" />}
              {optLabel}
            </button>
          )
        })}
      </div>
      {helperText && <p className="text-sm text-text-secondary">{helperText}</p>}
    </div>
  )
}
