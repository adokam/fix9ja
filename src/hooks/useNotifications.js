import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { subscribeToNotifications } from '../firebase/db'

export const useNotifications = () => {
  const { currentUser } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [unreadCount,   setUnreadCount]   = useState(0)

  useEffect(() => {
    if (!currentUser) return
    const unsub = subscribeToNotifications(
      currentUser.uid,
      (notifs) => {
        setNotifications(notifs)
        setUnreadCount(notifs.filter((n) => !n.read).length)
      },
      () => {}, // swallow listener errors silently here; UI degrades gracefully
    )
    return unsub
  }, [currentUser])

  return { notifications, unreadCount }
}
