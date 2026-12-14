import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Flag, Ban, ShieldCheck } from 'lucide-react'
import Modal from '../ui/Modal'
import Spinner from '../ui/Spinner'
import {
  REPORT_REASONS, reportUser, blockUser, unblockUser, isBlockedByMe,
} from '../../supabase/safety'

// Report plus block buttons for one other person.
// Used on the artisan profile plus inside a job chat.
// Success shows only after the database confirms the write.
const SafetyActions = ({
  currentUserId,
  targetId,
  targetName = 'this person',
  jobId = null,
  onRequireSignIn,
  onBlockChange,
}) => {
  const [blocked, setBlocked] = useState(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [blockOpen, setBlockOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [reportError, setReportError] = useState('')
  const [saving, setSaving] = useState(false)

  const firstName = String(targetName || 'this person').split(' ')[0]

  useEffect(() => {
    if (!currentUserId || !targetId || currentUserId === targetId) return undefined
    let alive = true
    isBlockedByMe(currentUserId, targetId)
      .then((value) => { if (alive) setBlocked(value) })
      .catch((err) => {
        console.error('[SafetyActions] block check failed', err)
        if (alive) setBlocked(false)
      })
    return () => { alive = false }
  }, [currentUserId, targetId])

  if (!targetId || currentUserId === targetId) return null

  const requireSignIn = () => {
    if (onRequireSignIn) onRequireSignIn()
    else toast.error('Sign in to report or block a user.')
  }

  const openReport = () => {
    if (!currentUserId) { requireSignIn(); return }
    setReason('')
    setDetails('')
    setReportError('')
    setReportOpen(true)
  }

  const openBlock = () => {
    if (!currentUserId) { requireSignIn(); return }
    setBlockOpen(true)
  }

  const submitReport = async () => {
    if (saving) return
    if (!reason) { setReportError('Pick a reason for this report.'); return }
    setSaving(true)
    setReportError('')
    try {
      await reportUser({
        reporterId: currentUserId,
        reportedId: targetId,
        jobId,
        reason,
        details,
      })
      setReportOpen(false)
      toast.success('Report sent. The Fix9ja team will review it.')
    } catch (err) {
      setReportError(err.message || 'Report could not send. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const submitBlockChange = async () => {
    if (saving) return
    setSaving(true)
    try {
      if (blocked) {
        await unblockUser(currentUserId, targetId)
        setBlocked(false)
        setBlockOpen(false)
        toast.success(`${firstName} is unblocked.`)
        if (onBlockChange) onBlockChange(false)
      } else {
        await blockUser(currentUserId, targetId)
        setBlocked(true)
        setBlockOpen(false)
        toast.success(`${firstName} is blocked.`)
        if (onBlockChange) onBlockChange(true)
      }
    } catch (err) {
      toast.error(err.message || 'That change did not save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="card p-4">
        <p className="text-sm font-bold text-ink mb-1">Safety</p>
        <p className="text-xs text-ink-3 leading-relaxed mb-3">
          Report a problem to the Fix9ja team. Block {firstName} to stop new bookings plus chat.
        </p>
        <div className="flex gap-3">
          <button type="button" onClick={openReport} className="btn-outline flex-1 py-3">
            <Flag size={16} /> Report
          </button>
          <button
            type="button"
            onClick={openBlock}
            disabled={currentUserId ? blocked === null : false}
            className="btn-outline flex-1 py-3 !text-danger !border-red-200"
          >
            {blocked ? <ShieldCheck size={16} /> : <Ban size={16} />}
            {blocked ? 'Unblock' : 'Block'}
          </button>
        </div>
        {blocked && (
          <p className="text-xs font-semibold text-danger mt-3">
            You blocked {firstName}. Unblock from here or from your Account page.
          </p>
        )}
      </div>

      <Modal
        open={reportOpen}
        onClose={() => { if (!saving) setReportOpen(false) }}
        title={`Report ${firstName}`}
        showHandle
        showClose
      >
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-sm text-ink-2 leading-relaxed">
            Tell the Fix9ja team what happened. {firstName} will not see this report.
          </p>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="Report reason">
            {REPORT_REASONS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={reason === item.value}
                onClick={() => { setReason(item.value); setReportError('') }}
                className={`text-left text-sm font-semibold rounded-xl border px-4 py-3 min-h-[48px] transition-colors ${
                  reason === item.value
                    ? 'border-brand bg-green-lt text-ink'
                    : 'border-border bg-white text-ink-2'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-2 mb-1.5" htmlFor="report-details">
              Details
            </label>
            <textarea
              id="report-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="Write what happened in plain words"
              className="input-field resize-none"
            />
            <p className="text-xs text-ink-4 mt-1 text-right">{details.length} of 1000</p>
          </div>
          {reportError && (
            <p className="text-xs font-semibold text-danger bg-red-50 border border-red-200 rounded-md p-2.5 leading-relaxed">
              {reportError}
            </p>
          )}
          <button type="button" onClick={submitReport} disabled={saving} className="btn-danger w-full py-3.5">
            {saving ? <Spinner size="sm" color="white" /> : 'Send Report'}
          </button>
          <button
            type="button"
            onClick={() => setReportOpen(false)}
            disabled={saving}
            className="btn-outline w-full py-3"
          >
            Cancel
          </button>
        </div>
      </Modal>

      <Modal
        open={blockOpen}
        onClose={() => { if (!saving) setBlockOpen(false) }}
        title={blocked ? `Unblock ${firstName}?` : `Block ${firstName}?`}
        showHandle
      >
        {blocked ? (
          <p className="text-sm text-ink-2 leading-relaxed mb-5">
            {firstName} will be able to book you or message you again on a new job.
          </p>
        ) : (
          <div className="text-sm text-ink-2 leading-relaxed mb-5 flex flex-col gap-2">
            <p>They cannot book you or message you on a new job.</p>
            <p>Talk on a paid active job still works so the job plus any dispute can finish well.</p>
            <p>You can unblock at any time from your Account page.</p>
          </div>
        )}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={submitBlockChange}
            disabled={saving}
            className={`w-full py-3.5 ${blocked ? 'btn-primary' : 'btn-danger'}`}
          >
            {saving ? <Spinner size="sm" color="white" /> : blocked ? 'Yes, Unblock' : 'Yes, Block'}
          </button>
          <button
            type="button"
            onClick={() => setBlockOpen(false)}
            disabled={saving}
            className="btn-outline w-full py-3"
          >
            Cancel
          </button>
        </div>
      </Modal>
    </>
  )
}

export default SafetyActions
