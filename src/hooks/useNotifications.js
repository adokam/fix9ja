import { useAuth } from '../context/AuthContext'

// Notifications come in a later step.
// The screen stays in place with a clear empty list.
export const useNotifications = () => {
  useAuth()
  return { notifications: [], unreadCount: 0 }
}
