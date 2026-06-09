import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { subscribeToAuthChanges, logoutUser } from '../firebase/auth'
import { subscribeToUser, subscribeToWallet } from '../firebase/db'

const AuthContext = createContext(null)
const INACTIVITY_MS = 20 * 60 * 1000

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(undefined)
  const [userProfile, setUserProfile] = useState(null)
  const [walletData,  setWalletData]  = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const activityTimer  = useRef(null)
  const profileUnsub   = useRef(null)
  const walletUnsub    = useRef(null)

  const resetTimer = () => {
    if (activityTimer.current) clearTimeout(activityTimer.current)
    activityTimer.current = setTimeout(() => logoutUser(), INACTIVITY_MS)
  }

  const startTracking = () => {
    const events = ['click','keydown','touchstart','scroll']
    events.forEach((e) => window.addEventListener(e, resetTimer, { passive: true }))
    resetTimer()
  }

  const stopTracking = () => {
    if (activityTimer.current) clearTimeout(activityTimer.current)
    const events = ['click','keydown','touchstart','scroll']
    events.forEach((e) => window.removeEventListener(e, resetTimer))
  }

  useEffect(() => {
    const unsub = subscribeToAuthChanges((user) => {
      setCurrentUser(user); setAuthLoading(false)
      if (profileUnsub.current) profileUnsub.current()
      if (walletUnsub.current)  walletUnsub.current()
      if (user) {
        profileUnsub.current = subscribeToUser(user.uid, setUserProfile)
        walletUnsub.current  = subscribeToWallet(user.uid, setWalletData)
        startTracking()
      } else {
        setUserProfile(null); setWalletData(null); stopTracking()
      }
    })
    return () => { unsub(); stopTracking(); if(profileUnsub.current) profileUnsub.current(); if(walletUnsub.current) walletUnsub.current() }
  }, [])

  const value = {
    currentUser, userProfile, walletData, authLoading,
    isAuthenticated: !!currentUser,
    isAdmin:         userProfile?.role === 'admin',
    // `isArtisan` is driven by the user-selected mode (persisted on the profile
    // as `activeMode`). Falls back to role-based detection for legacy users who
    // signed up before the mode switcher existed.
    isArtisan: userProfile?.activeMode
      ? userProfile.activeMode === 'artisan'
      : ['provider','artisan','provider_pending'].includes(userProfile?.role),
    isKycVerified:   userProfile?.kycStatus === 'verified',
    isSuspended:     userProfile?.suspended === true,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
