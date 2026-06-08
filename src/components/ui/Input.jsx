import React, { useState } from 'react'

const IconEye = ({ off }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </>
    )}
  </svg>
)

const IconChevron = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
)

/**
 * Input - all Fix9ja input types in one component.
 *
 * Props:
 *   type      - 'text' | 'email' | 'password' | 'tel' | 'number' | 'textarea' | 'select'
 *   label     - field label
 *   error     - error message string
 *   hint      - helper text below input
 *   prefix    - text/icon before the input (e.g. "N" for amounts)
 *   options   - array of { label, value } for select type
 *   rows      - number of rows for textarea (default: 3)
 *   optional  - shows "(optional)" next to label
 */
const Input = React.forwardRef(({
  type        = 'text',
  label,
  error,
  hint,
  prefix,
  suffix,
  options     = [],
  rows        = 3,
  optional    = false,
  className   = '',
  id,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false)

  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

  const baseClass = `
    w-full bg-white text-ink text-base
    border rounded-sm px-4 py-3 min-h-[44px]
    placeholder:text-ink-4
    transition-colors duration-150
    focus:outline-none focus:ring-2
    disabled:opacity-50 disabled:cursor-not-allowed
    ${error
      ? 'border-danger focus:border-danger focus:ring-danger/20'
      : 'border-border focus:border-brand focus:ring-brand/20'
    }
    ${prefix ? 'pl-10' : ''}
    ${suffix || type === 'password' ? 'pr-12' : ''}
    ${className}
  `

  return (
    <div className="flex flex-col gap-1">
      {/* Label */}
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-semibold text-ink-2"
        >
          {label}
          {optional && (
            <span className="font-normal text-ink-4 ml-1">(optional)</span>
          )}
        </label>
      )}

      {/* Input wrapper */}
      <div className="relative">
        {/* Prefix */}
        {prefix && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 text-sm font-semibold pointer-events-none select-none">
            {prefix}
          </div>
        )}

        {/* Textarea */}
        {type === 'textarea' && (
          <textarea
            ref={ref}
            id={inputId}
            rows={rows}
            className={`${baseClass} resize-none`}
            style={{ minHeight: `${rows * 40}px` }}
            {...props}
          />
        )}

        {/* Select */}
        {type === 'select' && (
          <div className="relative">
            <select
              ref={ref}
              id={inputId}
              className={`${baseClass} appearance-none pr-10 cursor-pointer`}
              {...props}
            >
              {options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none">
              <IconChevron />
            </div>
          </div>
        )}

        {/* Password */}
        {type === 'password' && (
          <>
            <input
              ref={ref}
              id={inputId}
              type={showPassword ? 'text' : 'password'}
              className={baseClass}
              {...props}
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink-2 transition-colors"
            >
              <IconEye off={showPassword} />
            </button>
          </>
        )}

        {/* All other inputs */}
        {type !== 'textarea' && type !== 'select' && type !== 'password' && (
          <>
            <input
              ref={ref}
              id={inputId}
              type={type}
              className={baseClass}
              {...props}
            />
            {suffix && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 text-sm pointer-events-none">
                {suffix}
              </div>
            )}
          </>
        )}
      </div>

      {/* Error message */}
      {error && (
        <p className="text-xs text-danger font-medium">{error}</p>
      )}

      {/* Hint */}
      {hint && !error && (
        <p className="text-xs text-ink-4">{hint}</p>
      )}
    </div>
  )
})

Input.displayName = 'Input'

export default Input
