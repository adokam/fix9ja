import React from 'react'
import BottomNav from './BottomNav'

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
    <div className={`min-h-screen flex flex-col ${bgColor} max-w-[480px] mx-auto relative`}>

      {/* Page content */}
      <main
        className={`flex-1 overflow-x-hidden ${noPadding ? '' : 'pb-20'}`}
        style={{ paddingBottom: hideNav ? 0 : undefined }}
      >
        {children}
      </main>

      {/* Bottom navigation */}
      {!hideNav && <BottomNav />}
    </div>
  )
}

export default AppShell
