import React from 'react'
import Button from './Button'
import { Inbox } from 'lucide-react'

/**
 * EmptyState - shown when a list or section has no data.
 *
 * Props:
 *   icon      - emoji or ReactNode
 *   title     - heading text
 *   message   - supporting text
 *   action    - { label, onClick } for a CTA button
 *   compact   - smaller version for use inside cards
 */
const EmptyState = ({
  icon    = <Inbox size={28} strokeWidth={1.6} />,
  title,
  message,
  action,
  compact = false,
}) => {
  return (
    <div
      className={`
        flex flex-col items-center justify-center text-center
        ${compact ? 'py-8 px-4' : 'py-16 px-8'}
      `}
    >
      {/* Icon */}
      <div
        className={`
          flex items-center justify-center rounded-full bg-surface mb-4
          ${compact ? 'w-12 h-12 text-2xl' : 'w-16 h-16 text-3xl'}
        `}
      >
        {typeof icon === 'string' ? (
          <span>{icon}</span>
        ) : (
          icon
        )}
      </div>

      {/* Title */}
      {title && (
        <p className={`font-bold text-ink mb-1 ${compact ? 'text-sm' : 'text-base'}`}>
          {title}
        </p>
      )}

      {/* Message */}
      {message && (
        <p className={`text-ink-3 leading-relaxed max-w-[240px] ${compact ? 'text-xs' : 'text-sm'}`}>
          {message}
        </p>
      )}

      {/* CTA */}
      {action && (
        <div className="mt-5">
          <Button
            variant="primary"
            size={compact ? 'sm' : 'md'}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        </div>
      )}
    </div>
  )
}

export default EmptyState
