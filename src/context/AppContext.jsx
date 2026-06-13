import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from './AuthContext'
import { updateUser } from '../firebase/db'

const AppContext = createContext(null)

export const VIEWS = {
  SPLASH:'splash', LANDING:'landing', AUTH:'auth', HOME:'home', ARTISAN_HOME:'artisan_home',
  SERVICES:'services', ARTISAN_PROFILE:'artisan_profile', CHAT:'chat', CHAT_ACTIVE:'chat_active',
  WALLET:'wallet', BILLS:'bills', ACCOUNT:'account', NOTIFICATIONS:'notifications',
  BOOKINGS:'bookings', ARTISAN_JOBS:'artisan_jobs', REFERRAL:'referral', KYC:'kyc',
  // Legal / info pages — reachable from Account screen and Landing footer.
  TERMS:'terms', PRIVACY:'privacy', HOW_IT_WORKS:'how_it_works', ABOUT:'about', CONTACT:'contact',
}

export const MODES = { HOMEOWNER:'homeowner', ARTISAN:'artisan' }

// Views considered "root" — pressing back at one of these prompts the
// user to press back again to exit the app instead of leaving immediately.
const ROOT_VIEWS = new Set(['home','artisan_home','landing','splash'])
const NAV_STORAGE_KEY  = 'fix9ja:navigation'
const MODE_STORAGE_KEY = 'fix9ja:mode'

const isBrowser = typeof window !== 'undefined'

const getInitialNavigation = () => {
  if (!isBrowser) return { view: VIEWS.SPLASH, params: {} }
  try {
    const saved = JSON.parse(localStorage.getItem(NAV_STORAGE_KEY) || 'null')
    if (saved?.view && Object.values(VIEWS).includes(saved.view)) {
      return { view: saved.view, params: saved.params && typeof saved.params === 'object' ? saved.params : {} }
    }
  } catch {}
  return { view: VIEWS.SPLASH, params: {} }
}

const getInitialMode = () => {
  if (!isBrowser) return MODES.HOMEOWNER
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY)
    if (saved === MODES.ARTISAN || saved === MODES.HOMEOWNER) return saved
    const savedView = getInitialNavigation().view
    return [VIEWS.ARTISAN_HOME, VIEWS.ARTISAN_JOBS].includes(savedView) ? MODES.ARTISAN : MODES.HOMEOWNER
  } catch {}
  return MODES.HOMEOWNER
}

const persistNavigation = (view, params) => {
  if (!isBrowser || !Object.values(VIEWS).includes(view)) return
  try { localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify({ view, params: params || {} })) } catch {}
}

const persistMode = (mode) => {
  if (!isBrowser) return
  try { localStorage.setItem(MODE_STORAGE_KEY, mode) } catch {}
}

export const AppProvider = ({ children }) => {
  const { currentUser, userProfile, authLoading } = useAuth()
  const initialNavigation = useRef(getInitialNavigation())

  const [currentView, setCurrentView] = useState(initialNavigation.current.view)
  const [currentMode, setCurrentMode] = useState(getInitialMode)
  const [viewParams,  setViewParams]  = useState(initialNavigation.current.params)
  const [unreadNotifCount, setUnreadNotifCount] = useState(0)
  const [unreadChatCount,  setUnreadChatCount]  = useState(0)

  // In-memory navigation stack so the browser/system back button walks
  // back through previously-visited views instead of leaving the app.
  const historyStack = useRef([initialNavigation.current])
  const exitPromptRef = useRef(false)

  const applyView = (viewName, params) => {
    persistNavigation(viewName, params)
    setViewParams(params); setCurrentView(viewName)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const goView = useCallback((viewName, params = {}) => {
    const top = historyStack.current[historyStack.current.length - 1]
    // Root views (home, landing, etc.) become the new base of the stack.
    // This guarantees pressing back at a root triggers the "exit" prompt
    // instead of popping back into the splash / previous root.
    if (ROOT_VIEWS.has(viewName)) {
      historyStack.current = [{ view: viewName, params }]
      try { window.history.replaceState({ idx: 0 }, '') } catch {}
    } else if (!top || top.view !== viewName) {
      historyStack.current.push({ view: viewName, params })
      try { window.history.pushState({ idx: historyStack.current.length - 1 }, '') } catch {}
    } else {
      historyStack.current[historyStack.current.length - 1] = { view: viewName, params }
    }
    exitPromptRef.current = false
    applyView(viewName, params)
  }, [])

  // Seed one history entry so the first back press has something to pop.
  useEffect(() => {
    try { window.history.replaceState({ idx: 0 }, '') } catch {}
    const onPop = () => {
      const stack = historyStack.current
      if (stack.length > 1) {
        stack.pop()
        const prev = stack[stack.length - 1]
        applyView(prev.view, prev.params)
        return
      }
      // At a root view — require a second back press to exit.
      const top = stack[0]
      if (top && ROOT_VIEWS.has(top.view)) {
        if (!exitPromptRef.current) {
          exitPromptRef.current = true
          toast('Press back again to exit', { duration: 2000 })
          try { window.history.pushState({ idx: 0 }, '') } catch {}
          setTimeout(() => { exitPromptRef.current = false }, 2000)
        }
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Hydrate the local mode from the persisted profile whenever it changes
  // (e.g. login, fresh page load, profile-doc update from another device).
  useEffect(() => {
    const profileMode = userProfile?.activeMode || userProfile?.preferredMode
    if (profileMode && profileMode !== currentMode) {
      setCurrentMode(profileMode)
      persistMode(profileMode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile?.activeMode, userProfile?.preferredMode])

  // On a fresh browser refresh, keep the user on their last in-app page
  // instead of letting Splash route them back to a dashboard.
  useEffect(() => {
    if (authLoading) return
    if (!currentUser && ![VIEWS.SPLASH, VIEWS.LANDING, VIEWS.AUTH, VIEWS.TERMS, VIEWS.PRIVACY, VIEWS.HOW_IT_WORKS, VIEWS.ABOUT, VIEWS.CONTACT].includes(currentView)) {
      goView(VIEWS.LANDING)
    }
  }, [authLoading, currentUser, currentView, goView])

  // Switch role mode. Updates local state immediately, persists to Firestore
  // in the background, and navigates to the relevant home screen. If the
  // Firestore write fails the local UI still works for this session.
  const switchMode = useCallback(async (mode) => {
    if (mode !== MODES.HOMEOWNER && mode !== MODES.ARTISAN) return
    setCurrentMode(mode)
    persistMode(mode)
    goView(mode === MODES.HOMEOWNER ? VIEWS.HOME : VIEWS.ARTISAN_HOME)
    if (currentUser?.uid) {
      try {
        await updateUser(currentUser.uid, { activeMode: mode })
        toast.success(mode === MODES.ARTISAN ? 'Switched to Artisan mode' : 'Switched to Homeowner mode')
      } catch (err) {
        console.error('[switchMode] failed to persist activeMode', err)
        toast.error('Mode saved locally but could not sync.')
      }
    }
  }, [goView, currentUser])

  const value = { currentView, currentMode, viewParams, unreadNotifCount, unreadChatCount, setUnreadNotifCount, setUnreadChatCount, goView, switchMode, VIEWS, MODES }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
