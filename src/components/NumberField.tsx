import { useEffect, useRef, useState } from 'react'

export interface ResolveDraftOpts {
  /** floor applied on commit — typing itself is never clamped */
  min?: number
  /** what an empty field commits to (undefined = empty stays empty) */
  emptyValue?: number
  /** value to revert to when the draft is not a number at all */
  previous?: number
}

/** Pure: how a finished draft resolves into a committed value. */
export function resolveDraft(raw: string, opts: ResolveDraftOpts): number | undefined {
  const trimmed = raw.trim()
  if (trimmed === '') return opts.emptyValue
  const n = Number(trimmed.replace(',', '.'))
  if (!Number.isFinite(n)) return opts.previous
  return opts.min != null ? Math.max(opts.min, n) : n
}

export interface NumberFieldProps {
  value: number | undefined
  onCommit: (value: number | undefined) => void
  min?: number
  step?: number
  /** what an empty field commits to (undefined = empty stays empty) */
  emptyValue?: number
  id?: string
  className?: string
  ariaLabel?: string
  placeholder?: string
}

/**
 * Number input with a local draft: every keystroke is accepted as typed,
 * the value is parsed, floored and committed only on blur or Enter. This is
 * what makes overwriting an existing entry behave as expected — the old
 * value is replaced once you finish typing, not fought mid-edit.
 */
export default function NumberField({
  value,
  onCommit,
  min,
  step,
  emptyValue,
  id,
  className,
  ariaLabel,
  placeholder,
}: NumberFieldProps) {
  const [draft, setDraft] = useState(value != null ? String(value) : '')
  const focused = useRef(false)

  // adopt external changes while nobody is editing this field
  useEffect(() => {
    if (!focused.current) setDraft(value != null ? String(value) : '')
  }, [value])

  function commit() {
    const v = resolveDraft(draft, { min, emptyValue, previous: value })
    onCommit(v)
    setDraft(v != null ? String(v) : '')
  }

  return (
    <input
      id={id}
      className={className}
      type="number"
      inputMode="decimal"
      min={min}
      step={step}
      value={draft}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onFocus={() => {
        focused.current = true
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        focused.current = false
        commit()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit()
      }}
    />
  )
}
