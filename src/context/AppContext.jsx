import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from './AuthContext'
import { updateOwnProfile } from '../supabase/profiles'

const AppContext = createContext(null)

export const VIEWS = {
  SPLASH:'splash', LANDING:'landing', AUTH:'auth', HOME:'home', ARTISAN_HOME:'artisan_home',
  SERVICES:'services', ARTISAN_PROFILE:'artisan_profile', CHAT:'chat', CHAT_ACTIVE:'chat_active',
  WALLET:'wallet', BILLS:'bills', ACCOUNT:'account', NOTIFICATIONS:'notifications',
  ARTISAN_ONBOARDING:'artisan_onboarding',
  BOOKINGS:'bookings', ARTISAN_JOBS:'artisan_jobs', REFERRAL:'referral', KYC:'kyc',
  TERMS:'terms', PRIVACY:'privacy', HOW_IT_WORKS:'how_it_works', ABOUT:'about', CONTACT:'contact',
  ADMIN:'admin',
}

export const MODES = { HOMEOWNER:'homeowner', ARTISAN:'artisan' }

// One real web address for every screen. Pages can be shared, bookmarked
// and refreshed. Browser back behaves like a normal website.
export const VIEW_ROUTES = {
  [VIEWS.SPLASH]: '/',
  [VIEWS.LANDING]: '/',
  [VIEWS.HOME]: '/home',
  [VIEWS.ARTISAN_HOME]: '/artisan-home',
  [VIEWS.ARTISAN_ONBOARDING]: '/artisan-setup',
  [VIEWS.SERVICES]: '/services',
  [VIEWS.BOOKINGS]: '/bookings',
  [VIEWS.ARTISAN_JOBS]: '/jobs',
  [VIEWS.CHAT]: '/chats',
  [VIEWS.WALLET]: '/wallet',
  [VIEWS.BILLS]: '/bills',
  [VIEWS.ACCOUNT]: '/account',
  [VIEWS.NOTIFICATIONS]: '/notifications',
  [VIEWS.REFERRAL]: '/referral',
  [VIEWS.KYC]: '/kyc',
  [VIEWS.HOW_IT_WORKS]: '/how-it-works',
  [VIEWS.ABOUT]: '/about',
  [VIEWS.CONTACT]: '/contact',
  [VIEWS.TERMS]: '/terms',
  [VIEWS.PRIVACY]: '/privacy',
  [VIEWS.ADMIN]: '/admin',
}

const PUBLIC_VIEWS = new Set([
  VIEWS.SPLASH, VIEWS.LANDING, VIEWS.AUTH, VIEWS.SERVICES, VIEWS.ARTISAN_PROFILE,
  VIEWS.TERMS, VIEWS.PRIVACY, VIEWS.HOW_IT_WORKS, VIEWS.ABOUT, VIEWS.CONTACT,
])

const MODE_STORAGE_KEY = 'fix9ja:mode'
const isBrowser = typeof window !== 'undefined'

export const viewFromPath = (pathname) => {
  if (pathname === '/' || pathname === '') return VIEWS.LANDING
  if (pathname === '/signin' || pathname === '/signup') return VIEWS.AUTH
  if (pathname.startsWith('/artisan/')) return VIEWS.ARTISAN_PROFILE
  if (pathname.startsWith('/chats/')) return VIEWS.CHAT_ACTIVE
  const entry = Object.entries(VIEW_ROUTES).find(([, route]) => route === pathname)
  return entry ? entry[0] : null
}

const pathForView = (viewName, params = {}) => {
  if (viewName === VIEWS.AUTH) {
    const tab = params.tab === 'signup' ? 'signup' : 'signin'
    const search = new URLSearchParams()
    if (params.mode) search.set('mode', params.mode)
    if (params.referral) search.set('referral', params.referral)
    if (params.reason) search.set('reason', params.reason)
    const query = search.toString()
    return `/${tab}${query ? `?${query}` : ''}`
  }
  if (viewName === VIEWS.ARTISAN_PROFILE) {
    const id = params.provider?.id || params.providerId || params.id
    return id ? `/artisan/${encodeURIComponent(id)}` : '/services'
  }
  if (viewName === VIEWS.CHAT_ACTIVE) {
    return params.jobId ? `/chats/${encodeURIComponent(params.jobId)}` : '/chats'
  }
  if (viewName === VIEWS.SERVICES) {
    const search = new URLSearchParams()
    if (params.skill) search.set('skill', params.skill)
    if (params.category) search.set('category', params.category)
    if (params.search) search.set('q', params.search)
    const query = search.toString()
    return `/services${query ? `?${query}` : ''}`
  }
  if (viewName === VIEWS.BILLS && params.tab) {
    return `/bills?tab=${encodeURIComponent(params.tab)}`
  }
  if (viewName === VIEWS.WALLET && (params.openWithdraw || params.openFund)) {
    return `/wallet?open=${params.openWithdraw ? 'withdraw' : 'fund'}`
  }
  return VIEW_ROUTES[viewName] || '/'
}

const getInitialMode = () => {
  if (!isBrowser) return MODES.HOMEOWNER
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY)
    if (saved === MODES.ARTISAN || saved === MODES.HOMEOWNER) return saved
  } catch {}
  return MODES.HOMEOWNER
}

const persistMode = (mode) => {
  if (!isBrowser) return
  try { localStorage.setItem(MODE_STORAGE_KEY, mode) } catch {}
}

export const AppProvider = ({ children }) => {
  const { currentUser, userProfile, providerProfile, authLoading, profileLoading, refreshProfile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [currentMode, setCurrentMode] = useState(getInitialMode)
  const [unreadNotifCount, setUnreadNotifCount] = useState(0)
  const [unreadChatCount, setUnreadChatCount] = useState(0)
  // Splash shows once on the root address, then hands over to landing or
  // the right dashboard. Direct links skip splash completely.
  const [splashDone, setSplashDone] = useState(() => location.pathname !== '/')

  const routeView = viewFromPath(location.pathname)
  const currentView = routeView === VIEWS.LANDING && !splashDone ? VIEWS.SPLASH : (routeView || VIEWS.LANDING)

  const viewParams = useMemo(() => {
    const search = new URLSearchParams(location.search)
    const state = location.state && typeof location.state === 'object' ? location.state : {}
    const params = { ...state }
    if (location.pathname === '/signup') params.tab = 'signup'
    if (location.pathname === '/signin') params.tab = params.tab || 'signin'
    if (search.get('mode')) params.mode = search.get('mode')
    if (search.get('referral')) params.referral = search.get('referral')
    if (search.get('ref')) params.referral = search.get('ref')
    if (search.get('reason')) params.reason = search.get('reason')
    if (search.get('skill')) params.skill = search.get('skill')
    if (search.get('category')) params.category = search.get('category')
    if (search.get('q')) params.search = search.get('q')
    if (search.get('tab')) params.tab = search.get('tab')
    if (search.get('open') === 'withdraw') params.openWithdraw = true
    if (search.get('open') === 'fund') params.openFund = true
    const artisanMatch = location.pathname.match(/^\/artisan\/(.+)$/)
    if (artisanMatch) params.providerId = decodeURIComponent(artisanMatch[1])
    const chatMatch = location.pathname.match(/^\/chats\/(.+)$/)
    if (chatMatch) params.jobId = decodeURIComponent(chatMatch[1])
    return params
  }, [location.pathname, location.search, location.state])

  const goView = useCallback((viewName, params = {}, options = {}) => {
    if (viewName === VIEWS.LANDING || viewName === VIEWS.SPLASH) setSplashDone(true)
    const path = pathForView(viewName, params)
    const samePlace = path === `${location.pathname}${location.search}`
    navigate(path, { replace: Boolean(options.replace) || samePlace, state: params })
    if (!options.keepScroll) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [navigate, location.pathname, location.search])

  const goBack = useCallback((fallbackView = VIEWS.HOME) => {
    if (window.history.length > 1) navigate(-1)
    else goView(fallbackView, {}, { replace: true })
  }, [navigate, goView])

  useEffect(() => {
    const profileMode = userProfile?.activeMode || userProfile?.preferredMode
    if (profileMode && profileMode !== currentMode) {
      setCurrentMode(profileMode)
      persistMode(profileMode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile?.activeMode, userProfile?.preferredMode])

  // Auth guard. Guests stay on public pages. A signed in user who opens
  // sign in or sign up goes to the right dashboard.
  useEffect(() => {
    if (authLoading) return
    if (!currentUser && routeView && !PUBLIC_VIEWS.has(routeView)) {
      const reason = routeView === VIEWS.ADMIN
        ? 'Sign in with the admin account to open the admin panel.'
        : 'Sign in to continue.'
      navigate('/signin?reason=' + encodeURIComponent(reason), { replace: true })
      return
    }
    if (currentUser && routeView === VIEWS.AUTH && !profileLoading && userProfile) {
      const wantsArtisan = userProfile.activeMode === MODES.ARTISAN || userProfile.preferredMode === MODES.ARTISAN
      const target = wantsArtisan
        ? (providerProfile ? '/artisan-home' : '/artisan-setup')
        : '/home'
      navigate(target, { replace: true })
    }
  }, [authLoading, profileLoading, currentUser, userProfile, providerProfile, routeView, navigate])

  useEffect(() => {
    if (authLoading || profileLoading || !currentUser || !userProfile) return
    if (!providerProfile && [VIEWS.ARTISAN_HOME, VIEWS.ARTISAN_JOBS].includes(routeView)) {
      navigate('/artisan-setup', { replace: true })
    }
  }, [authLoading, profileLoading, currentUser, userProfile, providerProfile, routeView, navigate])

  const switchMode = useCallback(async (mode, options = {}) => {
    if (mode !== MODES.HOMEOWNER && mode !== MODES.ARTISAN) return
    if (mode === MODES.ARTISAN && !providerProfile && !options.providerReady) {
      goView(VIEWS.ARTISAN_ONBOARDING)
      return
    }
    setCurrentMode(mode)
    persistMode(mode)
    goView(mode === MODES.HOMEOWNER ? VIEWS.HOME : VIEWS.ARTISAN_HOME)
    if (currentUser?.id) {
      try {
        await updateOwnProfile(currentUser.id, { activeMode: mode, preferredMode: mode })
        await refreshProfile()
        toast.success(mode === MODES.ARTISAN ? 'Switched to Artisan mode' : 'Switched to Homeowner mode')
      } catch (err) {
        console.error('[switchMode] failed to save active mode', err)
        toast.error('Mode changed on this phone but could not save. Please try again.')
      }
    }
  }, [goView, currentUser, providerProfile, refreshProfile])

  const value = {
    currentView, currentMode, viewParams,
    unreadNotifCount, unreadChatCount, setUnreadNotifCount, setUnreadChatCount,
    goView, goBack, switchMode, VIEWS, MODES, isUnknownRoute: routeView === null,
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
