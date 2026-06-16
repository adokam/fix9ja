const CLOUDINARY_CLOUD_NAME = 'dhugwy8a0'
const CLOUDINARY_UPLOAD_PRESET = 'fix9ja_avatar'
const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`

const getCloudinaryUploadUrl = () => {
  const url = new URL(CLOUDINARY_UPLOAD_URL)
  // Keep the preset in the request URL as a defensive fallback, while also
  // sending it in FormData below. Cloudinary accepts unsigned upload params
  // from either place, and this prevents a missing-preset failure if a browser
  // or extension tampers with multipart fields.
  url.searchParams.set('upload_preset', CLOUDINARY_UPLOAD_PRESET)
  return url.toString()
}

/**
 * Upload an avatar image to Cloudinary using the unsigned preset.
 * Returns Cloudinary's `secure_url`; callers save that URL as `photoURL`.
 */
export const uploadAvatar = (uid, file, onProgress) => new Promise((resolve, reject) => {
  if (!(file instanceof Blob)) {
    reject(new Error('No image file selected'))
    return
  }

  const form = new FormData()
  form.append('file', file, file.name || `avatar-${uid || Date.now()}`)
  form.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)

  const preset = form.get('upload_preset')
  if (preset !== CLOUDINARY_UPLOAD_PRESET) {
    reject(new Error('Cloudinary upload preset is missing or incorrect'))
    return
  }

  const uploadUrl = getCloudinaryUploadUrl()

  // Required debug proof: confirm the exact multipart fields before sending.
  if (typeof console !== 'undefined') {
    console.log('[uploadAvatar] Cloudinary URL', uploadUrl)
    console.log('[uploadAvatar] upload_preset present', preset === CLOUDINARY_UPLOAD_PRESET, preset)
    for (const [key, value] of form.entries()) {
      console.log('[uploadAvatar] FormData', key, value instanceof Blob ? `<Blob ${value.size}b ${value.type}>` : value)
    }
  }

  const xhr = new XMLHttpRequest()
  xhr.open('POST', uploadUrl)
  // Do not set Content-Type manually. The browser must add the multipart
  // boundary so Cloudinary receives both `upload_preset` and `file`.
  xhr.upload.onprogress = (event) => {
    if (onProgress && event.lengthComputable) {
      onProgress(Math.round((event.loaded / event.total) * 100))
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