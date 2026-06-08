import React, { createContext, useContext, useState, useCallback } from 'react'

const AppContext = createContext(null)

export const VIEWS = {
  SPLASH:'splash', LANDING:'landing', AUTH:'auth', HOME:'home', ARTISAN_HOME:'artisan_home',
  SERVICES:'services', ARTISAN_PROFILE:'artisan_profile', CHAT:'chat', CHAT_ACTIVE:'chat_active',
  WALLET:'wallet', BILLS:'bills', ACCOUNT:'account', NOTIFICATIONS:'notifications',
  BOOKINGS:'bookings', ARTISAN_JOBS:'artisan_jobs', REFERRAL:'referral', KYC:'kyc',
}

export const MODES = { HOMEOWNER:'homeowner', ARTISAN:'artisan' }

export const AppProvider = ({ children }) => {
  const [currentView, setCurrentView] = useState(VIEWS.SPLASH)
  const [currentMode, setCurrentMode] = useState(MODES.HOMEOWNER)
  const [viewParams,  setViewParams]  = useState({})
  const [unreadNotifCount, setUnreadNotifCount] = useState(0)
  const [unreadChatCount,  setUnreadChatCount]  = useState(0)

  const goView = useCallback((viewName, params={}) => {
    setViewParams(params); setCurrentView(viewName)
    window.scrollTo({ top:0, behavior:'instant' })
  }, [])

  const switchMode = useCallback((mode) => {
    setCurrentMode(mode)
    goView(mode === MODES.HOMEOWNER ? VIEWS.HOME : VIEWS.ARTISAN_HOME)
  }, [goView])

  const value = { currentView, currentMode, viewParams, unreadNotifCount, unreadChatCount, setUnreadNotifCount, setUnreadChatCount, goView, switchMode, VIEWS, MODES }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
