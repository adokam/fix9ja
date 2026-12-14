import React, { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { ImagePlus, X } from 'lucide-react'
import Modal from '../ui/Modal'
import Spinner from '../ui/Spinner'
import Avatar from '../ui/Avatar'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { NIGERIAN_STATES } from '../../utils/constants'
import { createJob, uploadJobPhotos, saveJobPhotoPaths } from '../../supabase/jobs'

// Direct booking form for one picked artisan.
// Homeowner fills description, address, date, time plus photos.
// Expected budget only guides the quote. It never locks the price.
const BookingModal = ({ open, onClose, provider }) => {
  const { currentUser, userProfile } = useAuth()
  const { goView, VIEWS } = useApp()

  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('')
  const [area, setArea] = useState('')
  const [state, setState] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [budget, setBudget] = useState('')
  const [photos, setPhotos] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])

  useEffect(() => {
    if (open) {
      setState(userProfile?.state || provider?.state || '')
      setError('')
    }
  }, [open, userProfile?.state, provider?.state])

  useEffect(() => () => {
    photos.forEach((photo) => URL.revokeObjectURL(photo.preview))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!provider) return null

  const addPhotos = (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    const images = files.filter((file) => file.type.startsWith('image/'))
    if (images.length !== files.length) {
      setError('Only image files can be added as job photos.')
    }
    setPhotos((prev) => {
      const next = [...prev]
      images.forEach((file) => {
        if (next.length < 5) next.push({ file, preview: URL.createObjectURL(file) })
      })
      if (prev.length + images.length > 5) {
        setError('You can add up to 5 photos.')
      }
      return next
    })
  }

  const removePhoto = (index) => {
    setPhotos((prev) => {
      const next = [...prev]
      const [removed] = next.splice(index, 1)
      if (removed) URL.revokeObjectURL(removed.preview)
      return next
    })
  }

  const validate = () => {
    if (description.trim().length < 10) return 'Describe the work in a few words. At least 10 characters.'
    if (address.trim().length < 5) return 'Enter the address where the work will happen.'
    if (!date) return 'Pick a date for the work.'
    if (date < today) return 'Date cannot be in the past.'
    if (!time) return 'Pick a time for the work.'
    if (budget && (isNaN(Number(budget)) || Number(budget) < 0)) {
      return 'Expected budget must be a valid amount.'
    }
    return ''
  }

  const handleSubmit = async () => {
    const problem = validate()
    if (problem) { setError(problem); return }
    if (!currentUser || !userProfile) {
      onClose()
      goView(VIEWS.AUTH, { tab: 'signin', reason: 'Sign in to book an artisan.' })
      return
    }
    if (provider.id === currentUser.id) {
      setError('You cannot book yourself. Pick another artisan.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const job = await createJob({
        homeownerId: currentUser.id,
        artisanId: provider.id,
        skill: provider.skill || 'Service',
        description,
        address,
        state,
        area,
        scheduledDate: date,
        scheduledTime: time,
        expectedBudget: budget ? Number(budget) : null,
      })

      let photoWarning = ''
      if (photos.length > 0) {
        try {
          const paths = await uploadJobPhotos(job.id, photos.map((p) => p.file))
          await saveJobPhotoPaths(job.id, paths)
        } catch (photoErr) {
          if (photoErr.savedPaths?.length > 0) {
            try { await saveJobPhotoPaths(job.id, photoErr.savedPaths) } catch {}
          }
          photoWarning = photoErr.message
        }
      }

      onClose()
      if (photoWarning) {
        toast.error(photoWarning)
      } else {
        toast.success('Booking sent. The artisan will send a quote after seeing your job.')
      }
      goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })
    } catch (err) {
      console.error('[BookingModal] create job failed', err)
      setError(
        String(err.message || '').includes('block is in place')
          ? 'This booking cannot go through because a block is in place between you two.'
          : err.message || 'Booking could not be sent. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  const labelClass = 'block text-sm font-bold text-ink mb-1.5'
  const hintClass = 'text-xs text-ink-4 mt-1'

  return (
    <Modal open={open} onClose={onClose} title={`Book ${provider.fullName?.split(' ')[0] || 'Artisan'}`} showHandle showClose fullHeight>
      <div className="overflow-y-auto px-5 pb-6 flex flex-col gap-4">
        <div className="flex items-center gap-3 bg-surface rounded-md p-3">
          <Avatar name={provider.fullName} src={provider.avatarUrl} size="md" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink truncate">{provider.fullName}</p>
            <p className="text-xs text-ink-3 truncate">
              {provider.skill}{provider.serviceArea ? ` · ${provider.serviceArea}` : ''}{provider.state ? `, ${provider.state}` : ''}
            </p>
          </div>
        </div>

        <p className="text-sm text-ink-2 leading-relaxed">
          Describe the work well. Add clear photos. The artisan will send a quote after seeing your job.
          You can negotiate in chat before you accept any quote.
        </p>

        <div>
          <label className={labelClass} htmlFor="booking-description">What work do you need?</label>
          <textarea
            id="booking-description"
            className="input-field min-h-[96px]"
            placeholder="Example: My ceiling fan stopped working. The light still works."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1000}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="booking-address">Address</label>
          <input
            id="booking-address"
            className="input-field"
            placeholder="House number, street name"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <p className={hintClass}>Only the artisan you book can see this address.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass} htmlFor="booking-area">Area</label>
            <input
              id="booking-area"
              className="input-field"
              placeholder="Example: Mararaba"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="booking-state">State</label>
            <select
              id="booking-state"
              className="input-field"
              value={state}
              onChange={(e) => setState(e.target.value)}
            >
              <option value="">Select state</option>
              {NIGERIAN_STATES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass} htmlFor="booking-date">Date</label>
            <input
              id="booking-date"
              type="date"
              className="input-field"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="booking-time">Time</label>
            <input
              id="booking-time"
              type="time"
              className="input-field"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="booking-budget">Expected budget (optional)</label>
          <input
            id="booking-budget"
            type="number"
            inputMode="numeric"
            min="0"
            className="input-field"
            placeholder="Example: 15000"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
          <p className={hintClass}>This only guides the artisan. The final price is the quote you accept.</p>
        </div>

        <div>
          <span className={labelClass}>Photos of the work (optional)</span>
          <div className="flex flex-wrap gap-2">
            {photos.map((photo, index) => (
              <span key={photo.preview} className="relative w-20 h-20 rounded-md overflow-hidden border border-border">
                <img src={photo.preview} alt={`Job photo ${index + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  aria-label={`Remove photo ${index + 1}`}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-navy/80 text-white flex items-center justify-center"
                >
                  <X size={14} />
                </button>
              </span>
            ))}
            {photos.length < 5 && (
              <label className="w-20 h-20 rounded-md border border-dashed border-border bg-surface flex flex-col items-center justify-center gap-1 text-ink-3 cursor-pointer">
                <ImagePlus size={22} strokeWidth={1.8} />
                <span className="text-2xs font-bold">Add photo</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={addPhotos} />
              </label>
            )}
          </div>
          <p className={hintClass}>Up to 5 photos. Clear photos help the artisan quote well.</p>
        </div>

        {error && (
          <p className="text-sm font-semibold text-danger bg-red-50 border border-red-200 rounded-md p-3">{error}</p>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={saving}
          className="btn-primary w-full py-4 text-base"
        >
          {saving ? <Spinner size="sm" color="white" /> : 'Send Booking Request'}
        </button>
        <p className="text-xs text-ink-3 text-center leading-relaxed">
          No payment is taken now. After you accept a quote, payment goes into escrow inside Fix9ja before work starts.
        </p>
      </div>
    </Modal>
  )
}

export default BookingModal
