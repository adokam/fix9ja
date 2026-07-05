import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, browserLocalPersistence, setPersistence, onAuthStateChanged, updateProfile } from 'firebase/auth'
import { auth } from './config'

const firebaseUnavailable = () => Object.assign(
  new Error('App configuration is missing. Please add the Firebase environment variables to this deployment.'),
  { code: 'app/missing-firebase-config' }
)

// Persist auth across browser restarts and tab minimisation. The
// 20-minute inactivity auto-logout is handled in AuthContext.
export const setSessionPersistence  = () => auth ? setPersistence(auth, browserLocalPersistence) : Promise.reject(firebaseUnavailable())
export const registerUser           = async (email, password) => { if (!auth) throw firebaseUnavailable(); await setSessionPersistence(); return createUserWithEmailAndPassword(auth, email, password) }
export const loginUser              = async (email, password) => { if (!auth) throw firebaseUnavailable(); await setSessionPersistence(); return signInWithEmailAndPassword(auth, email, password) }
export const logoutUser             = () => auth ? signOut(auth) : Promise.resolve()
export const resetPassword          = (email) => auth ? sendPasswordResetEmail(auth, email) : Promise.reject(firebaseUnavailable())
export const updateDisplayName      = (user, displayName) => user ? updateProfile(user, { displayName }) : Promise.reject(firebaseUnavailable())
export const subscribeToAuthChanges = (callback) => {
  if (!auth) {
    callback(null)
    return () => {}
  }
  return onAuthStateChanged(auth, callback)
}
export const getIdToken             = async () => { const user = auth?.currentUser; if (!user) return null; return user.getIdToken() }
