import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured, supabaseConfigMessage } from '../supabase/client'
import { fetchProfile, fetchOwnProvider } from '../supabase/profiles'

const AuthContext = createContext(null)
const INACTIVITY_MS = 20 * 60 * 1000
const LAST_ACTIVITY_KEY = 'fix9ja:lastActivity'

// Screens built before the Supabase switch read currentUser.uid.
// Keep uid as an alias of the Supabase user id so those screens keep working.
const normalizeUser = (user) => {
  if (!user) return null
  return { ...user, uid: user.id }
}

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(undefined)
  const [userProfile, setUserProfile] = useState(null)
  const [providerProfile, setProviderProfile] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState(null)

  const activityTimer = useRef(null)
  const trackingOn = useRef(false)
  const currentUserRef = useRef(null)

  const signOut = useCallback(async () => {
    try { localStorage.removeItem(LAST_ACTIVITY_KEY) } catch {}
    if (supabase) await supabase.auth.signOut()
  }, [])

  const markActivity = useCallback(() => {
    try { localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now())) } catch {}
    if (activityTimer.current) clearTimeout(activityTimer.current)
    activityTimer.current = setTimeout(() => { signOut() }, INACTIVITY_MS)
  }, [signOut])

  const checkInactivity = useCallback(() => {
    try {
      const last = parseInt(localStorage.getItem(LAST_ACTIVITY_KEY) || '0', 10)
      if (last && Date.now() - last > INACTIVITY_MS) {
        signOut()
        return true
      }
    } catch {}
    return false
  }, [signOut])

  const handleVisibility = useCallback(() => {
    if (document.visibilityState === 'visible' && !checkInactivity()) {
      markActivity()
    }
  }, [checkInactivity, markActivity])

  const startTracking = useCallback(() => {
    if (trackingOn.current) return
    trackingOn.current = true
    const events = ['click', 'keydown', 'touchstart', 'scroll']
    events.forEach((e) => window.addEventListener(e, markActivity, { passive: true }))
    document.addEventListener('visibilitychange', handleVisibility)
    if (!checkInactivity()) markActivity()
  }, [checkInactivity, handleVisibility, markActivity])

  const stopTracking = useCallback(() => {
    if (!trackingOn.current) return
    trackingOn.current = false
    if (activityTimer.current) clearTimeout(activityTimer.current)
    const events = ['click', 'keydown', 'touchstart', 'scroll']
    events.forEach((e) => window.removeEventListener(e, markActivity))
    document.removeEventListener('visibilitychange', handleVisibility)
  }, [handleVisibility, markActivity])

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setUserProfile(null)
      setProviderProfile(null)
      return null
    }
    setProfileLoading(true)
    try {
      const [profile, provider] = await Promise.all([
        fetchProfile(userId),
        fetchOwnProvider(userId),
      ])
      if (currentUserRef.current?.id !== userId) return null
      setUserProfile(profile)
      setProviderProfile(provider)
      setProfileError(profile ? null : 'Your profile could not be found. Please sign out then sign in again.')
      return profile
    } catch (err) {
      console.error('[AuthContext] profile load failed', err)
      if (currentUserRef.current?.id === userId) {
        setProfileError('Your profile could not load. Please check your network then try again.')
      }
      return null
    } finally {
      if (currentUserRef.current?.id === userId) setProfileLoading(false)
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    const userId = currentUserRef.current?.id
    if (!userId) return null
    return loadProfile(userId)
  }, [loadProfile])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setCurrentUser(null)
      setAuthLoading(false)
      return undefined
    }

    let alive = true

    const applySession = async (session) => {
      const user = normalizeUser(session?.user || null)
      currentUserRef.current = user
      if (!alive) return
      setCurrentUser(user)
      if (user) {
        startTracking()
        await loadProfile(user.id)
      } else {
        setUserProfile(null)
        setProviderProfile(null)
        setProfileError(null)
        stopTracking()
      }
      if (alive) setAuthLoading(false)
    }

    supabase.auth.getSession()
      .then(({ data }) => applySession(data.session))
      .catch((err) => {
        console.error('[AuthContext] session load failed', err)
        if (alive) {
          setCurrentUser(null)
          setAuthLoading(false)
        }
      })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => { applySession(session) }, 0)
    })

    return () => {
      alive = false
      listener.subscription.unsubscribe()
      stopTracking()
    }
  }, [loadProfile, startTracking, stopTracking])

  const mergedProfile = userProfile
    ? {
        ...userProfile,
        skill: providerProfile?.skill || null,
        bio: providerProfile?.bio || null,
        rating: providerProfile?.rating || 0,
        reviewCount: providerProfile?.reviewCount || 0,
        jobsCompleted: providerProfile?.jobsCompleted || 0,
        providerStatus: providerProfile?.status || null,
      }
    : null

  const value = {
    currentUser,
    userProfile: mergedProfile,
    providerProfile,
    walletData: null,
    authLoading,
    profileLoading,
    profileError,
    configError: isSupabaseConfigured ? null : supabaseConfigMessage,
    refreshProfile,
    signOut,
    isAuthenticated: !!currentUser,
    isAdmin: userProfile?.role === 'admin',
    isArtisan: userProfile?.activeMode === 'artisan',
    isKycVerified: userProfile?.kycStatus === 'verified',
    isSuspended: userProfile?.suspended === true,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
