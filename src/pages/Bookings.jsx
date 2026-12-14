import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ClipboardList, CheckCircle2, XCircle } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Modal from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import JobCard from '../components/features/JobCard'
import { JobCardSkeleton } from '../components/ui/SkeletonLoader'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { JOB_STATUS, ACTIVE_JOB_STATUSES } from '../utils/constants'
import { formatNaira } from '../utils/format'
import {
  fetchMyJobs, acceptQuote, rejectQuote, cancelJob, subscribeToMyJobs,
} from '../supabase/jobs'

// Homeowner bookings. Real jobs from Supabase.
// Accepting a quote stops at awaiting escrow payment in this step.
const Bookings = () => {
  const { currentUser } = useAuth()
  const { goView, VIEWS } = useApp()
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [activeTab, setActiveTab] = useState('active')
  const [actionLoading, setActionLoading] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null)

  const load = useCallback(async () => {
    if (!currentUser?.id) return
    try {
      const rows = await fetchMyJobs(currentUser.id, 'homeowner')
      setJobs(rows)
      setLoadError('')
    } catch (err) {
      console.error('[Bookings] load failed', err)
      setLoadError('Bookings could not load. Please check your network then try again.')
    } finally {
      setLoading(false)
    }
  }, [currentUser?.id])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!currentUser?.id) return undefined
    return subscribeToMyJobs(currentUser.id, load)
  }, [currentUser?.id, load])

  const activeJobs = jobs.filter((j) => ACTIVE_JOB_STATUSES.includes(j.status))
  const completedJobs = jobs.filter((j) => [JOB_STATUS.COMPLETED, JOB_STATUS.RESOLVED].includes(j.status))
  const cancelledJobs = jobs.filter((j) =>
    [JOB_STATUS.CANCELLED, JOB_STATUS.REJECTED_BY_ARTISAN].includes(j.status))

  const displayJobs = activeTab === 'active'
    ? activeJobs
    : activeTab === 'completed' ? completedJobs : cancelledJobs

  const runAction = async (job, action) => {
    setActionLoading(job.id)
    try {
      const updated = await action()
      setJobs((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)))
      return updated
    } catch (err) {
      console.error('[Bookings] action failed', err)
      toast.error(err.message || 'That change could not save. Please try again.')
      return null
    } finally {
      setActionLoading(null)
      setConfirmAction(null)
    }
  }

  const handleAccept = async (job) => {
    const updated = await runAction(job, () => acceptQuote(job.id))
    if (updated) toast.success('Quote accepted. Payment into escrow opens in the next step.')
  }

  const handleRejectQuote = async (job) => {
    const updated = await runAction(job, () => rejectQuote(job.id))
    if (updated) toast.success('Quote rejected. Keep negotiating in chat.')
  }

  const handleCancel = async (job) => {
    const updated = await runAction(job, () => cancelJob(job.id))
    if (updated) toast.success('Booking cancelled.')
  }

  const tabs = [
    { key: 'active', label: 'Active', count: activeJobs.length },
    { key: 'completed', label: 'Completed', count: completedJobs.length },
    { key: 'cancelled', label: 'Cancelled', count: cancelledJobs.length },
  ]

  const confirmCopy = confirmAction?.type === 'accept'
    ? {
        title: 'Accept this quote?',
        body: `You agree to pay ${formatNaira(confirmAction.job.quoteAmount)} into escrow inside Fix9ja. Payment opens in the next step. Work starts after payment is confirmed.`,
        button: 'Yes, Accept Quote',
        run: () => handleAccept(confirmAction.job),
      }
    : confirmAction?.type === 'rejectQuote'
      ? {
          title: 'Reject this quote?',
          body: 'The quote will be cleared. The artisan can send a fresh quote. Chat stays open so you can keep negotiating.',
          button: 'Yes, Reject Quote',
          run: () => handleRejectQuote(confirmAction.job),
        }
      : confirmAction?.type === 'cancel'
        ? {
            title: 'Cancel this booking?',
            body: 'The artisan will see this booking as cancelled. This cannot be undone.',
            button: 'Yes, Cancel Booking',
            run: () => handleCancel(confirmAction.job),
          }
        : null

  return (
    <AppShell>
      <PageHeader title="My Bookings" subtitle="Jobs you booked with artisans" />

      <div className="flex gap-1 px-content mt-4 mb-4 overflow-x-auto scroll-smooth-x">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-bold border transition-all ${
              activeTab === tab.key
                ? 'bg-navy text-white border-navy'
                : 'bg-white text-ink-3 border-border'
            }`}
          >
            {tab.label}
            {tab.count > 0 && (
              <span
                className="min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-white font-bold"
                style={{ fontSize: '0.6rem', background: activeTab === tab.key ? 'rgba(255,255,255,0.3)' : '#9CA3AF' }}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="px-content flex flex-col gap-3 pb-8">
        {loading ? (
          <><JobCardSkeleton /><JobCardSkeleton /></>
        ) : loadError ? (
          <div className="card p-5 text-center">
            <p className="text-base font-bold text-ink mb-1">Bookings could not load</p>
            <p className="text-sm text-ink-3 mb-4">{loadError}</p>
            <button type="button" onClick={load} className="btn-primary px-6 min-h-[44px]">
              Try Again
            </button>
          </div>
        ) : displayJobs.length === 0 ? (
          <EmptyState
            icon={activeTab === 'active'
              ? <ClipboardList size={28} strokeWidth={1.6} />
              : activeTab === 'completed'
                ? <CheckCircle2 size={28} strokeWidth={1.6} />
                : <XCircle size={28} strokeWidth={1.6} />}
            title={`No ${activeTab} bookings`}
            message={activeTab === 'active'
              ? 'Pick an artisan and send a booking request. The artisan will quote after seeing your job.'
              : `Your ${activeTab} bookings will show here.`}
            action={activeTab === 'active'
              ? { label: 'Find an Artisan', onClick: () => goView(VIEWS.SERVICES) }
              : undefined}
            compact
          />
        ) : (
          displayJobs.map((job) => (
            <JobCard key={job.id} job={job} viewAs="homeowner">
              <div className="flex gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                  className="flex-1 border border-border rounded-full py-2 min-h-[44px] text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all min-w-[100px]"
                >
                  Open Chat
                </button>

                {job.status === JOB_STATUS.QUOTED && (
                  <>
                    <button
                      type="button"
                      disabled={actionLoading === job.id}
                      onClick={() => setConfirmAction({ type: 'accept', job })}
                      className="flex-1 btn-primary py-2 min-h-[44px] text-sm min-w-[110px]"
                    >
                      {actionLoading === job.id ? <Spinner size="sm" color="white" /> : 'Accept Quote'}
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading === job.id}
                      onClick={() => setConfirmAction({ type: 'rejectQuote', job })}
                      className="flex-shrink-0 border border-border rounded-full py-2 px-4 min-h-[44px] text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all"
                    >
                      Reject Quote
                    </button>
                  </>
                )}

                {[JOB_STATUS.PENDING_QUOTE, JOB_STATUS.QUOTED].includes(job.status) && (
                  <button
                    type="button"
                    disabled={actionLoading === job.id}
                    onClick={() => setConfirmAction({ type: 'cancel', job })}
                    className="flex-shrink-0 border border-danger/30 rounded-full py-2 px-4 min-h-[44px] text-sm font-bold text-danger hover:bg-red-50 active:scale-95 transition-all"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </JobCard>
          ))
        )}
      </div>

      <Modal
        open={Boolean(confirmCopy)}
        onClose={() => setConfirmAction(null)}
        title={confirmCopy?.title}
        showHandle
      >
        <div className="px-5 pb-6">
          <p className="text-sm text-ink-2 leading-relaxed mb-5">{confirmCopy?.body}</p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={confirmCopy?.run}
              disabled={Boolean(actionLoading)}
              className="btn-primary w-full py-4"
            >
              {actionLoading ? <Spinner size="sm" color="white" /> : confirmCopy?.button}
            </button>
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="btn-outline w-full py-3"
            >
              Go Back
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  )
}

export default Bookings
