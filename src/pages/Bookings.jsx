import React, { useEffect, useState } from 'react'
import { AlertTriangle, ClipboardList, CheckCircle2, Scale, Calendar, MessageCircle } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Modal from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import { JobStatusBadge } from '../components/ui/Badge'
import { JobCardSkeleton } from '../components/ui/SkeletonLoader'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useJob } from '../hooks/useJob'
import { useWallet } from '../hooks/useWallet'
import { subscribeToUserJobs } from '../firebase/db'
import { formatNaira, formatRelativeTime, formatDate, formatTime } from '../utils/format'
import { JOB_STATUS, DISPUTE_REASONS, SUPPORT_WHATSAPP } from '../utils/constants'

// =============================================
// JOB CARD
// =============================================
const BookingCard = ({ job, onOpen, onPay, onConfirm, onDispute, walletBalance, actionLoading }) => {
  const canPay      = job.status === JOB_STATUS.LOCKED
  const canConfirm  = job.status === JOB_STATUS.JOB_DONE_REQUESTED
  const canDispute  = [JOB_STATUS.PAID, JOB_STATUS.IN_PROGRESS, JOB_STATUS.JOB_DONE_REQUESTED].includes(job.status)
  const isComplete  = job.status === JOB_STATUS.COMPLETED
  const isDisputed  = job.status === JOB_STATUS.DISPUTED
  const isResolved  = job.status === JOB_STATUS.RESOLVED
  const hasQuote    = job.quoteAmount > 0
  const canAfford   = walletBalance >= (job.quoteAmount || 0)

  return (
    <div className="card p-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-ink truncate">{job.skill || 'Service Request'}</p>
          <p className="text-xs text-ink-3 mt-0.5">
            {job.artisanName || 'Awaiting artisan'} {job.createdAt ? `· ${formatRelativeTime(job.createdAt)}` : ''}
          </p>
        </div>
        <JobStatusBadge status={job.status} />
      </div>

      {/* Description */}
      {job.description && (
        <p className="text-sm text-ink-2 mb-3 line-clamp-2 leading-snug">{job.description}</p>
      )}

      {/* Quote amount */}
      {hasQuote && !isComplete && (
        <div
          className="rounded-sm p-3 mb-3 flex items-center justify-between"
          style={{ background: '#F0FDF4', border: '1px solid #bbf7d0' }}
        >
          <div>
            <p className="text-xs text-brand font-semibold">Quote Amount</p>
            <p className="text-base font-bold text-brand">{formatNaira(job.quoteAmount)}</p>
          </div>
          {job.quoteNote && (
            <p className="text-xs text-ink-3 text-right max-w-[50%] italic">"{job.quoteNote}"</p>
          )}
        </div>
      )}

      {/* Scheduled appointment */}
      {job.scheduledAt && !isComplete && (() => {
        const d = job.scheduledAt?.toDate ? job.scheduledAt.toDate() : new Date(job.scheduledAt)
        if (isNaN(d.getTime())) return null
        return (
          <div
            className="rounded-sm p-2.5 mb-3 flex items-center gap-2"
            style={{ background: '#EFF6FF', border: '1px solid #bfdbfe' }}
          >
            <Calendar size={14} className="flex-shrink-0" style={{ color: '#1D4ED8' }} />
            <p className="text-xs font-semibold" style={{ color: '#1D4ED8' }}>
              {formatDate(d)} at {formatTime(d)}
            </p>
          </div>
        )
      })()}

      {/* Dispute summary */}
      {(isDisputed || isResolved) && (
        <div
          className="rounded-sm p-3 mb-3 flex items-start gap-2"
          style={{
            background: isResolved ? '#F0FDF4' : '#FEF2F2',
            border:    `1px solid ${isResolved ? '#bbf7d0' : '#fecaca'}`,
          }}
        >
          <Scale
            size={16}
            className="flex-shrink-0 mt-0.5"
            style={{ color: isResolved ? '#2A5A27' : '#EF4444' }}
          />
          <div className="flex-1 min-w-0">
            <p
              className="text-xs font-bold leading-tight"
              style={{ color: isResolved ? '#2A5A27' : '#EF4444' }}
            >
              {isResolved ? 'Dispute resolved' : 'Dispute under review'}
            </p>
            {job.disputeReason && (
              <p className="text-xs text-ink-2 mt-1 leading-snug">
                <span className="font-semibold">Reason:</span> {job.disputeReason}
              </p>
            )}
            <p className="text-2xs text-ink-3 mt-1 leading-snug">
              {isResolved
                ? 'Funds have been settled by support.'
                : 'Funds are frozen. Support replies within 24 hours.'}
            </p>
            {!isResolved && (
              <a
                href={`https://wa.me/${SUPPORT_WHATSAPP}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-2xs font-bold text-brand mt-2"
              >
                <MessageCircle size={12} /> Contact support
              </a>
            )}
          </div>
        </div>
      )}

      {/* Insufficient balance warning */}
      {canPay && !canAfford && (
        <div
          className="rounded-sm p-2.5 mb-3 flex items-center gap-2"
          style={{ background: '#FEF2F2', border: '1px solid #fecaca' }}
        >
          <AlertTriangle size={14} className="text-danger flex-shrink-0" />
          <p className="text-xs text-danger">
            Insufficient balance. Fund your wallet to pay.
          </p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => onOpen(job)}
          className="flex-1 border border-border rounded-full py-2 text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all min-w-[80px]"
        >
          Open Chat
        </button>

        {canPay && (
          <button
            onClick={() => onPay(job)}
            disabled={!canAfford || actionLoading === job.id}
            className="flex-1 btn-primary py-2 text-sm min-w-[80px]"
          >
            {actionLoading === job.id
              ? <Spinner size="sm" color="white" />
              : `Pay ${formatNaira(job.quoteAmount)}`
            }
          </button>
        )}

        {canConfirm && (
          <button
            onClick={() => onConfirm(job)}
            disabled={actionLoading === job.id}
            className="flex-1 btn-primary py-2 text-sm min-w-[80px]"
          >
            {actionLoading === job.id
              ? <Spinner size="sm" color="white" />
              : 'Confirm Done'
            }
          </button>
        )}

        {canDispute && (
          <button
            onClick={() => onDispute(job)}
            className="flex-shrink-0 border border-danger/30 rounded-full py-2 px-3 text-xs font-bold text-danger hover:bg-red-50 active:scale-95 transition-all"
          >
            Dispute
          </button>
        )}
      </div>
    </div>
  )
}

// =============================================
// DISPUTE MODAL
// =============================================
const DisputeModal = ({ open, onClose, job, onSubmit, loading }) => {
  const [reason, setReason] = useState('')
  const [error,  setError]  = useState('')

  const handleSubmit = () => {
    if (!reason) { setError('Please select a reason for the dispute.'); return }
    onSubmit(job?.id, reason)
  }

  const handleClose = () => { setReason(''); setError(''); onClose() }

  return (
    <Modal open={open} onClose={handleClose} title="Open a Dispute" showHandle showClose>
      <div className="flex flex-col gap-4 pb-2">
        <p className="text-sm text-ink-2">
          Select the reason for your dispute. Fix9ja support will review and resolve within 24 hours.
        </p>

        <div className="flex flex-col gap-2">
          {DISPUTE_REASONS.map((r) => (
            <button
              key={r}
              onClick={() => { setReason(r); setError('') }}
              className={`p-3 rounded-sm border text-left text-sm font-semibold transition-all ${
                reason === r
                  ? 'border-danger bg-red-50 text-danger'
                  : 'border-border text-ink-2 hover:border-danger/30'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {error && <p className="text-xs text-danger">{error}</p>}

        <div
          className="rounded-sm p-3 flex items-start gap-2"
          style={{ background: '#FEF9EE' }}
        >
          <AlertTriangle size={16} className="text-amber flex-shrink-0 mt-0.5" />
          <p className="text-xs text-ink-2 leading-relaxed">
            Funds are frozen during a dispute. Do not open a dispute unless you have a genuine issue.
          </p>
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="btn-danger w-full py-4"
        >
          {loading ? <Spinner size="sm" color="white" /> : 'Open Dispute'}
        </button>
        <button onClick={handleClose} className="btn-ghost w-full">Cancel</button>
      </div>
    </Modal>
  )
}

// =============================================
// BOOKINGS PAGE
// =============================================
const Bookings = () => {
  const { currentUser }            = useAuth()
  const { goView, VIEWS }          = useApp()
  const { balance }                = useWallet()
  const { payForJob, confirmComplete, openDispute, loading } = useJob()

  const [jobs,         setJobs]         = useState([])
  const [jobsLoading,  setJobsLoading]  = useState(true)
  const [activeTab,    setActiveTab]    = useState('active')
  const [actionLoading,setActionLoading]= useState(null)
  const [disputeJob,   setDisputeJob]   = useState(null)
  const [confirmJob,   setConfirmJob]   = useState(null)

  useEffect(() => {
    if (!currentUser) return
    const unsub = subscribeToUserJobs(
      currentUser.uid,
      (data) => { setJobs(data); setJobsLoading(false) },
      () => setJobsLoading(false),
    )
    return unsub
  }, [currentUser])

  const ACTIVE_STATUSES  = [JOB_STATUS.OPEN, JOB_STATUS.QUOTED, JOB_STATUS.LOCKED, JOB_STATUS.PAID, JOB_STATUS.IN_PROGRESS, JOB_STATUS.JOB_DONE_REQUESTED]
  const activeJobs       = jobs.filter((j) => ACTIVE_STATUSES.includes(j.status))
  const completedJobs    = jobs.filter((j) => j.status === JOB_STATUS.COMPLETED)
  const disputedJobs     = jobs.filter((j) => [JOB_STATUS.DISPUTED, JOB_STATUS.RESOLVED].includes(j.status))

  const displayJobs = activeTab === 'active' ? activeJobs : activeTab === 'completed' ? completedJobs : disputedJobs

  const handlePay = async (job) => {
    setActionLoading(job.id)
    await payForJob(job.id)
    setActionLoading(null)
  }

  const handleConfirm = async (job) => {
    setConfirmJob(job)
  }

  const handleConfirmSubmit = async () => {
    if (!confirmJob) return
    setActionLoading(confirmJob.id)
    await confirmComplete(confirmJob.id)
    setActionLoading(null)
    setConfirmJob(null)
  }

  const handleDisputeSubmit = async (jobId, reason) => {
    setActionLoading(jobId)
    await openDispute(jobId, reason)
    setActionLoading(null)
    setDisputeJob(null)
  }

  const TABS = [
    { key: 'active',    label: 'Active',    count: activeJobs.length },
    { key: 'completed', label: 'Completed', count: completedJobs.length },
    { key: 'disputed',  label: 'Disputed',  count: disputedJobs.length },
  ]

  return (
    <AppShell>
      <PageHeader title="My Bookings" />

      {/* Tabs */}
      <div className="flex gap-1 px-content mb-4 overflow-x-auto scroll-smooth-x">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold border transition-all ${
              activeTab === tab.key
                ? 'bg-navy text-white border-navy'
                : 'bg-white text-ink-3 border-border'
            }`}
          >
            {tab.label}
            {tab.count > 0 && (
              <span
                className="w-4 h-4 rounded-full flex items-center justify-center text-white font-bold"
                style={{ fontSize: '0.6rem', background: activeTab === tab.key ? 'rgba(255,255,255,0.3)' : '#9CA3AF' }}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="px-content flex flex-col gap-3 pb-6">
        {jobsLoading ? (
          <><JobCardSkeleton /><JobCardSkeleton /><JobCardSkeleton /></>
        ) : displayJobs.length === 0 ? (
          <EmptyState
            icon={
              activeTab === 'active'
                ? <ClipboardList size={28} strokeWidth={1.6} />
                : activeTab === 'completed'
                  ? <CheckCircle2 size={28} strokeWidth={1.6} />
                  : <Scale size={28} strokeWidth={1.6} />
            }
            title={`No ${activeTab} bookings`}
            message={activeTab === 'active' ? 'Book a service to get started.' : `Your ${activeTab} jobs will appear here.`}
            action={activeTab === 'active' ? { label: 'Find an Artisan', onClick: () => goView(VIEWS.SERVICES) } : undefined}
          />
        ) : (
          displayJobs.map((job) => (
            <BookingCard
              key={job.id}
              job={job}
              walletBalance={balance}
              onOpen={(j) => goView(VIEWS.CHAT_ACTIVE, { jobId: j.id })}
              onPay={handlePay}
              onConfirm={handleConfirm}
              onDispute={(j) => setDisputeJob(j)}
              actionLoading={actionLoading}
            />
          ))
        )}
      </div>

      {/* Confirm complete modal */}
      <Modal
        open={!!confirmJob}
        onClose={() => setConfirmJob(null)}
        title="Confirm Job Complete?"
        showHandle
      >
        <p className="text-sm text-ink-2 mb-5">
          By confirming, you release <span className="font-bold text-brand">{formatNaira(confirmJob?.artisanPayout || 0)}</span> to {confirmJob?.artisanName}. This cannot be undone.
        </p>
        <div className="flex flex-col gap-3">
          <button onClick={handleConfirmSubmit} disabled={loading} className="btn-primary w-full py-4">
            {loading ? <Spinner size="sm" color="white" /> : 'Yes, Release Payment'}
          </button>
          <button onClick={() => setConfirmJob(null)} className="btn-outline w-full">Cancel</button>
        </div>
      </Modal>

      <DisputeModal
        open={!!disputeJob}
        onClose={() => setDisputeJob(null)}
        job={disputeJob}
        onSubmit={handleDisputeSubmit}
        loading={loading}
      />
    </AppShell>
  )
}

export default Bookings
