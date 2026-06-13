import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { storage } from './config'

export const uploadVoiceNote = (jobId, blob, onProgress) => new Promise((resolve, reject) => {
  const storageRef = ref(storage, `voice-notes/${jobId}/${Date.now()}.webm`)
  const task = uploadBytesResumable(storageRef, blob, { contentType: 'audio/webm' })
  task.on('state_changed', (s) => { if(onProgress) onProgress(Math.round((s.bytesTransferred/s.totalBytes)*100)) }, reject, async () => resolve(await getDownloadURL(task.snapshot.ref)))
})

/**
 * Upload an avatar image to Cloudinary using an unsigned upload preset.
 * Firebase Storage is intentionally NOT used here because the project does
 * not have an active Storage bucket. Returns the resulting `secure_url`,
 * which callers persist as `photoURL` on the user's Firestore document.
 *
 * `onProgress` is invoked with an integer 0-100 as the file uploads, so the
 * existing progress indicator in <AvatarUpload /> keeps working.
 */
const CLOUDINARY_CLOUD_NAME    = 'dhugwy8a0'
const CLOUDINARY_UPLOAD_PRESET = 'fix9ja_avatar'
const CLOUDINARY_UPLOAD_URL    = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`

export const uploadAvatar = (uid, blob, onProgress) => new Promise((resolve, reject) => {
  if (!(blob instanceof Blob)) {
    reject(new Error('No image file selected'))
    return
  }

  const form = new FormData()
  form.append('upload_preset', 'fix9ja_avatar')
  form.append('file', blob, blob.name || `avatar-${uid || Date.now()}`)

  const preset = form.get('upload_preset')
  if (preset !== CLOUDINARY_UPLOAD_PRESET) {
    reject(new Error('Cloudinary upload preset is missing or incorrect'))
    return
  }

  // Debug: confirm upload_preset is actually attached to the request body.
  // (Some unsigned presets reject extra params like `folder`, so we keep the
  //  payload minimal: just file + upload_preset.)
  if (typeof console !== 'undefined') {
    console.log('[uploadAvatar] Cloudinary URL', CLOUDINARY_UPLOAD_URL)
    console.log('[uploadAvatar] upload_preset present', preset === CLOUDINARY_UPLOAD_PRESET, preset)
    for (const [k, v] of form.entries()) {
      console.log('[uploadAvatar] FormData', k, v instanceof Blob ? `<Blob ${v.size}b ${v.type}>` : v)
    }
  }

  const xhr = new XMLHttpRequest()
  xhr.open('POST', CLOUDINARY_UPLOAD_URL)
  // Do not set Content-Type manually. The browser must add the multipart
  // boundary so Cloudinary receives both `upload_preset` and `file`.
  xhr.upload.onprogress = (e) => {
    if (onProgress && e.lengthComputable) {
      onProgress(Math.round((e.loaded / e.total) * 100))
    }
  }
  xhr.onerror = () => reject(new Error('Network error while uploading avatar'))
  xhr.onload = () => {
    try {
      const data = JSON.parse(xhr.responseText || '{}')
      if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
        resolve(data.secure_url)
      } else {
        console.error('[uploadAvatar] Cloudinary error', xhr.status, data)
        reject(new Error(data?.error?.message || 'Cloudinary upload failed'))
      }
    } catch (err) {
      reject(err)
    }
  }
  xhr.send(form)
})
