import React, {
  createContext, useCallback, useContext, useEffect, useRef, useState,
} from 'react'
import { useAuth } from './AuthContext'
import {
  fetchNotifications, fetchUnreadCounts, markNotificationRead,
  markAllNotificationsRead, markChatRead,
  subscribeToNotifications, subscribeToMyMessages,
} from '../supabase/notifications'

// One shared source for the bell badge plus the chat badge.
// Every screen reads the same counts so badges always agree.
// Counts belong to the account. Mode switching never splits them.
const NotificationsContext = createContext(null)

export const NotificationsProvider = ({ children }) => {
  const { currentUser } = useAuth()
  const userId = currentUser?.id || null

  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [unreadChatCount, setUnreadChatCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const timerRef = useRef(null)
  const userIdRef = useRef(null)
  userIdRef.current = userId

  const refresh = useCallback(async () => {
    const id = userIdRef.current
    if (!id) {
      setNotifications([])
      setUnreadCount(0)
      setUnreadChatCount(0)
      setLoadError('')
      return
    }
    try {
      const [list, counts] = await Promise.all([
        fetchNotifications(id),
        fetchUnreadCounts(id),
      ])
      if (userIdRef.current !== id) return
      setNotifications(list)
      setUnreadCount(counts.unreadNotifications)
      setUnreadChatCount(counts.unreadChats)
      setLoadError('')
    } catch (err) {
      console.error('[Notifications] load failed', err)
      if (userIdRef.current === id) {
        setLoadError('Notifications could not load. Please check your network then try again.')
      }
    } finally {
      if (userIdRef.current === id) setLoading(false)
    }
  }, [])

  const refreshSoon = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => { refresh() }, 250)
  }, [refresh])

  useEffect(() => {
    if (!userId) {
      setNotifications([])
      setUnreadCount(0)
      setUnreadChatCount(0)
      setLoading(false)
      setLoadError('')
      return undefined
    }
    setLoading(true)
    refresh()
    let offNotifications = () => {}
    let offMessages = () => {}
    try {
      offNotifications = subscribeToNotifications(userId, refreshSoon)
      offMessages = subscribeToMyMessages(refreshSoon)
    } catch (err) {
      console.error('[Notifications] realtime failed', err)
    }
    return () => {
      offNotifications()
      offMessages()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [userId, refresh, refreshSoon])

  const markRead = useCallback(async (notificationId) => {
    const saved = await markNotificationRead(notificationId)
    setNotifications((prev) => prev.map((row) => (
      row.id === saved.id ? { ...row, read: true } : row
    )))
    setUnreadCount((prev) => Math.max(0, prev - 1))
    refreshSoon()
    return saved
  }, [refreshSoon])

  const markAllRead = useCallback(async () => {
    const id = userIdRef.current
    if (!id) return 0
    const changed = await markAllNotificationsRead(id)
    setNotifications((prev) => prev.map((row) => ({ ...row, read: true })))
    setUnreadCount(0)
    refreshSoon()
    return changed
  }, [refreshSoon])

  const markChatAsRead = useCallback(async (jobId) => {
    const id = userIdRef.current
    if (!id || !jobId) return 0
    const changed = await markChatRead(jobId, id)
    if (changed > 0) {
      setUnreadChatCount((prev) => Math.max(0, prev - changed))
    }
    refreshSoon()
    return changed
  }, [refreshSoon])

  const value = {
    notifications,
    unreadCount,
    unreadChatCount,
    loading,
    loadError,
    refresh,
    markRead,
    markAllRead,
    markChatAsRead,
  }
  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  )
}

export const useNotifications = () => {
  const ctx = useContext(NotificationsContext)
  if (!ctx) throw new Error('useNotifications must be used inside NotificationsProvider')
  return ctx
}
