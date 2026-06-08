import { ref, push, set, remove, onValue, off, serverTimestamp, query, orderByChild, limitToLast } from 'firebase/database'
import { rtdb } from './config'

export const sendMessage = (jobId, data) => push(ref(rtdb, `chats/${jobId}/messages`), {...data, ts: serverTimestamp(), read: false})

export const subscribeToAllMessages = (jobId, cb) => {
  const r = query(ref(rtdb, `chats/${jobId}/messages`), orderByChild('ts'), limitToLast(100))
  const h = onValue(r, (s) => { const msgs = []; s.forEach((c) => msgs.push({id: c.key, ...c.val()})); cb(msgs) })
  return () => off(r, 'value', h)
}

export const markMessageRead = (jobId, msgId) => set(ref(rtdb, `chats/${jobId}/messages/${msgId}/read`), true)

export const setTyping = (jobId, uid, isTyping) => {
  const r = ref(rtdb, `chats/${jobId}/typing/${uid}`)
  return isTyping ? set(r, true) : remove(r)
}

export const subscribeToTyping = (jobId, cb) => {
  const r = ref(rtdb, `chats/${jobId}/typing`)
  const h = onValue(r, (s) => { const u = []; s.forEach((c) => { if (c.val() === true) u.push(c.key) }); cb(u) })
  return () => off(r, 'value', h)
}

export const setPresence = (uid, online) => {
  const r = ref(rtdb, `presence/${uid}`)
  return online ? set(r, { online: true, lastSeen: serverTimestamp() }) : remove(r)
}