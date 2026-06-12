import React, { useEffect, useState } from 'react'
import { Inbox, Wrench, CheckCircle2 } from 'lucide-react'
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
import { subscribeToArtisanJobs, updateJob } from '../firebase/db'
import { formatNaira, formatRelativeTime } from '../utils/format'
import { JOB_STATUS } from '../utils/constants'
import toast from 'react-hot-toast'

// =============================================
// QUOTE MODAL
// =============================================
const QuoteModal = ({ open, onClose, job, onSubmit, loading }) => {
  const [amount, setAmount] = useState('')
  const [note,   setNote]   = useState('')
  const [error,  setError]  = useState('')

  const COMMISSION_RATE = 0.10

  const amountNum    = parseFloat(amount) || 0
  const commission   = Math.round(amountNum * COMMISSION_RATE * 100) / 100
  const youReceive   = amountNum - commission

  const handleSubmit = () => {
    if (!amount || amountNum < 500) {
      setError('Minimum quote amount is N500')
      return
    }
    onSubmit(job?.id, amountNum, note.trim())
  }

  const handleClose = () => { setAmount(''); setNote(''); setError(''); onClose() }

  return (
    <Modal open={open} onClose={handleClose} title="Send Quote" showHandle showClose>
      <div className="flex flex-col gap-4 pb-2">
        <p className="text-sm text-ink-2">
          Set your price for this job. The homeowner will see your quote and decide to pay or negotiate in chat.
        </p>

        <div>
          <label className="text-sm font-semibold text-ink-2 block mb-1.5">Your price</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-3 font-bold text-sm">N</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setError('') }}
              placeholder="0"
              inputMode="numeric"
              className={`input-field pl-8 ${error ? 'error' : ''}`}
            />
          </div>
          {error && <p className="text-xs text-danger mt-1">{error}</p>}
        </div>

        {/* Earnings breakdown */}
        {amountNum >= 500 && (
          <div className="rounded-sm p-3 flex flex-col gap-2" style={{ background: '#F0FDF4', border: '1px solid #bbf7d0' }}>
            <div className="flex items-center justify-between">
              <p className="text-xs text-ink-3">Quote amount</p>
              <p className="text-xs font-semibold text-ink">{formatNaira(amountNum)}</p>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-ink-3">Fix9ja commission (10%)</p>
              <p className="text-xs font-semibold text-danger">-{formatNaira(commission)}</p>
            </div>
            <div className="flex items-center justify-between border-t border-green-200 pt-2">
              <p className="text-xs font-bold text-brand">You receive</p>
              <p className="text-sm font-bold text-brand">{formatNaira(youReceive)}</p>
            </div>
          </div>
        )}

        <div>
          <label className="text-sm font-semibold text-ink-2 block mb-1.5">
            Note <span className="font-normal text-ink-4">(optional)</span>
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Price includes materials and 1 hour of labour"
            rows={3}
            className="input-field resize-none"
            maxLength={200}
          />
        </div>

        <button onClick={handleSubmit} disabled={loading} className="btn-primary w-full py-4">
          {loading ? <Spinner size="sm" color="white" /> : 'Send Quote'}
        </button>
        <button onClick={handleClose} className="btn-ghost w-full">Cancel</button>
      </div>
    </Modal>
  )
}

// =============================================
// ARTISAN JOB CARD
// =============================================
const ArtisanJobCard = ({ job, uid, onOpenChat, onAccept, onDecline, onQuote, onMarkDone, actionLoading }) => {
  const isMyJob      = job.artisanId === uid
  const isOpenForMe  = job.status === JOB_STATUS.OPEN && !job.artisanId
  const canQuote     = isMyJob && ['open', 'quoted'].includes(job.status)
  const canMarkDone  = isMyJob && ['paid', 'in_progress'].includes(job.status)
  const isActive     = isMyJob && ![JOB_STATUS.COMPLETED, JOB_STATUS.OPEN].includes(job.status)

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-ink truncate">{job.skill || 'Service Request'}</p>
          <p className="text-xs text-ink-3 mt-0.5">
            {job.userName || 'Homeowner'}
            {job.userState ? ` · ${job.userState}` : ''}
            {job.createdAt ? ` · ${formatRelativeTime(job.createdAt)}` : ''}
          </p>
        </div>
        <JobStatusBadge status={job.status} />
      </div>

      {job.description && (
        <p className="text-sm text-ink-2 mb-3 line-clamp-2 leading-snug">{job.description}</p>
      )}

      {/* Quote info */}
      {job.quoteAmount > 0 && isMyJob && (
        <div className="flex items-center justify-between rounded-sm p-2.5 mb-3" style={{ background: '#F0FDF4' }}>
          <p className="text-xs text-brand font-semibold">Your quote</p>
          <p className="text-sm font-bold text-brand">{formatNaira(job.quoteAmount)}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 flex-wrap">
        {isOpenForMe && (
          <>
            <button
              onClick={() => onDecline(job.id)}
              className="flex-1 border border-border rounded-full py-2 text-sm font-bold text-ink-3 active:scale-95 transition-all"
            >
              Decline
            </button>
            <button
              onClick={() => onAccept(job)}
              disabled={actionLoading === job.id}
              className="flex-1 btn-primary py-2 text-sm"
            >
              {actionLoading === job.id ? <Spinner size="sm" color="white" /> : 'Accept'}
            </button>
          </>
        )}

        {isActive && (
          <button
            onClick={() => onOpenChat(job)}
            className="flex-1 border border-border rounded-full py-2 text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all"
          >
            Open Chat
          </button>
        )}

        {canQuote && (
          <button
            onClick={() => onQuote(job)}
            className="flex-1 btn-primary py-2 text-sm"
          >
            {job.quoteAmount > 0 ? 'Update Quote' : 'Send Quote'}
          </button>
        )}

        {canMarkDone && (
          <button
            onClick={() => onMarkDone(job.id)}
            disabled={actionLoading === job.id}
            className="flex-1 py-2 text-sm font-bold text-white rounded-full active:scale-95 transition-all"
            style={{ background: '#2A5A27' }}
          >
            {actionLoading === job.id ? <Spinner size="sm" color="white" /> : 'Mark as Done'}
          </button>
        )}
      </div>
    </div>
  )
}

// =============================================
// ARTISAN JOBS PAGE
// =============================================
const ArtisanJobs = () => {
  const { currentUser, userProfile } = useAuth()
  const { goView, VIEWS }            = useApp()
  const { submitQuote, markJobDone, loading } = useJob()

  const [jobs,          setJobs]          = useState([])
  const [jobsLoading,   setJobsLoading]   = useState(true)
  const [activeTab,     setActiveTab]     = useState('requests')
  const [actionLoading, setActionLoading] = useState(null)
  const [quoteJob,      setQuoteJob]      = useState(null)

  useEffect(() => {
    if (!currentUser) return
    // Error handler is required — without it a missing Firestore index
    // would leave the skeleton spinning forever.
    const unsub = subscribeToArtisanJobs(
      currentUser.uid,
      (data) => { setJobs(data); setJobsLoading(false) },
      ()      => { setJobsLoading(false) },
    )
    return unsub
  }, [currentUser])

  const openRequests = jobs.filter((j) => j.status === JOB_STATUS.OPEN && !j.artisanId && !j.declinedBy?.[currentUser?.uid])
  const activeJobs   = jobs.filter((j) => j.artisanId === currentUser?.uid && ![JOB_STATUS.COMPLETED, JOB_STATUS.OPEN].includes(j.status))
  const completedJobs= jobs.filter((j) => j.artisanId === currentUser?.uid && j.status === JOB_STATUS.COMPLETED)

  const tabMap = { requests: openRequests, active: activeJobs, completed: completedJobs }
  const displayJobs = tabMap[activeTab] || []

  const handleAccept = async (job) => {
    setActionLoading(job.id)
    try {
      await updateJob(job.id, {
        artisanId:    currentUser.uid,
        artisanName:  userProfile?.fullName,
        artisanSkill: userProfile?.skill,
        status:       JOB_STATUS.QUOTED,
      })
      toast.success('Job accepted!')
      goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })
    } catch {
      toast.error('Could not accept job. Please try again.')
    } finally {
      setActionLoading(null)
    }
  }

  const handleDecline = async (jobId) => {
    try {
      await updateJob(jobId, { [`declinedBy.${currentUser.uid}`]: true })
    } catch {
      toast.error('Could not decline job.')
    }
  }

  const handleMarkDone = async (jobId) => {
    setActionLoading(jobId)
    await markJobDone(jobId)
    setActionLoading(null)
  }

  const handleQuoteSubmit = async (jobId, amount, note) => {
    const success = await submitQuote(jobId, amount, note)
    if (success) setQuoteJob(null)
  }

  const TABS = [
    { key: 'requests',  label: 'Requests',  count: openRequests.length },
    { key: 'active',    label: 'Active',    count: activeJobs.length },
    { key: 'completed', label: 'Completed', count: completedJobs.length },
  ]

  return (
    <AppShell>
      <PageHeader title="My Jobs" />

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
              activeTab === 'requests'
                ? <Inbox size={28} strokeWidth={1.6} />
                : activeTab === 'active'
                  ? <Wrench size={28} strokeWidth={1.6} />
                  : <CheckCircle2 size={28} strokeWidth={1.6} />
            }
            title={
              activeTab === 'requests' ? 'No new requests'
              : activeTab === 'active' ? 'No active jobs'
              : 'No completed jobs yet'
            }
            message={
              activeTab === 'requests'
                ? 'New job requests from homeowners in your area will appear here.'
                : activeTab === 'active'
                ? 'Accept a job request to get started.'
                : 'Completed jobs will appear here.'
            }
          />
        ) : (
          displayJobs.map((job) => (
            <ArtisanJobCard
              key={job.id}
              job={job}
              uid={currentUser?.uid}
              onOpenChat={(j) => goView(VIEWS.CHAT_ACTIVE, { jobId: j.id })}
              onAccept={handleAccept}
              onDecline={handleDecline}
              onQuote={(j) => setQuoteJob(j)}
              onMarkDone={handleMarkDone}
              actionLoading={actionLoading}
            />
          ))
        )}
      </div>

      <QuoteModal
        open={!!quoteJob}
        onClose={() => setQuoteJob(null)}
        job={quoteJob}
        onSubmit={handleQuoteSubmit}
        loading={loading}
      />
    </AppShell>
  )
}

export default ArtisanJobs
