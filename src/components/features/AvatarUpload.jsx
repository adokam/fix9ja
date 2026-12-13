import React, { useRef, useState } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import Avatar from '../ui/Avatar'
import { uploadAvatar } from '../../lib/cloudinary'
import { updateOwnProfile, syncOwnProviderPhoto } from '../../supabase/profiles'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const MAX_BYTES        = 5 * 1024 * 1024   // 5 MB
const ALLOWED_MIME     = ['image/jpeg', 'image/png', 'image/webp']

/**
 * AvatarUpload displays the current user's avatar with a small camera
 * badge. Tapping the badge opens the system file picker; the selected
 * image is uploaded to Cloudinary via `uploadAvatar` and the
 * resulting URL is saved to the profile row as photo_url.
 *
 * The component is intentionally self-contained so it can be dropped into
 * any screen (Account, KYC, onboarding) without extra wiring.
 */
const AvatarUpload = ({ size = 'xl' }) => {
  const { currentUser, userProfile, refreshProfile } = useAuth()
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [progress,  setProgress]  = useState(0)
  // Shows the new photo at once. The saved address wins over the
  // profile in context until the refresh lands.
  const [localPhoto, setLocalPhoto] = useState(null)

  const handleSelect = async (e) => {
    const file = e.target.files?.[0]
    // Reset so the same file can be picked again later.
    e.target.value = ''
    if (!file || !currentUser) return

    if (!ALLOWED_MIME.includes(file.type)) {
      toast.error('Please choose a JPG or PNG or WebP image.')
      return
    }
    if (file.size > MAX_BYTES) {
      toast.error('Image is too large. Max size is 5 MB.')
      return
    }

    setUploading(true)
    setProgress(0)
    const preview = URL.createObjectURL(file)
    setLocalPhoto(preview)
    try {
      const url = await uploadAvatar(currentUser.id, file, setProgress)
      const saved = await updateOwnProfile(currentUser.id, { photoURL: url })
      setLocalPhoto(saved?.photoURL || url)
      try {
        await syncOwnProviderPhoto(currentUser.id, url)
      } catch (syncErr) {
        console.error('[AvatarUpload] provider photo sync failed', syncErr)
      }
      await refreshProfile()
      toast.success('Profile photo updated')
    } catch (err) {
      setLocalPhoto(null)
      console.error('[AvatarUpload]', err)
      toast.error(err?.message || 'Could not upload photo. Please try again.')
    } finally {
      URL.revokeObjectURL(preview)
      setUploading(false)
      setProgress(0)
    }
  }

  return (
    <div className="relative inline-flex">
      <Avatar
        src={localPhoto || userProfile?.photoURL || userProfile?.avatarUrl}
        name={userProfile?.fullName}
        size={size}
      />

      {/* Upload progress overlay */}
      {uploading && (
        <div className="absolute inset-0 rounded-full bg-black/45 flex items-center justify-center text-white">
          <div className="flex flex-col items-center gap-1">
            <Loader2 size={20} className="animate-spin" />
            <span className="text-2xs font-bold">{progress}%</span>
          </div>
        </div>
      )}

      {/* Camera badge button */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        aria-label="Change profile photo"
        className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-navy text-white flex items-center justify-center border-2 border-white shadow-md active:scale-95 transition-transform disabled:opacity-60"
      >
        <Camera size={15} strokeWidth={2} />
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleSelect}
        className="hidden"
      />
    </div>
  )
}

export default AvatarUpload