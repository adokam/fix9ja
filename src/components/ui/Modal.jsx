import React, { useEffect } from 'react'

/**
 * Modal - bottom sheet modal.
 *
 * Props:
 *   open        - boolean, controls visibility
 *   onClose     - called when backdrop or close button is tapped
 *   title       - modal heading
 *   children    - modal body content
 *   showHandle  - show drag handle at top (default: true)
 *   showClose   - show X close button (default: false)
 *   noPadding   - remove default padding from body
 *   fullHeight  - make modal take up most of the screen
 */
const Modal = ({
  open,
  onClose,
  title,
  children,
  showHandle = true,
  showClose  = false,
  noPadding  = false,
  fullHeight = false,
}) => {
  // Lock body scroll when modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{ background: 'rgba(0,0,0,0.55)' }}
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className={`
          relative w-full max-w-[480px] bg-white rounded-t-2xl
          ${fullHeight ? 'max-h-[92vh]' : 'max-h-[85vh]'}
          flex flex-col overflow-hidden
        `}
        style={{ boxShadow: '0 -10px 40px rgba(0,0,0,0.15)' }}
      >
        {/* Drag handle */}
        {showHandle && (
          <div className="flex-shrink-0 flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 bg-border rounded-full" />
          </div>
        )}

        {/* Header row */}
        {(title || showClose) && (
          <div className="flex-shrink-0 flex items-center justify-between px-5 pb-3 pt-1">
            {title && (
              <h2 className="text-lg font-bold text-ink">{title}</h2>
            )}
            {showClose && (
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-surface text-ink-3 hover:bg-border transition-colors ml-auto"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            )}
          </div>
        )}

        {/* Scrollable body */}
        <div
          className={`flex-1 overflow-y-auto ${noPadding ? '' : 'px-5 pb-8'}`}
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

export default Modal
