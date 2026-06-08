import React, { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'

const Splash = () => {
  const { currentUser, authLoading, userProfile } = useAuth()
  const { goView, VIEWS, MODES, switchMode }       = useApp()
  const [progress, setProgress]                    = useState(0)
  const timerRef                                   = useRef(null)
  const hardFallbackRef                            = useRef(null)

  useEffect(() => {
    // Animate progress bar over 2 seconds
    const start    = Date.now()
    const duration = 2000

    const tick = () => {
      const elapsed = Date.now() - start
      const pct     = Math.min((elapsed / duration) * 100, 100)
      setProgress(pct)
      if (pct < 100) {
        timerRef.current = requestAnimationFrame(tick)
      }
    }
    timerRef.current = requestAnimationFrame(tick)

    // Hard fallback: 5 seconds max on splash
    hardFallbackRef.current = setTimeout(() => {
      goView(VIEWS.LANDING)
    }, 5000)

    return () => {
      cancelAnimationFrame(timerRef.current)
      clearTimeout(hardFallbackRef.current)
    }
  }, [])

  // After 2 seconds + auth resolved, navigate
  useEffect(() => {
    if (progress < 100) return
    if (authLoading)    return

    clearTimeout(hardFallbackRef.current)

    if (currentUser && userProfile) {
      // Route to the right dashboard
      if (userProfile.preferredMode === MODES.ARTISAN) {
        goView(VIEWS.ARTISAN_HOME)
      } else {
        goView(VIEWS.HOME)
      }
    } else if (currentUser && !userProfile) {
      // Auth exists but profile not loaded yet — wait a tick
      return
    } else {
      goView(VIEWS.LANDING)
    }
  }, [progress, authLoading, currentUser, userProfile])

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center"
      style={{ background: '#2A5A27' }}
    >
      {/* Logo */}
      <div className="flex flex-col items-center select-none">
        <div className="flex items-baseline gap-[2px] mb-3">
          <span
            className="font-serif text-[3.2rem] leading-none text-white tracking-tight"
            style={{ fontStyle: 'italic' }}
          >
            Fix
          </span>
          <span
            className="font-serif text-[3.2rem] leading-none tracking-tight"
            style={{ color: '#F5A623', fontStyle: 'italic' }}
          >
            9
          </span>
          <span
            className="font-serif text-[3.2rem] leading-none text-white tracking-tight"
            style={{ fontStyle: 'italic' }}
          >
            ja
          </span>
        </div>

        {/* Tagline */}
        <p
          className="text-xs font-semibold tracking-[0.25em] uppercase"
          style={{ color: 'rgba(255,255,255,0.6)' }}
        >
          Your Home, Completely Sorted
        </p>
      </div>

      {/* Progress bar */}
      <div
        className="absolute bottom-16 left-1/2"
        style={{ transform: 'translateX(-50%)', width: '120px' }}
      >
        <div
          className="rounded-full overflow-hidden"
          style={{ height: '2px', background: 'rgba(255,255,255,0.2)' }}
        >
          <div
            className="h-full rounded-full transition-none"
            style={{
              width: `${progress}%`,
              background: 'rgba(255,255,255,0.7)',
              transition: 'width 0.05s linear',
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default Splash
