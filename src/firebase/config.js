import { initializeApp, getApps } from 'firebase/app'
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getDatabase } from 'firebase/database'
import { getStorage } from 'firebase/storage'

const required = [
  'VITE_FIREBASE_API_KEY','VITE_FIREBASE_AUTH_DOMAIN','VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET','VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID','VITE_FIREBASE_DATABASE_URL'
]
const missing = required.filter((k) => !import.meta.env[k])
const hasFirebaseConfig = missing.length === 0

if (!hasFirebaseConfig) {
  console.warn('[firebase] Missing Firebase environment variables:', missing.join(', '))
}

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
  databaseURL:       import.meta.env.VITE_FIREBASE_DATABASE_URL,
}

const app     = hasFirebaseConfig ? (getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]) : null
const auth    = app ? getAuth(app) : null
const db      = app ? getFirestore(app) : null
const rtdb    = app ? getDatabase(app) : null
const storage = app ? getStorage(app) : null

// Persist the auth session across browser restarts / tab minimisation.
// Without this an in-app reload can drop the user back to the login screen.
if (auth) {
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('[firebase] could not set local persistence', err)
  })
}

export { app, auth, db, rtdb, storage, hasFirebaseConfig, missing }
