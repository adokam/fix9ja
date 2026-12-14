import React from 'react'
import { Bell } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'
import CountBadge from '../ui/CountBadge'

// Bell at the top. Red badge shows unread job plus account events.
// Chat messages never add to this count. They use the Chats badge.
const NotificationBell = ({ dark = false }) => {
  const { goView, VIEWS } = useApp()
  const { currentUser } = useAuth()
  const { unreadCount } = useNotifications()
  if (!currentUser) return null
  return (
    <button
      type="button"
      onClick={() => goView(VIEWS.NOTIFICATIONS)}
      className={`relative w-11 h-11 flex items-center justify-center rounded-full flex-shrink-0 transition-colors ${
        dark ? 'text-white/80 hover:bg-white/10' : 'text-ink-2 hover:bg-black/5 active:bg-black/10'
      }`}
      aria-label={unreadCount > 0 ? `Open notifications. ${unreadCount} unread` : 'Open notifications'}
    >
      <Bell size={22} strokeWidth={1.8} />
      <CountBadge count={unreadCount} className="absolute top-1 right-0.5" />
    </button>
  )
}

export default NotificationBell
