import React from 'react'
import { useApp } from '../../context/AppContext'
import NotificationBell from '../features/NotificationBell'

const IconBack = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
)

/**
 * PageHeader - sticky top bar used on every interior screen.
 *
 * Props:
 *   title       - main heading text
 *   subtitle    - optional smaller text below title
 *   onBack      - if provided, shows back button and calls this on press
 *                 if true (not a function), uses goView to go back in history
 *   backView    - view name to go back to (used when onBack === true)
 *   right       - optional ReactNode rendered on the right side
 *   transparent - if true, no background (for screens with custom headers)
 *   dark        - if true, uses navy bg with white text
 *   noBorder    - remove bottom border
 */
const PageHeader = ({
  title,
  subtitle,
  onBack,
  backView,
  right,
  transparent = false,
  dark        = false,
  noBorder    = false,
  hideBell    = false,
}) => {
  const { goView, goBack, VIEWS, currentView } = useApp()

  const handleBack = () => {
    if (typeof onBack === 'function') {
      onBack()
    } else if (backView) {
      goView(backView)
    } else {
      goBack(VIEWS.HOME)
    }
  }

  const bgClass     = transparent ? '' : dark ? 'bg-navy' : 'bg-white'
  const textColor   = dark ? 'text-white' : 'text-ink'
  const subColor    = dark ? 'text-white/60' : 'text-ink-3'
  const iconColor   = dark ? 'text-white/80' : 'text-ink-2'
  const borderClass = noBorder || transparent ? '' : dark ? 'border-b border-white/10' : 'border-b border-border'

  return (
    <header
      className={`sticky top-0 z-20 ${bgClass} ${borderClass}`}
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="flex items-center gap-2 px-3 h-14 max-w-[480px] lg:max-w-none mx-auto lg:mx-0 lg:px-8">

        {/* Back button */}
        {onBack !== undefined && (
          <button
            onClick={handleBack}
            className={`w-11 h-11 flex items-center justify-center rounded-full flex-shrink-0 transition-colors ${iconColor} hover:bg-black/5 active:bg-black/10`}
            aria-label="Go back"
          >
            <IconBack />
          </button>
        )}

        {/* Title + subtitle */}
        <div className="flex-1 min-w-0">
          {title && (
            <h1
              className={`font-bold truncate leading-tight ${textColor}`}
              style={{ fontSize: '1rem' }}
            >
              {title}
            </h1>
          )}
          {subtitle && (
            <p className={`text-xs truncate ${subColor}`}>{subtitle}</p>
          )}
        </div>

        {/* Right slot plus bell. Bell hides on its own page. */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {right}
          {!hideBell && currentView !== VIEWS.NOTIFICATIONS && (
            <NotificationBell dark={dark} />
          )}
        </div>
      </div>
    </header>
  )
}

export default PageHeader
