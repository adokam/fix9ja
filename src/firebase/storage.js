import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { storage } from './config'

export const uploadVoiceNote = (jobId, blob, onProgress) => new Promise((resolve, reject) => {
  const storageRef = ref(storage, `voice-notes/${jobId}/${Date.now()}.webm`)
  const task = uploadBytesResumable(storageRef, blob, { contentType: 'audio/webm' })
  task.on('state_changed', (s) => { if(onProgress) onProgress(Math.round((s.bytesTransferred/s.totalBytes)*100)) }, reject, async () => resolve(await getDownloadURL(task.snapshot.ref)))
})

export const uploadAvatar = (uid, blob, onProgress) => new Promise((resolve, reject) => {
  const ext = blob.type === 'image/png' ? 'png' : 'jpg'
  const storageRef = ref(storage, `avatars/${uid}/${Date.now()}.${ext}`)
  const task = uploadBytesResumable(storageRef, blob, { contentType: blob.type })
  task.on('state_changed', (s) => { if(onProgress) onProgress(Math.round((s.bytesTransferred/s.totalBytes)*100)) }, reject, async () => resolve(await getDownloadURL(task.snapshot.ref)))
})
