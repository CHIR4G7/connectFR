/**
 * Multi-select control rendered as a wrapping row of toggle pills, for
 * controlled-vocabulary "pick any number of these" fields — e.g. intent,
 * role/function. Value is always a plain string array. For "exactly one of
 * these", use SegmentedSelect instead.
 */
export default function ChipMultiSelect({
  label,
  options,
  value = [],
  onChange,
  helperText,
  className = '',
}) {
  const toggle = (optValue) => {
    if (value.includes(optValue)) {
      onChange(value.filter((v) => v !== optValue))
    } else {
      onChange([...value, optValue])
    }
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <span className="block text-sm font-medium text-text-secondary">{label}</span>}
      <div className="flex flex-wrap gap-2">
        {options.map(({ value: optValue, label: optLabel, icon: Icon }) => {
          const active = value.includes(optValue)
          return (
            <button
              key={optValue}
              type="button"
              onClick={() => toggle(optValue)}
              className={`
                inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-sm font-medium
                transition-all duration-150
                ${active
                  ? 'bg-primary/10 border-primary text-primary'
                  : 'bg-surface border-border text-text-secondary hover:border-primary/30'}
              `}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              {optLabel}
            </button>
          )
        })}
      </div>
      {helperText && <p className="text-sm text-text-secondary">{helperText}</p>}
    </div>
  )
}
