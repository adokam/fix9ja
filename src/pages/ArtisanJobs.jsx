import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Inbox, Wrench, CheckCircle2, XCircle } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Modal from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import JobCard from '../components/features/JobCard'
import { JobCardSkeleton } from '../components/ui/SkeletonLoader'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { JOB_STATUS, COMMISSION_RATE } from '../utils/constants'
import { formatNaira } from '../utils/format'
import {
  fetchMyJobs, sendQuote, rejectJobByArtisan, subscribeToMyJobs,
} from '../supabase/jobs'

// Quote form. Minimum quote is ₦500.
// Commission maths shows what Fix9ja will take when payment opens.
const QuoteModal = ({ job, onClose, onSaved }) => {
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (job) {
      setAmount(job.quoteAmount ? String(job.quoteAmount) : '')
      setNote(job.quoteNote || '')
      setError('')
    }
  }, [job])

  if (!job) return null

  const amountNum = parseFloat(amount) || 0
  const commission = Math.round(amountNum * COMMISSION_RATE)
  const youReceive = amountNum - commission

  const handleSubmit = async () => {
    if (!amountNum || amountNum < 500) {
      setError('Minimum quote amount is ₦500.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const updated = await sendQuote(job.id, amountNum, note)
      toast.success('Quote sent. The homeowner can accept it or negotiate in chat.')
      onSaved(updated)
      onClose()
    } catch (err) {
      console.error('[ArtisanJobs] quote failed', err)
      setError(err.message || 'Quote could not send. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={Boolean(job)} onClose={onClose} title={job.quoteAmount ? 'Update Quote' : 'Send Quote'} showHandle showClose>
      <div className="px-5 pb-6 flex flex-col gap-4">
        <p className="text-sm text-ink-2 leading-relaxed">
          Set your price for this job after seeing the description plus photos.
          The homeowner will see your quote and can negotiate in chat.
        </p>

        <div>
          <label className="block text-sm font-bold text-ink mb-1.5" htmlFor="quote-amount">Your price</label>
          <input
            id="quote-amount"
            type="number"
            inputMode="numeric"
            min="500"
            className="input-field"
            placeholder="Example: 20000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-ink mb-1.5" htmlFor="quote-note">Short note (optional)</label>
          <textarea
            id="quote-note"
            className="input-field min-h-[80px]"
            placeholder="Example: Price covers labour plus transport. Parts are extra if needed."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
          />
        </div>

        {amountNum >= 500 && (
          <div className="bg-surface border border-border rounded-md p-3 flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-3">Quote amount</span>
              <span className="font-bold text-ink">{formatNaira(amountNum)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-3">Fix9ja fee when payment opens</span>
              <span className="font-bold text-ink">{formatNaira(commission)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-1.5">
              <span className="text-ink-3">You would receive</span>
              <span className="font-bold text-brand">{formatNaira(youReceive)}</span>
            </div>
          </div>
        )}

        {error && (
          <p className="text-sm font-semibold text-danger bg-red-50 border border-red-200 rounded-md p-3">{error}</p>
        )}

        <button type="button" onClick={handleSubmit} disabled={saving} className="btn-primary w-full py-4">
          {saving ? <Spinner size="sm" color="white" /> : job.quoteAmount ? 'Update Quote' : 'Send Quote'}
        </button>
      </div>
    </Modal>
  )
}

// Artisan jobs. Real booking requests sent to this artisan.
const ArtisanJobs = () => {
  const { currentUser } = useAuth()
  const { goView, VIEWS } = useApp()
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [activeTab, setActiveTab] = useState('new')
  const [quoteJob, setQuoteJob] = useState(null)
  const [rejectJob, setRejectJob] = useState(null)
  const [actionLoading, setActionLoading] = useState(null)

  const load = useCallback(async () => {
    if (!currentUser?.id) return
    try {
      const rows = await fetchMyJobs(currentUser.id, 'artisan')
      setJobs(rows)
      setLoadError('')
    } catch (err) {
      console.error('[ArtisanJobs] load failed', err)
      setLoadError('Jobs could not load. Please check your network then try again.')
    } finally {
      setLoading(false)
    }
  }, [currentUser?.id])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!currentUser?.id) return undefined
    return subscribeToMyJobs(currentUser.id, load)
  }, [currentUser?.id, load])

  const mergeJob = (updated) => {
    setJobs((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)))
  }

  const handleReject = async () => {
    if (!rejectJob) return
    setActionLoading(rejectJob.id)
    try {
      const updated = await rejectJobByArtisan(rejectJob.id)
      mergeJob(updated)
      toast.success('Job rejected. The homeowner will see it as rejected.')
      setRejectJob(null)
    } catch (err) {
      console.error('[ArtisanJobs] reject failed', err)
      toast.error(err.message || 'That change could not save. Please try again.')
    } finally {
      setActionLoading(null)
    }
  }

  const groups = {
    new: jobs.filter((j) => j.status === JOB_STATUS.PENDING_QUOTE),
    quoted: jobs.filter((j) => j.status === JOB_STATUS.QUOTED),
    accepted: jobs.filter((j) => [
      JOB_STATUS.ACCEPTED_AWAITING_PAYMENT,
      JOB_STATUS.IN_PROGRESS,
      JOB_STATUS.DONE_REQUESTED,
      JOB_STATUS.DISPUTED,
    ].includes(j.status)),
    closed: jobs.filter((j) => [
      JOB_STATUS.COMPLETED,
      JOB_STATUS.RESOLVED,
      JOB_STATUS.CANCELLED,
      JOB_STATUS.REJECTED_BY_ARTISAN,
    ].includes(j.status)),
  }

  const tabs = [
    { key: 'new', label: 'New Requests', count: groups.new.length },
    { key: 'quoted', label: 'Quoted', count: groups.quoted.length },
    { key: 'accepted', label: 'Accepted', count: groups.accepted.length },
    { key: 'closed', label: 'Done or Cancelled', count: groups.closed.length },
  ]

  const displayJobs = groups[activeTab] || []

  const emptyCopy = {
    new: {
      icon: <Inbox size={28} strokeWidth={1.6} />,
      title: 'No new requests',
      message: 'Booking requests from homeowners will show here. Keep your profile complete so customers can find you.',
    },
    quoted: {
      icon: <Wrench size={28} strokeWidth={1.6} />,
      title: 'No quoted jobs',
      message: 'Jobs you quote will show here while the homeowner decides.',
    },
    accepted: {
      icon: <CheckCircle2 size={28} strokeWidth={1.6} />,
      title: 'No accepted jobs',
      message: 'Jobs with an accepted quote will show here. Work starts after escrow payment is confirmed inside Fix9ja.',
    },
    closed: {
      icon: <XCircle size={28} strokeWidth={1.6} />,
      title: 'Nothing closed yet',
      message: 'Completed, cancelled plus rejected jobs will show here.',
    },
  }[activeTab]

  return (
    <AppShell>
      <PageHeader title="My Jobs" subtitle="Booking requests sent to you" />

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
            <p className="text-base font-bold text-ink mb-1">Jobs could not load</p>
            <p className="text-sm text-ink-3 mb-4">{loadError}</p>
            <button type="button" onClick={load} className="btn-primary px-6 min-h-[44px]">
              Try Again
            </button>
          </div>
        ) : displayJobs.length === 0 ? (
          <EmptyState
            icon={emptyCopy.icon}
            title={emptyCopy.title}
            message={emptyCopy.message}
            compact
          />
        ) : (
          displayJobs.map((job) => (
            <JobCard key={job.id} job={job} viewAs="artisan">
              <div className="flex gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                  className="flex-1 border border-border rounded-full py-2 min-h-[44px] text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all min-w-[100px]"
                >
                  Open Chat
                </button>

                {[JOB_STATUS.PENDING_QUOTE, JOB_STATUS.QUOTED].includes(job.status) && (
                  <>
                    <button
                      type="button"
                      onClick={() => setQuoteJob(job)}
                      className="flex-1 btn-primary py-2 min-h-[44px] text-sm min-w-[110px]"
                    >
                      {job.quoteAmount ? 'Update Quote' : 'Send Quote'}
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading === job.id}
                      onClick={() => setRejectJob(job)}
                      className="flex-shrink-0 border border-danger/30 rounded-full py-2 px-4 min-h-[44px] text-sm font-bold text-danger hover:bg-red-50 active:scale-95 transition-all"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </JobCard>
          ))
        )}
      </div>

      <QuoteModal job={quoteJob} onClose={() => setQuoteJob(null)} onSaved={mergeJob} />

      <Modal
        open={Boolean(rejectJob)}
        onClose={() => setRejectJob(null)}
        title="Reject this job?"
        showHandle
      >
        <div className="px-5 pb-6">
          <p className="text-sm text-ink-2 leading-relaxed mb-5">
            The homeowner will see this job as rejected by artisan. This cannot be undone.
          </p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleReject}
              disabled={Boolean(actionLoading)}
              className="btn-primary w-full py-4"
              style={{ background: '#EF4444' }}
            >
              {actionLoading ? <Spinner size="sm" color="white" /> : 'Yes, Reject Job'}
            </button>
            <button
              type="button"
              onClick={() => setRejectJob(null)}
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

export default ArtisanJobs
