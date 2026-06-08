import React from 'react'
import Spinner from './Spinner'

/**
 * Button - all Fix9ja button variants in one component.
 *
 * Props:
 *   variant   - 'primary' | 'navy' | 'outline' | 'ghost' | 'danger' | 'gold'
 *   size      - 'sm' | 'md' | 'lg'
 *   loading   - shows spinner and disables button
 *   disabled  - disables button
 *   fullWidth - w-full
 *   icon      - ReactNode rendered before label
 *   iconRight - ReactNode rendered after label
 *   rounded   - 'full' | 'md' | 'sm' (default: 'full')
 *   onClick   - click handler
 *   className - extra classes
 *   children  - button label
 */

const variants = {
  primary: {
    base:    'bg-brand text-white hover:bg-brand-hover active:scale-95',
    spinner: 'white',
  },
  navy: {
    base:    'bg-navy text-white active:scale-95',
    spinner: 'white',
  },
  outline: {
    base:    'bg-transparent text-ink-2 border border-border hover:bg-surface active:scale-95',
    spinner: 'brand',
  },
  ghost: {
    base:    'bg-transparent text-ink-3 hover:text-ink-2 active:scale-95',
    spinner: 'brand',
  },
  danger: {
    base:    'bg-danger text-white active:scale-95',
    spinner: 'white',
  },
  gold: {
    base:    'text-navy active:scale-95',
    style:   { background: '#F5A623' },
    spinner: 'navy',
  },
  'outline-brand': {
    base:    'bg-transparent text-brand border border-brand hover:bg-green-lt active:scale-95',
    spinner: 'brand',
  },
}

const sizes = {
  sm: 'text-sm px-4 py-2 min-h-[36px] gap-1.5',
  md: 'text-base px-6 py-2.5 min-h-[44px] gap-2',
  lg: 'text-base px-6 py-3.5 min-h-[52px] gap-2',
}

const radii = {
  full: 'rounded-full',
  md:   'rounded-md',
  sm:   'rounded-sm',
}

const Button = ({
  variant   = 'primary',
  size      = 'md',
  loading   = false,
  disabled  = false,
  fullWidth = false,
  icon,
  iconRight,
  rounded   = 'full',
  onClick,
  className = '',
  style,
  children,
  type      = 'button',
}) => {
  const v = variants[variant] || variants.primary
  const s = sizes[size]       || sizes.md
  const r = radii[rounded]    || radii.full

  const isDisabled = disabled || loading

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      style={{ ...v.style, ...style }}
      className={`
        inline-flex items-center justify-center font-bold
        transition-all duration-150
        disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100
        ${v.base} ${s} ${r}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
    >
      {loading ? (
        <Spinner size="sm" color={v.spinner} />
      ) : (
        <>
          {icon && <span className="flex-shrink-0">{icon}</span>}
          {children && <span>{children}</span>}
          {iconRight && <span className="flex-shrink-0">{iconRight}</span>}
        </>
      )}
    </button>
  )
}

export default Button
