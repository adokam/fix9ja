import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Lock, ShieldCheck } from 'lucide-react'
import Modal from '../ui/Modal'
import Spinner from '../ui/Spinner'
import JobPhotos from './JobPhotos'
import { JOB_STATUS, COMMISSION_RATE } from '../../utils/constants'
import { formatDate, formatNaira, formatTime } from '../../utils/format'
import { uploadJobPhotos } from '../../supabase/jobs'
import { fetchReferralStats } from '../../supabase/referrals'
import {
  fetchEscrowForJob, fetchDisputeForJob,
  startJob, markJobDone, confirmJobDone,
  openDispute, respondDispute, acceptDisputeFix,
} from '../../supabase/wallet'
import { createEscrowPayment } from '../../lib/payments'

// Escrow plus dispute actions for one job. This card sits under the job
// summary in chat. The database functions check every state change.
// Payment itself stays honest. Until Safe Haven is connected, tapping
// pay only explains that in plain words. No fake success anywhere.

const DISPUTE_REASONS = [
  { value: 'work_not_done', label: 'Work was not done' },
  { value: 'work_done_badly', label: 'Work was done badly' },
  { value: 'work_not_finished', label: 'Work was not finished' },
  { value: 'property_damaged', label: 'Property was damaged' },
  { value: 'different_work', label: 'Different work from what we agreed' },
  { value: 'other', label: 'Other problem' },
]

const reasonLabel = (value) =>
  DISPUTE_REASONS.find((row) => row.value === value)?.label || 'Problem with the work'

const disputeStatusLabel = (status) => ({
  open: 'Waiting for artisan reply',
  artisan_responded: 'Artisan has replied',
  fix_offered: 'Free fix offered',
  fix_accepted: 'Free fix accepted',
  resolved: 'Resolved by admin',
}[status] || status)

const RELEVANT_STATUSES = [
  JOB_STATUS.ACCEPTED_AWAITING_PAYMENT,
  JOB_STATUS.IN_PROGRESS,
  JOB_STATUS.DONE_REQUESTED,
  JOB_STATUS.DISPUTED,
  JOB_STATUS.COMPLETED,
  JOB_STATUS.RESOLVED,
]

const deadlineText = (deadline) => {
  if (!deadline) return ''
  const when = `${formatDate(deadline)} at ${formatTime(deadline)}`
  const msLeft = new Date(deadline).getTime() - Date.now()
  if (msLeft <= 0) return `The check time ended on ${when}.`
  const hours = Math.floor(msLeft / 3600000)
  const minutes = Math.floor((msLeft % 3600000) / 60000)
  if (hours >= 1) {
    return `About ${hours} hour${hours === 1 ? '' : 's'} left. The check time ends on ${when}.`
  }
  return `About ${Math.max(minutes, 1)} minutes left. The check time ends on ${when}.`
}

const MoneyRow = ({ label, value, bold = false, topBorder = false }) => (
  <div
    className={`flex justify-between gap-3 text-sm ${topBorder ? 'border-t border-border pt-2' : ''}`}
  >
    <span className="text-ink-3">{label}</span>
    <span className={bold ? 'font-bold text-brand' : 'font-bold text-ink'}>
      {value}
    </span>
  </div>
)

const JobActions = ({ job, currentUserId, onJobChange }) => {
  const isHomeowner = job?.homeownerId === currentUserId
  const isArtisan = job?.artisanId === currentUserId
  const relevant = Boolean(job) && RELEVANT_STATUSES.includes(job.status)

  const [escrow, setEscrow] = useState(null)
  const [dispute, setDispute] = useState(null)
  const [referralUnlocked, setReferralUnlocked] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState('')
  const [confirm, setConfirm] = useState(null)

  const [showDisputeForm, setShowDisputeForm] = useState(false)
  const [disputeReason, setDisputeReason] = useState('work_done_badly')
  const [disputeText, setDisputeText] = useState('')
  const [disputePhotos, setDisputePhotos] = useState([])

  const [responseText, setResponseText] = useState('')
  const [responsePhotos, setResponsePhotos] = useState([])
  const [offerFix, setOfferFix] = useState(false)

  const load = useCallback(async () => {
    if (!job?.id || !relevant) return
    try {
      const [escrowRow, disputeRow, referral] = await Promise.all([
        fetchEscrowForJob(job.id),
        fetchDisputeForJob(job.id),
        isHomeowner
          ? fetchReferralStats()
          : Promise.resolve({ unlockedTotal: 0 }),
      ])
      setEscrow(escrowRow)
      setDispute(disputeRow)
      setReferralUnlocked(Number(referral?.unlockedTotal || 0))
      setLoadError('')
    } catch (err) {
      console.error('[JobActions] load failed', err)
      setLoadError('Payment details could not load. Please check your network then try again.')
    } finally {
      setLoading(false)
    }
  }, [job?.id, relevant, isHomeowner])

  useEffect(() => {
    setLoading(true)
    load()
  }, [load, job?.status])

  if (!relevant || (!isHomeowner && !isArtisan)) return null

  const refreshAll = async () => {
    await load()
    if (onJobChange) await onJobChange()
  }

  const runAction = async (key, action, successMessage) => {
    setBusy(key)
    try {
      await action()
      toast.success(successMessage)
      setConfirm(null)
      await refreshAll()
      return true
    } catch (err) {
      console.error('[JobActions] action failed', err)
      toast.error(err.message || 'That change could not save. Please try again.')
      return false
    } finally {
      setBusy('')
    }
  }

  const quote = Number(job.quoteAmount || escrow?.amount || 0)
  const commission = Math.round(quote * COMMISSION_RATE)
  const artisanReceives = quote - commission
  const referralCredit = Math.min(referralUnlocked, quote)
  const totalToPay = Math.max(quote - referralCredit, 0)
  const escrowLocked = escrow && ['paid_locked', 'disputed'].includes(escrow.status)

  const handlePay = async () => {
    setBusy('pay')
    try {
      const result = await createEscrowPayment(job, totalToPay)
      if (!result.ok) {
        toast.error(result.message)
        return
      }
      await refreshAll()
    } catch (err) {
      console.error('[JobActions] pay failed', err)
      toast.error('Payment could not start. No money was taken. Please try again later.')
    } finally {
      setBusy('')
    }
  }

  const uploadPhotos = async (files) => {
    if (!files || files.length === 0) return []
    try {
      return await uploadJobPhotos(job.id, files.slice(0, 5))
    } catch (err) {
      console.error('[JobActions] photo upload failed', err)
      throw new Error('Photos could not upload. Please check your network then try again.')
    }
  }

  const handleOpenDispute = async () => {
    if (disputeText.trim().length < 10) {
      toast.error('Please explain the problem in a few words.')
      return
    }
    const saved = await runAction('dispute', async () => {
      const paths = await uploadPhotos(disputePhotos)
      await openDispute(job.id, disputeReason, disputeText, paths)
    }, 'Dispute opened. Escrow money stays locked while admin reviews it.')
    if (saved) {
      setShowDisputeForm(false)
      setDisputeText('')
      setDisputePhotos([])
    }
  }

  const handleRespond = async () => {
    if (responseText.trim().length < 5) {
      toast.error('Please write your reply first.')
      return
    }
    const saved = await runAction('respond', async () => {
      const paths = await uploadPhotos(responsePhotos)
      await respondDispute(dispute.id, responseText, paths, offerFix)
    }, offerFix
      ? 'Reply sent with a free fix offer. The homeowner can accept it in this chat.'
      : 'Reply sent. Admin will review the dispute and decide.')
    if (saved) {
      setResponseText('')
      setResponsePhotos([])
      setOfferFix(false)
    }
  }

  const photoPicker = (files, setFiles, label) => (
    <div>
      <label className="block text-sm font-bold text-ink mb-1.5">{label}</label>
      <input
        type="file"
        accept="image/*"
        multiple
        className="input-field"
        onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
      />
      <p className="text-xs text-ink-3 mt-1">
        {files.length > 0
          ? `${files.length} photo${files.length === 1 ? '' : 's'} picked.`
          : 'You can add up to 5 photos.'}
      </p>
    </div>
  )

  let body = null

  if (loading) {
    body = (
      <div className="card p-5 text-center">
        <Spinner size="md" />
        <p className="text-sm text-ink-3 mt-3">Loading payment details...</p>
      </div>
    )
  } else if (loadError) {
    body = (
      <div className="card p-5 text-center">
        <p className="text-base font-bold text-ink mb-1">Payment details could not load</p>
        <p className="text-sm text-ink-3 mb-4">{loadError}</p>
        <button type="button" onClick={load} className="btn-primary px-6 min-h-[44px]">
          Try Again
        </button>
      </div>
    )
  } else if (job.status === JOB_STATUS.ACCEPTED_AWAITING_PAYMENT && !escrowLocked) {
    body = isHomeowner ? (
      <div className="card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink flex items-center gap-2">
          <Lock size={16} className="text-brand" /> Pay into escrow
        </h3>
        <div className="flex flex-col gap-1.5">
          <MoneyRow label="Agreed quote" value={formatNaira(quote)} />
          {referralCredit > 0 && (
            <MoneyRow
              label="Referral credit"
              value={`-${formatNaira(referralCredit)}`}
            />
          )}
          <MoneyRow label="Total to pay" value={formatNaira(totalToPay)} bold topBorder />
        </div>
        <p className="text-xs text-ink-3 leading-relaxed">
          Your money stays locked inside Fix9ja. The artisan gets paid after
          you confirm the work is done. If there is a problem, open a dispute
          within 48 hours. Admin will decide.
        </p>
        <button
          type="button"
          onClick={handlePay}
          disabled={busy === 'pay' || quote <= 0}
          className="btn-primary w-full py-3"
        >
          {busy === 'pay' ? <Spinner size="sm" color="white" /> : 'Pay into Escrow'}
        </button>
      </div>
    ) : (
      <div className="card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink flex items-center gap-2">
          <Lock size={16} className="text-brand" /> Waiting for escrow payment
        </h3>
        <div className="flex flex-col gap-1.5">
          <MoneyRow label="Agreed quote" value={formatNaira(quote)} />
          <MoneyRow label="Fix9ja commission (10%)" value={formatNaira(commission)} />
          <MoneyRow label="You receive" value={formatNaira(artisanReceives)} bold topBorder />
        </div>
        <p className="text-xs text-ink-3 leading-relaxed">
          The homeowner has not paid into escrow yet. Do not start work yet.
          You can start after the money is locked inside Fix9ja.
        </p>
        <button type="button" disabled className="btn-outline w-full py-3 opacity-50">
          Start Work
        </button>
      </div>
    )
  } else if (job.status === JOB_STATUS.ACCEPTED_AWAITING_PAYMENT && escrowLocked) {
    body = isArtisan ? (
      <div className="card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink flex items-center gap-2">
          <ShieldCheck size={16} className="text-brand" /> Money is locked in escrow
        </h3>
        <div className="flex flex-col gap-1.5">
          <MoneyRow label="Locked amount" value={formatNaira(escrow.amount)} />
          <MoneyRow label="Fix9ja commission (10%)" value={formatNaira(escrow.commissionAmount)} />
          <MoneyRow label="You receive" value={formatNaira(escrow.artisanAmount)} bold topBorder />
        </div>
        <p className="text-xs text-ink-3 leading-relaxed">
          The homeowner has paid. The money is locked safely inside Fix9ja.
          Tap Start Work when you begin.
        </p>
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => setConfirm({
            title: 'Start this work?',
            body: 'The homeowner will see that work has started. Mark the job done only after you finish.',
            button: 'Yes, Start Work',
            action: () => runAction('start', () => startJob(job.id),
              'Work started. The homeowner can see it now.'),
          })}
          className="btn-primary w-full py-3"
        >
          Start Work
        </button>
      </div>
    ) : (
      <div className="card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink flex items-center gap-2">
          <ShieldCheck size={16} className="text-brand" /> Your money is locked safely
        </h3>
        <div className="flex flex-col gap-1.5">
          <MoneyRow label="Locked amount" value={formatNaira(escrow.amount)} />
          {escrow.referralCreditApplied > 0 && (
            <MoneyRow label="Referral credit used" value={formatNaira(escrow.referralCreditApplied)} />
          )}
          <MoneyRow label="You paid" value={formatNaira(escrow.amountPaid)} bold topBorder />
        </div>
        <p className="text-xs text-ink-3 leading-relaxed">
          The artisan can start work now. Your money stays locked until you
          confirm the work is done.
        </p>
      </div>
    )
  } else if (job.status === JOB_STATUS.IN_PROGRESS) {
    body = (
      <div className="card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink">Work in progress</h3>
        {dispute?.status === 'fix_accepted' && (
          <p className="text-xs font-semibold text-ink-2 bg-surface border border-border rounded-md p-3 leading-relaxed">
            A free fix was accepted for this job. Escrow money stays locked
            until the fix is done.
          </p>
        )}
        {isArtisan ? (
          <>
            <p className="text-xs text-ink-3 leading-relaxed">
              Tap Mark Done only after you finish the work. The homeowner
              then has 48 hours to confirm or open a dispute.
            </p>
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => setConfirm({
                title: 'Mark this work done?',
                body: 'The homeowner will have 48 hours to check the work. If they do nothing, escrow money releases to you after that time.',
                button: 'Yes, Mark Done',
                action: () => runAction('done', () => markJobDone(job.id),
                  'Marked done. The homeowner has 48 hours to confirm or open a dispute.'),
              })}
              className="btn-primary w-full py-3"
            >
              Mark Done
            </button>
          </>
        ) : (
          <p className="text-xs text-ink-3 leading-relaxed">
            The artisan is working on your job. Your money stays locked
            inside Fix9ja until you confirm the work is done.
          </p>
        )}
      </div>
    )
  } else if (job.status === JOB_STATUS.DONE_REQUESTED) {
    body = isHomeowner ? (
      <div className="card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink">Check the work</h3>
        <p className="text-xs text-ink-3 leading-relaxed">
          The artisan says the work is done. {deadlineText(job.confirmDeadline)}{' '}
          If you do nothing, escrow money releases to the artisan after that time.
        </p>
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => setConfirm({
            title: 'Confirm the work is done?',
            body: `Escrow money of ${formatNaira(escrow?.amount || quote)} will release to the artisan. This cannot be undone.`,
            button: 'Yes, Confirm Done',
            action: () => runAction('confirm', () => confirmJobDone(job.id),
              'Work confirmed. Escrow money is released to the artisan.'),
          })}
          className="btn-primary w-full py-3"
        >
          Confirm Done
        </button>
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => setShowDisputeForm((open) => !open)}
          className="btn-outline w-full py-3"
        >
          {showDisputeForm ? 'Close Dispute Form' : 'Open Dispute'}
        </button>
        {showDisputeForm && (
          <div className="flex flex-col gap-3 border-t border-border pt-3">
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5" htmlFor="dispute-reason">
                What is the problem?
              </label>
              <select
                id="dispute-reason"
                className="input-field"
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
              >
                {DISPUTE_REASONS.map((row) => (
                  <option key={row.value} value={row.value}>{row.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5" htmlFor="dispute-text">
                Explain the problem
              </label>
              <textarea
                id="dispute-text"
                className="input-field min-h-[90px]"
                placeholder="Write what happened. Keep it clear and short."
                value={disputeText}
                onChange={(e) => setDisputeText(e.target.value)}
                maxLength={1000}
              />
            </div>
            {photoPicker(disputePhotos, setDisputePhotos, 'Photos of the problem (optional)')}
            <p className="text-xs text-ink-3 leading-relaxed">
              Escrow money stays locked during the dispute. The artisan has
              48 hours to reply. Admin will decide after that.
            </p>
            <button
              type="button"
              disabled={busy === 'dispute'}
              onClick={handleOpenDispute}
              className="btn-primary w-full py-3"
              style={{ background: '#EF4444' }}
            >
              {busy === 'dispute' ? <Spinner size="sm" color="white" /> : 'Send Dispute'}
            </button>
          </div>
        )}
      </div>
    ) : (
      <div className="card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink">Waiting for confirmation</h3>
        <p className="text-xs text-ink-3 leading-relaxed">
          You marked this work done. {deadlineText(job.confirmDeadline)}{' '}
          If the homeowner does nothing, escrow money releases to you after
          that time.
        </p>
      </div>
    )
  } else if (job.status === JOB_STATUS.DISPUTED) {
    body = (
      <div className="card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink">Dispute under review</h3>
        {dispute ? (
          <>
            <div className="flex flex-col gap-1.5">
              <MoneyRow label="Reason" value={reasonLabel(dispute.reason)} />
              <MoneyRow label="Status" value={disputeStatusLabel(dispute.status)} />
              {escrow && (
                <MoneyRow label="Locked amount" value={formatNaira(escrow.amount)} bold />
              )}
            </div>
            <p className="text-sm text-ink-2 leading-relaxed">{dispute.description}</p>
            <JobPhotos photoPaths={dispute.photoPaths} />
            {dispute.responseDeadline && dispute.status === 'open' && (
              <p className="text-xs text-ink-3 leading-relaxed">
                The artisan should reply before {formatDate(dispute.responseDeadline)}{' '}
                at {formatTime(dispute.responseDeadline)}.
              </p>
            )}
            {dispute.artisanResponse && (
              <div className="bg-surface border border-border rounded-md p-3 flex flex-col gap-2">
                <p className="text-xs font-bold text-ink">Artisan reply</p>
                <p className="text-sm text-ink-2 leading-relaxed">{dispute.artisanResponse}</p>
                <JobPhotos photoPaths={dispute.artisanPhotoPaths} />
              </div>
            )}
            {isArtisan && dispute.status === 'open' && (
              <div className="flex flex-col gap-3 border-t border-border pt-3">
                <div>
                  <label className="block text-sm font-bold text-ink mb-1.5" htmlFor="dispute-response">
                    Your reply
                  </label>
                  <textarea
                    id="dispute-response"
                    className="input-field min-h-[90px]"
                    placeholder="Explain your side. Keep it clear and short."
                    value={responseText}
                    onChange={(e) => setResponseText(e.target.value)}
                    maxLength={1000}
                  />
                </div>
                {photoPicker(responsePhotos, setResponsePhotos, 'Photos of your work (optional)')}
                <label className="flex items-start gap-2.5 text-sm text-ink-2 leading-relaxed">
                  <input
                    type="checkbox"
                    className="mt-1 w-4 h-4 flex-shrink-0"
                    checked={offerFix}
                    onChange={(e) => setOfferFix(e.target.checked)}
                  />
                  <span>I will fix this work free. The homeowner can accept my offer.</span>
                </label>
                <button
                  type="button"
                  disabled={busy === 'respond'}
                  onClick={handleRespond}
                  className="btn-primary w-full py-3"
                >
                  {busy === 'respond' ? <Spinner size="sm" color="white" /> : 'Send Reply'}
                </button>
              </div>
            )}
            {isHomeowner && dispute.status === 'fix_offered' && (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => setConfirm({
                  title: 'Accept the free fix?',
                  body: 'The artisan will fix the work free. Escrow money stays locked until you confirm the fix is done.',
                  button: 'Yes, Accept Free Fix',
                  action: () => runAction('fix', () => acceptDisputeFix(dispute.id),
                    'Free fix accepted. The artisan should fix the work then mark it done again.'),
                })}
                className="btn-primary w-full py-3"
              >
                Accept Free Fix
              </button>
            )}
            {dispute.status !== 'open' && (
              <p className="text-xs text-ink-3 leading-relaxed">
                Admin will review both sides and decide. Escrow money stays
                locked until then.
              </p>
            )}
          </>
        ) : (
          <p className="text-xs text-ink-3 leading-relaxed">
            This job is under review. Escrow money stays locked until admin decides.
          </p>
        )}
      </div>
    )
  } else if ([JOB_STATUS.COMPLETED, JOB_STATUS.RESOLVED].includes(job.status)) {
    body = (
      <div className="card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-ink flex items-center gap-2">
          <ShieldCheck size={16} className="text-brand" />
          {job.status === JOB_STATUS.COMPLETED ? 'Job completed' : 'Dispute resolved'}
        </h3>
        {escrow ? (
          <div className="flex flex-col gap-1.5">
            <MoneyRow label="Job amount" value={formatNaira(escrow.amount)} />
            {escrow.referralCreditApplied > 0 && (
              <MoneyRow label="Referral credit used" value={formatNaira(escrow.referralCreditApplied)} />
            )}
            {escrow.status === 'released' && (
              <>
                <MoneyRow label="Fix9ja commission (10%)" value={formatNaira(escrow.commissionAmount)} />
                <MoneyRow label="Released to artisan" value={formatNaira(escrow.artisanAmount)} bold topBorder />
              </>
            )}
            {escrow.status === 'refunded' && (
              <MoneyRow
                label="Refunded to homeowner"
                value={formatNaira(dispute?.refundAmount ?? escrow.amountPaid)}
                bold
                topBorder
              />
            )}
            {escrow.status === 'part_released' && (
              <>
                <MoneyRow
                  label="Released to artisan"
                  value={formatNaira(dispute?.releaseAmount ?? escrow.artisanAmount)}
                />
                <MoneyRow
                  label="Refunded to homeowner"
                  value={formatNaira(dispute?.refundAmount ?? 0)}
                  bold
                  topBorder
                />
              </>
            )}
            {!['released', 'refunded', 'part_released'].includes(escrow.status) && (
              <MoneyRow label="Escrow status" value={escrow.status.replace(/_/g, ' ')} bold topBorder />
            )}
          </div>
        ) : (
          <p className="text-xs text-ink-3 leading-relaxed">
            This job is closed. Thank you for keeping the work inside Fix9ja.
          </p>
        )}
        {dispute?.resolutionNote && (
          <p className="text-xs text-ink-3 leading-relaxed">
            Admin note: {dispute.resolutionNote}
          </p>
        )}
      </div>
    )
  }

  return (
    <>
      {body}
      <Modal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.title}
        showHandle
      >
        <div className="px-5 pb-6">
          <p className="text-sm text-ink-2 leading-relaxed mb-5">{confirm?.body}</p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={confirm?.action}
              disabled={Boolean(busy)}
              className="btn-primary w-full py-4"
            >
              {busy ? <Spinner size="sm" color="white" /> : confirm?.button}
            </button>
            <button
              type="button"
              onClick={() => setConfirm(null)}
              className="btn-outline w-full py-3"
            >
              Go Back
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}

export default JobActions
