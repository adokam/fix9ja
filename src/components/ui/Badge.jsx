import React from 'react'
import { JOB_STATUS_LABELS } from '../../utils/constants'

/**
 * Badge - status and count badges used throughout the app.
 *
 * Props:
 *   variant - 'success' | 'warning' | 'danger' | 'info' | 'navy' | 'gold' | 'neutral'
 *   size    - 'sm' | 'md'
 *   dot     - show a colored dot instead of text
 *   count   - number to display (for notification badges)
 */

const variants = {
  success: 'bg-green-lt text-brand border border-green-200',
  warning: 'bg-amber/10 text-amber border border-amber/30',
  danger:  'bg-red-50 text-danger border border-red-200',
  info:    'bg-blue-50 text-blue-700 border border-blue-200',
  navy:    'bg-navy/10 text-navy border border-navy/20',
  gold:    'border border-gold/30',
  neutral: 'bg-surface text-ink-3 border border-border',
}

const sizes = {
  sm: 'text-2xs px-2 py-0.5 font-semibold',
  md: 'text-xs px-2.5 py-1 font-semibold',
}

const Badge = ({
  children,
  variant   = 'neutral',
  size      = 'sm',
  dot       = false,
  count,
  className = '',
  style,
}) => {
  const v = variants[variant] || variants.neutral
  const s = sizes[size]       || sizes.sm

  if (count !== undefined) {
    return (
      <span
        className={`inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full text-white font-bold ${className}`}
        style={{ fontSize: '0.6rem', padding: '0 5px', background: '#EF4444', ...style }}
      >
        {count > 99 ? '99+' : count}
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full ${v} ${s} ${className}`}
      style={variant === 'gold' ? { background: '#FEF9EE', color: '#C89B3C', ...style } : style}
    >
      {dot && (
        <span
          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{
            background: variant === 'success' ? '#2A5A27'
              : variant === 'warning' ? '#F59E0B'
              : variant === 'danger'  ? '#EF4444'
              : variant === 'gold'    ? '#C89B3C'
              : '#6B7280'
          }}
        />
      )}
      {children}
    </span>
  )
}

/**
 * JobStatusBadge - renders the correct badge for a job status string.
 */
export const JobStatusBadge = ({ status }) => {
  const label = JOB_STATUS_LABELS[status] || status

  const variantMap = {
    pending_quote:              'info',
    quoted:                     'warning',
    accepted_awaiting_payment:  'gold',
    rejected_by_artisan:        'danger',
    cancelled:                  'neutral',
    in_progress:                'navy',
    done_requested:             'warning',
    completed:                  'success',
    disputed:                   'danger',
    resolved:                   'neutral',
  }

  return (
    <Badge variant={variantMap[status] || 'neutral'} dot>
      {label}
    </Badge>
  )
}

export default Badge
