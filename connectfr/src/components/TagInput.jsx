import { useState } from 'react'
import { X } from 'lucide-react'

/**
 * Keyword/hashtag entry: type a word, press Enter or "," to turn it into a
 * chip. Backspace on an empty draft removes the last chip. Value is always
 * a plain string array — no comma-separated string parsing anywhere else.
 */
export default function TagInput({
  label,
  value = [],
  onChange,
  placeholder = 'Type an interest and press Enter',
  error,
  className = '',
}) {
  const [draft, setDraft] = useState('')

  const commit = (raw) => {
    const tag = raw.trim()
    if (!tag) {
      setDraft('')
      return
    }
    if (value.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
      setDraft('')
      return
    }
    onChange([...value, tag])
    setDraft('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      commit(draft)
    } else if (e.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-text-secondary">{label}</label>
      )}
      <div
        className={`
          flex flex-wrap items-center gap-2 min-h-12 px-3 py-2 rounded-xl
          bg-surface border border-border
          focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary
          transition-all duration-150
          ${error ? 'border-error focus-within:ring-error/30 focus-within:border-error' : ''}
          ${className}
        `}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((t) => t !== tag))}
              className="rounded-full p-0.5 hover:bg-primary/20 transition-colors"
              aria-label={`Remove ${tag}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => commit(draft)}
          placeholder={value.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[140px] h-8 bg-transparent outline-none text-text-primary placeholder:text-text-secondary/60"
        />
      </div>
      {error && <p className="text-sm text-error">{error}</p>}
    </div>
  )
}
