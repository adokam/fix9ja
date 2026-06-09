import React, { useState, useEffect } from 'react'
import Modal from '../ui/Modal'
import Spinner from '../ui/Spinner'

/**
 * AppointmentModal
 *
 * Lets either party (homeowner or artisan) pick a date+time for the job.
 * Uses a native <input type="datetime-local"> for maximum compatibility on
 * mobile and desktop. The parent owns the persistence and passes back the
 * picked ISO string via `onConfirm(isoString)`.
 *
 * Props:
 *   open         - boolean, controls visibility
 *   onClose      - close handler
 *   onConfirm    - async (isoString) => void
 *   loading      - disables submit while saving
 *   currentValue - existing Date / Firestore timestamp; pre-fills the input
 *   minDate      - earliest allowed Date (defaults to "now + 1h")
 */
const toLocalInputValue = (date) => {
  // datetime-local needs "YYYY-MM-DDTHH:mm" in *local* time, not ISO/UTC.
  const pad = (n) => String(n).padStart(2, '0')
  return (
    date.getFullYear() + '-' +
    pad(date.getMonth() + 1) + '-' +
    pad(date.getDate()) + 'T' +
    pad(date.getHours()) + ':' +
    pad(date.getMinutes())
  )
}

const AppointmentModal = ({ open, onClose, onConfirm, loading, currentValue, minDate }) => {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  // Reset/prefill whenever the modal opens.
  useEffect(() => {
    if (!open) return
    setError('')
    if (currentValue) {
      const d = currentValue?.toDate ? currentValue.toDate() : new Date(currentValue)
      if (!isNaN(d)) { setValue(toLocalInputValue(d)); return }
    }
    // Default to "tomorrow at 10:00" rounded for a nicer initial pick.
    const t = new Date()
    t.setDate(t.getDate() + 1)
    t.setHours(10, 0, 0, 0)
    setValue(toLocalInputValue(t))
  }, [open, currentValue])

  const minIso  = toLocalInputValue(minDate || new Date(Date.now() + 60 * 60 * 1000))

  const handleSubmit = async () => {
    if (!value) { setError('Pick a date and time'); return }
    const picked = new Date(value)
    if (isNaN(picked.getTime())) { setError('Invalid date'); return }
    if (picked.getTime() < Date.now()) { setError('Pick a time in the future'); return }
    await onConfirm(picked.toISOString())
  }

  return (
    <Modal open={open} onClose={onClose} title={currentValue ? 'Reschedule Appointment' : 'Schedule Appointment'} showHandle showClose>
      <div className="flex flex-col gap-4 pb-2">
        <p className="text-sm text-ink-2">
          Pick a date and time that works for both of you. You can reschedule later if needed.
        </p>

        <div>
          <label className="text-sm font-semibold text-ink-2 block mb-1.5">Date and time</label>
          <input
            type="datetime-local"
            value={value}
            min={minIso}
            onChange={(e) => { setValue(e.target.value); setError('') }}
            className={'input-field ' + (error ? 'error' : '')}
          />
          {error && <p className="text-xs text-danger mt-1">{error}</p>}
        </div>

        <button onClick={handleSubmit} disabled={loading} className="btn-primary w-full py-4">
          {loading ? <Spinner size="sm" color="white" /> : (currentValue ? 'Update Appointment' : 'Confirm Appointment')}
        </button>
        <button onClick={onClose} className="btn-ghost w-full">Cancel</button>
      </div>
    </Modal>
  )
}

export default AppointmentModal