import { doc, getDoc, getDocs, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, orderBy, limit, onSnapshot, serverTimestamp, increment, arrayUnion, arrayRemove, writeBatch, runTransaction } from 'firebase/firestore'
import { db } from './config'
export { serverTimestamp, increment, arrayUnion, arrayRemove, writeBatch, runTransaction }

export const getUser    = async (uid) => { const s = await getDoc(doc(db,'users',uid)); return s.exists() ? {id:s.id,...s.data()} : null }
export const createUser = (uid, data) => setDoc(doc(db,'users',uid), {...data, createdAt: serverTimestamp(), lastActive: serverTimestamp()})
export const updateUser = (uid, data) => updateDoc(doc(db,'users',uid), {...data, lastActive: serverTimestamp()})
export const subscribeToUser = (uid, cb, onError) => onSnapshot(doc(db,'users',uid), (s) => { if(s.exists()) cb({id:s.id,...s.data()}) }, (err)=>{ console.error('[subscribeToUser]', err); onError?.(err) })

export const getProvider = async (uid) => { const s = await getDoc(doc(db,'providers',uid)); return s.exists() ? {id:s.id,...s.data()} : null }
export const createProvider = (uid, data) => setDoc(doc(db,'providers',uid), {...data, status:'pending', rating:0, reviewCount:0, jobsCompleted:0, totalEarned:0, createdAt:serverTimestamp()})
export const updateProvider = (uid, data) => updateDoc(doc(db,'providers',uid), data)
export const subscribeToProviders = (cb, skillFilter=null) => {
  let q = query(collection(db,'providers'), where('status','==','approved'))
  if (skillFilter) q = query(q, where('skill','==',skillFilter))
  return onSnapshot(q, (s) => cb(s.docs.map((d) => ({id:d.id,...d.data()}))))
}

export const getWallet = async (uid) => { const s = await getDoc(doc(db,'wallets',uid)); return s.exists() ? {id:s.id,...s.data()} : null }
export const subscribeToWallet = (uid, cb, onError) => onSnapshot(doc(db,'wallets',uid), (s) => { if(s.exists()) cb({id:s.id,...s.data()}) }, (err)=>{ console.error('[subscribeToWallet]', err); onError?.(err) })

export const getTransactions = async (uid, lim=20) => { const q = query(collection(db,'transactions'),where('userId','==',uid),orderBy('created_at','desc'),limit(lim)); const s = await getDocs(q); return s.docs.map((d)=>({id:d.id,...d.data()})) }
export const subscribeToTransactions = (uid, cb, onError, lim=20) => { const q = query(collection(db,'transactions'),where('userId','==',uid),orderBy('created_at','desc'),limit(lim)); return onSnapshot(q,(s)=>cb(s.docs.map((d)=>({id:d.id,...d.data()}))), (err)=>{ console.error('[subscribeToTransactions]', err); onError?.(err) }) }

export const createJob = (data) => addDoc(collection(db,'jobs'), {...data, status:'open', createdAt:serverTimestamp()})
export const getJob    = async (jobId) => { const s = await getDoc(doc(db,'jobs',jobId)); return s.exists() ? {id:s.id,...s.data()} : null }
export const updateJob = (jobId, data) => updateDoc(doc(db,'jobs',jobId), data)
// Schedule (or reschedule) an appointment for a job.
// `whenIso` is an ISO-8601 string from a <input type="datetime-local"> field.
// `proposedBy` is the uid of whoever set/changed it.
export const scheduleAppointment = (jobId, whenIso, proposedBy) =>
  updateJob(jobId, {
    scheduledAt:        new Date(whenIso),
    scheduledBy:        proposedBy,
    scheduledUpdatedAt: serverTimestamp(),
  })
export const subscribeToJob = (jobId, cb, onError) => onSnapshot(doc(db,'jobs',jobId), (s) => { if(s.exists()) cb({id:s.id,...s.data()}) }, (err)=>{ console.error('[subscribeToJob]', err); onError?.(err) })
export const subscribeToUserJobs = (uid, cb, onError) => { const q = query(collection(db,'jobs'),where('userId','==',uid),orderBy('createdAt','desc')); return onSnapshot(q,(s)=>cb(s.docs.map((d)=>({id:d.id,...d.data()}))), (err)=>{ console.error('[subscribeToUserJobs]', err); onError?.(err) }) }
export const subscribeToArtisanJobs = (uid, cb, onError) => { const q = query(collection(db,'jobs'),where('artisanId','==',uid),orderBy('createdAt','desc')); return onSnapshot(q,(s)=>cb(s.docs.map((d)=>({id:d.id,...d.data()}))), (err)=>{ console.error('[subscribeToArtisanJobs]', err); onError?.(err) }) }
export const getUserJobs = async (uid) => {
  const [a,b] = await Promise.all([getDocs(query(collection(db,'jobs'),where('userId','==',uid),orderBy('createdAt','desc'))), getDocs(query(collection(db,'jobs'),where('artisanId','==',uid),orderBy('createdAt','desc')))])
  const all = [...a.docs,...b.docs].map((d)=>({id:d.id,...d.data()}))
  const seen = new Set(); return all.filter((j)=>{ if(seen.has(j.id)) return false; seen.add(j.id); return true }).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0))
}

export const createKyc = (uid,data) => setDoc(doc(db,'kyc',uid), {...data, userId:uid, status:'pending', submittedAt:serverTimestamp()})
export const getKyc    = async (uid) => { const s = await getDoc(doc(db,'kyc',uid)); return s.exists() ? {id:s.id,...s.data()} : null }

export const createWithdrawal  = (data) => addDoc(collection(db,'withdrawals'), {...data, status:'pending', createdAt:serverTimestamp()})
export const getUserWithdrawals = async (uid) => { const q = query(collection(db,'withdrawals'),where('userId','==',uid),orderBy('createdAt','desc')); const s = await getDocs(q); return s.docs.map((d)=>({id:d.id,...d.data()})) }

export const subscribeToNotifications = (uid, cb, onError) => { const q = query(collection(db,'notifications'),where('userId','==',uid),orderBy('createdAt','desc'),limit(30)); return onSnapshot(q,(s)=>cb(s.docs.map((d)=>({id:d.id,...d.data()}))), (err)=>{ console.error('[subscribeToNotifications]', err); onError?.(err) }) }
export const markNotificationRead = (id) => updateDoc(doc(db,'notifications',id), {read:true})
export const markAllNotificationsRead = async (uid) => {
  const q = query(collection(db,'notifications'),where('userId','==',uid),where('read','==',false))
  const s = await getDocs(q); const batch = writeBatch(db); s.docs.forEach((d)=>batch.update(d.ref,{read:true})); return batch.commit()
}

export const createReferral = (data) => addDoc(collection(db,'referrals'), {...data, status:'completed', createdAt:serverTimestamp()})
export const findUserByReferralCode = async (code) => { const q = query(collection(db,'users'),where('referralCode','==',code.toUpperCase()),limit(1)); const s = await getDocs(q); if(s.empty) return null; return {id:s.docs[0].id,...s.docs[0].data()} }
export const createDispute = (data) => addDoc(collection(db,'disputes'), {...data, status:'open', createdAt:serverTimestamp()})

/**
 * Persist a Contact form submission so the admin team can review it.
 * The collection rule must allow create from any client (or anon) — see
 * firestore.rules. We deliberately don't require the user to be signed in,
 * because the Contact page is reachable from the public Landing footer.
 */
export const createContactMessage = (data) =>
  addDoc(collection(db,'contact_messages'), { ...data, status:'new', createdAt: serverTimestamp() })

// Fetch the most recent dispute for a job (one job can have at most one open dispute).
export const subscribeToJobDispute = (jobId, cb, onError) => {
  const q = query(collection(db,'disputes'), where('jobId','==',jobId), orderBy('createdAt','desc'), limit(1))
  return onSnapshot(q, (s) => { cb(s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() }) }, (err)=>{ console.error('[subscribeToJobDispute]', err); onError?.(err) })
}
