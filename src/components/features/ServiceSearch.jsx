import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X, ChevronDown } from 'lucide-react'
import { SERVICE_CATALOG, searchServices } from '../../utils/serviceCatalog'

/**
 * ServiceSearch
 *
 * A searchable combobox for picking a service from the long catalog.
 * Variants:
 *   - "input"  (default): full search input that opens a dropdown of matches grouped by category
 *   - "button":           compact button with placeholder, opens the same dropdown
 *
 * Props:
 *   value            - currently selected skill value (string or null)
 *   onSelect         - (skillValue, serviceObj) => void, called when a catalog item is picked
 *   onClear          - optional () => void
 *   onSearchSubmit   - optional (text) => void, called on Enter or the Search button
 *                      with the free text the person typed
 *   showSubmitButton - show a visible Search button next to the input
 *   initialQuery     - free text to show in the input, for example from a search param
 *   placeholder
 *   variant          - "input" or "button"
 *   autoFocus        - boolean
 */
const ServiceSearch = ({
  value = null,
  onSelect,
  onClear,
  onSearchSubmit,
  showSubmitButton = false,
  initialQuery = '',
  placeholder = 'Search services',
  variant = 'input',
  autoFocus = false,
}) => {
  const [open, setOpen]   = useState(false)
  const [query, setQuery] = useState(initialQuery || '')
  const wrapRef = useRef(null)
  const inputRef = useRef(null)

  const selected = useMemo(
    () => SERVICE_CATALOG.find((s) => s.value === value) || null,
    [value]
  )

  const results = useMemo(() => searchServices(query), [query])

  // Group results by category for the dropdown.
  const grouped = useMemo(() => {
    const map = {}
    results.forEach((s) => { (map[s.category] = map[s.category] || []).push(s) })
    return map
  }, [results])

  // Keep the input in step with a search term passed in from outside.
  useEffect(() => { setQuery(initialQuery || '') }, [initialQuery])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  useEffect(() => { if (open && autoFocus) inputRef.current?.focus() }, [open, autoFocus])

  const handlePick = (svc) => {
    onSelect?.(svc.value, svc)
    setQuery('')
    setOpen(false)
  }

  const handleClear = (e) => {
    e.stopPropagation()
    setQuery('')
    onClear?.()
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const text = query.trim()
    if (!text) return
    setOpen(false)
    if (onSearchSubmit) {
      onSearchSubmit(text)
    } else if (results.length > 0) {
      handlePick(results[0])
    }
  }

  const dropdown = open && (
    <div
      className="absolute left-0 right-0 mt-2 z-30 bg-white border border-border rounded-2xl shadow-xl max-h-80 overflow-y-auto"
      style={{ boxShadow: '0 12px 32px rgba(0,0,0,0.12)' }}
    >
      {results.length === 0 ? (
        <div className="px-4 py-5 text-center">
          <p className="text-sm text-ink-4">
            No service matches "{query}".
          </p>
          {onSearchSubmit && query.trim() && (
            <button
              type="button"
              onClick={handleSubmit}
              className="mt-3 text-sm font-bold text-brand hover:underline min-h-[44px] px-3"
            >
              Search artisans for "{query.trim()}"
            </button>
          )}
        </div>
      ) : (
        Object.entries(grouped).map(([cat, items]) => (
          <div key={cat} className="py-1">
            <p className="px-4 pt-2 pb-1 text-2xs uppercase tracking-wider font-bold text-ink-4">
              {cat}
            </p>
            {items.map((svc) => {
              const active = svc.value === value
              return (
                <button
                  key={svc.value}
                  type="button"
                  onClick={() => handlePick(svc)}
                  className={`w-full text-left px-4 py-2.5 min-h-[44px] text-sm hover:bg-surface transition-colors flex items-center justify-between gap-3 ${active ? 'bg-surface font-bold text-brand' : 'text-ink-2'}`}
                >
                  <span>{svc.label}</span>
                  {active && <span className="text-2xs flex-shrink-0">selected</span>}
                </button>
              )
            })}
          </div>
        ))
      )}
    </div>
  )

  if (variant === 'button') {
    return (
      <div ref={wrapRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="w-full flex items-center gap-2 px-4 py-3 min-h-[48px] rounded-full bg-white border border-border text-left hover:border-brand/40 active:scale-[0.99] transition-all"
        >
          <Search size={18} className="text-ink-4 flex-shrink-0" />
          <span className={`flex-1 text-sm truncate ${selected ? 'font-semibold text-ink' : 'text-ink-4'}`}>
            {selected ? selected.label : placeholder}
          </span>
          {selected ? (
            <span onClick={handleClear} className="text-ink-4 hover:text-ink-2 p-1" role="button" aria-label="Clear">
              <X size={16} />
            </span>
          ) : (
            <ChevronDown size={16} className="text-ink-4" />
          )}
        </button>
        {dropdown}
      </div>
    )
  }

  return (
    <div ref={wrapRef} className="relative">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1 min-w-0">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-4 pointer-events-none">
            <Search size={18} />
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}
            placeholder={selected && !query ? selected.label : placeholder}
            aria-label="Search services"
            className="input-field pl-11 pr-11 min-h-[48px]"
          />
          {(query || selected) && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-ink-4 hover:text-ink-2 transition-colors"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>
        {showSubmitButton && (
          <button type="submit" className="btn-primary px-5 min-h-[48px] flex-shrink-0">
            Search
          </button>
        )}
      </form>
      {dropdown}
    </div>
  )
}

export default ServiceSearch
