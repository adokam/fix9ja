import { getMessaging, getToken, onMessage } from 'firebase/messaging'
import { app } from './config'
import { updateUser } from './db'

export const initFCM = async (uid) => {
  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return null
    const messaging = getMessaging(app)
    const token = await getToken(messaging, { vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY })
    if (token && uid) await updateUser(uid, { fcmToken: token })
    return token
  } catch { return null }
}

export const onForegroundMessage = (cb) => {
  try { const messaging = getMessaging(app); return onMessage(messaging, cb) }
  catch { return () => {} }
}
