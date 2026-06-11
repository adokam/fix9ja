import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, browserLocalPersistence, setPersistence, onAuthStateChanged, updateProfile } from 'firebase/auth'
import { auth } from './config'

// Persist auth across browser restarts and tab minimisation. The
// 20-minute inactivity auto-logout is handled in AuthContext.
export const setSessionPersistence  = () => setPersistence(auth, browserLocalPersistence)
export const registerUser           = async (email, password) => { await setSessionPersistence(); return createUserWithEmailAndPassword(auth, email, password) }
export const loginUser              = async (email, password) => { await setSessionPersistence(); return signInWithEmailAndPassword(auth, email, password) }
export const logoutUser             = () => signOut(auth)
export const resetPassword          = (email) => sendPasswordResetEmail(auth, email)
export const updateDisplayName      = (user, displayName) => updateProfile(user, { displayName })
export const subscribeToAuthChanges = (callback) => onAuthStateChanged(auth, callback)
export const getIdToken             = async () => { const user = auth.currentUser; if (!user) return null; return user.getIdToken() }
