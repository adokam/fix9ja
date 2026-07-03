const CLOUDINARY_CLOUD_NAME = 'dhugwy8a0'
const CLOUDINARY_UPLOAD_PRESET = 'fix9ja_avatar'
const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`
const UPLOAD_TIMEOUT_MS = 45000

const getCloudinaryUploadUrl = () => {
  const url = new URL(CLOUDINARY_UPLOAD_URL)
  // Keep the preset in the request URL as a defensive fallback, while also
  // sending it in FormData below. Cloudinary accepts unsigned upload params
  // from either place, and this prevents a missing-preset failure if a browser
  // or extension tampers with multipart fields.
  url.searchParams.set('upload_preset', CLOUDINARY_UPLOAD_PRESET)
  return url.toString()
}

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result)
  reader.onerror = () => reject(new Error('Could not read the selected image'))
  reader.readAsDataURL(file)
})

const buildUploadForm = (fileValue) => {
  const form = new FormData()
  form.append('file', fileValue)
  form.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)
  return form
}

const parseCloudinaryResponse = async (response) => {
  const text = await response.text()
  let data = {}

  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    throw new Error('Cloudinary returned an unreadable response')
  }

  if (!response.ok || !data.secure_url) {
    throw new Error(data?.error?.message || `Cloudinary upload failed (${response.status})`)
  }

  return data.secure_url
}

const postToCloudinary = async (form) => {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS)

  try {
    const response = await fetch(getCloudinaryUploadUrl(), {
      method: 'POST',
      body: form,
      signal: controller.signal,
    })
    return await parseCloudinaryResponse(response)
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Upload timed out. Please try again with a smaller image or stronger network.')
    }
    throw err
  } finally {
    window.clearTimeout(timeout)
  }
}

/**
 * Upload an avatar image to Cloudinary using the unsigned preset.
 * Returns Cloudinary's `secure_url`; callers save that URL as `photoURL`.
 */
export const uploadAvatar = async (uid, file, onProgress) => {
  if (!(file instanceof Blob)) {
    throw new Error('No image file selected')
  }

  const safeName = file.name || `avatar-${uid || Date.now()}.jpg`
  const namedFile = file instanceof File ? file : new File([file], safeName, { type: file.type || 'image/jpeg' })
  const multipartForm = new FormData()
  multipartForm.append('file', namedFile, safeName)
  multipartForm.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)

  const preset = multipartForm.get('upload_preset')
  if (preset !== CLOUDINARY_UPLOAD_PRESET) {
    throw new Error('Cloudinary upload preset is missing or incorrect')
  }

  if (typeof console !== 'undefined') {
    console.info('[uploadAvatar] Starting Cloudinary upload', {
      cloudName: CLOUDINARY_CLOUD_NAME,
      presetPresent: preset === CLOUDINARY_UPLOAD_PRESET,
      fileType: namedFile.type,
      fileSize: namedFile.size,
    })
  }

  try {
    onProgress?.(15)
    const url = await postToCloudinary(multipartForm)
    onProgress?.(100)
    return url
  } catch (firstErr) {
    console.warn('[uploadAvatar] Multipart upload failed. Retrying with base64 payload.', firstErr)

    try {
      onProgress?.(35)
      const dataUrl = await readFileAsDataUrl(namedFile)
      onProgress?.(55)
      const fallbackForm = buildUploadForm(dataUrl)
      const url = await postToCloudinary(fallbackForm)
      onProgress?.(100)
      return url
    } catch (secondErr) {
      console.error('[uploadAvatar] Cloudinary upload failed after retry', secondErr)
      throw new Error(secondErr?.message || firstErr?.message || 'Avatar upload failed. Please try another image.')
    }
  }
}