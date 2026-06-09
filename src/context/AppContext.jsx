import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from './AuthContext'
import { updateUser } from '../firebase/db'

const AppContext = createContext(null)

export const VIEWS = {
  SPLASH:'splash', LANDING:'landing', AUTH:'auth', HOME:'home', ARTISAN_HOME:'artisan_home',
  SERVICES:'services', ARTISAN_PROFILE:'artisan_profile', CHAT:'chat', CHAT_ACTIVE:'chat_active',
  WALLET:'wallet', BILLS:'bills', ACCOUNT:'account', NOTIFICATIONS:'notifications',
  BOOKINGS:'bookings', ARTISAN_JOBS:'artisan_jobs', REFERRAL:'referral', KYC:'kyc',
}

export const MODES = { HOMEOWNER:'homeowner', ARTISAN:'artisan' }

export const AppProvider = ({ children }) => {
  const { currentUser, userProfile } = useAuth()

  const [currentView, setCurrentView] = useState(VIEWS.SPLASH)
  const [currentMode, setCurrentMode] = useState(MODES.HOMEOWNER)
  const [viewParams,  setViewParams]  = useState({})
  const [unreadNotifCount, setUnreadNotifCount] = useState(0)
  const [unreadChatCount,  setUnreadChatCount]  = useState(0)

  const goView = useCallback((viewName, params={}) => {
    setViewParams(params); setCurrentView(viewName)
    window.scrollTo({ top:0, behavior:'instant' })
  }, [])

  // Hydrate the local mode from the persisted profile whenever it changes
  // (e.g. login, fresh page load, profile-doc update from another device).
  useEffect(() => {
    if (userProfile?.activeMode && userProfile.activeMode !== currentMode) {
      setCurrentMode(userProfile.activeMode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile?.activeMode])

  // Switch role mode. Updates local state immediately, persists to Firestore
  // in the background, and navigates to the relevant home screen. If the
  // Firestore write fails the local UI still works for this session.
  const switchMode = useCallback(async (mode) => {
    if (mode !== MODES.HOMEOWNER && mode !== MODES.ARTISAN) return
    setCurrentMode(mode)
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
