import React from 'react'
import BottomNav from './BottomNav'
import SideNav from './SideNav'

/**
 * AppShell - wraps every authenticated screen.
 *
 * Props:
 *   children      - page content
 *   hideNav       - hide the bottom navigation (e.g. on chat screen)
 *   noPadding     - remove default bottom padding (for full-bleed screens)
 *   bgColor       - custom background color class (default: bg-surface)
 */
const AppShell = ({
  children,
  hideNav   = false,
  noPadding = false,
  bgColor   = 'bg-surface',
}) => {
  return (
    <div className={`min-h-screen ${bgColor} lg:flex`}>
      {/* Desktop sidebar */}
      {!hideNav && <SideNav />}

      {/* App column: phone width on mobile, wide on desktop */}
      <div className="flex flex-col min-h-screen mx-auto w-full max-w-[480px] lg:max-w-none lg:mx-0 lg:flex-1 relative">
        <main
          className={`flex-1 overflow-x-hidden ${noPadding ? '' : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-8'}`}
          style={{ paddingBottom: hideNav ? 0 : undefined }}
        >
          {children}
        </main>

        {/* Mobile bottom navigation */}
        {!hideNav && <BottomNav />}
      </div>
    </div>
  )
}

export default AppShell
