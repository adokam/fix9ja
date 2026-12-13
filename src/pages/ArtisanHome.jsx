import React, { useState } from 'react'
import { Inbox } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import WalletCard from '../components/features/WalletCard'
import Avatar from '../components/ui/Avatar'
import Badge from '../components/ui/Badge'
import { JobStatusBadge } from '../components/ui/Badge'
import { JobCardSkeleton } from '../components/ui/SkeletonLoader'
import EmptyState from '../components/ui/EmptyState'
import Modal from '../components/ui/Modal'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useWallet } from '../hooks/useWallet'
import { useNotifications } from '../hooks/useNotifications'
import { COMING_NEXT_MESSAGE } from '../lib/comingNext'
import { getGreeting, getFirstName, formatNaira, formatRelativeTime } from '../utils/format'
import { JOB_STATUS, KYC_STATUS } from '../utils/constants'
import toast from 'react-hot-toast'

// =============================================
// ICONS
// =============================================
const IconBell = ({ hasUnread }) => (
  <div className="relative">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
    {hasUnread && (
      <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-navy" style={{ background: '#EF4444' }} />
    )}
  </div>
)

const IconStar = ({ filled = true }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill={filled ? '#F5A623' : 'none'} stroke="#F5A623" strokeWidth="1.5">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
)

const IconCheck = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
)

const IconX = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
)

const IconSwitch = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="17 1 21 5 17 9"/>
    <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
    <polyline points="7 23 3 19 7 15"/>
    <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
  </svg>
)

// =============================================
// STAR RATING DISPLAY
// =============================================
const StarRating = ({ rating = 0, count = 0 }) => {
  const stars = Math.round(rating)
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {[1,2,3,4,5].map((i) => (
          <IconStar key={i} filled={i <= stars} />
        ))}
      </div>
      <span className="text-sm font-bold text-ink">{rating > 0 ? rating.toFixed(1) : '0.0'}</span>
      <span className="text-xs text-ink-3">({count} {count === 1 ? 'review' : 'reviews'})</span>
    </div>
  )
}

// =============================================
// JOB REQUEST CARD
// =============================================
const JobRequestCard = ({ job, onAccept, onDecline, accepting }) => {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-ink truncate">
            {job.skill || 'Service Request'}
          </p>
          <p className="text-xs text-ink-3 mt-0.5">
            {job.userName || 'Homeowner'} {job.userState ? `· ${job.userState}` : ''}
          </p>
        </div>
        <JobStatusBadge status={job.status} />
      </div>

      {job.description && (
        <p className="text-sm text-ink-2 mb-3 leading-snug line-clamp-2">
          {job.description}
        </p>
      )}

      {job.createdAt && (
        <p className="text-xs text-ink-4 mb-3">{formatRelativeTime(job.createdAt)}</p>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => onDecline(job.id)}
          className="flex-1 flex items-center justify-center gap-1.5 border border-border rounded-full py-2 text-sm font-bold text-ink-3 hover:bg-surface active:scale-95 transition-all"
        >
          <IconX />
          Decline
        </button>
        <button
          onClick={() => onAccept(job.id)}
          disabled={accepting === job.id}
          className="flex-1 btn-primary py-2 text-sm"
        >
          {accepting === job.id ? (
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Accepting...
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <IconCheck />
              Accept
            </span>
          )}
        </button>
      </div>
    </div>
  )
}

// =============================================
// ARTISAN DASHBOARD
// =============================================
const ArtisanHome = () => {
  const { userProfile, providerProfile, isKycVerified } = useAuth()
  const { goView, VIEWS, switchMode, MODES }        = useApp()
  const { balance, totalEarned }                    = useWallet()
  const { unreadCount }                             = useNotifications()

  // Jobs come in a later step. Requests show an empty state for now.
  const jobs = []
  const jobsLoading = false
  const [accepting]    = useState(null)
  const [showSwitch,   setShowSwitch]   = useState(false)

  const firstName    = getFirstName(userProfile?.fullName)
  const greeting     = getGreeting()
  const rating       = userProfile?.rating       || 0
  const reviewCount  = userProfile?.reviewCount  || 0
  const jobsCompleted= userProfile?.jobsCompleted|| 0

  // Open job requests (status === 'open', artisan not yet assigned)
  const openRequests = jobs.filter((j) => j.status === JOB_STATUS.OPEN && !j.artisanId)
  // Active jobs (already accepted)
  const activeJobs   = jobs.filter((j) => j.status !== JOB_STATUS.COMPLETED && j.status !== JOB_STATUS.OPEN)

  const handleAccept = async () => {
    toast.error(COMING_NEXT_MESSAGE)
  }

  const handleDecline = async () => {
    toast.error(COMING_NEXT_MESSAGE)
  }

  return (
    <AppShell>
      {/* ====== NAVY HEADER ====== */}
      <header
        className="px-content"
        style={{
          background:    '#0A192F',
          paddingTop:    'max(env(safe-area-inset-top), 16px)',
          paddingBottom: '20px',
        }}
      >
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <Avatar
              src={userProfile?.photoURL}
              name={userProfile?.fullName}
              size="lg"
              ring
            />
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <p className="text-base font-bold text-white">
                  {firstName || 'Artisan'}
                </p>
                {isKycVerified && (
                  <Badge variant="success" size="sm" dot>Verified</Badge>
                )}
                {!isKycVerified && userProfile?.kycStatus === KYC_STATUS.PENDING && (
                  <Badge variant="warning" size="sm">KYC Pending</Badge>
                )}
              </div>
              <p className="text-xs text-white/50">
                {userProfile?.skill || 'Artisan'} {userProfile?.state ? `· ${userProfile.state}` : ''}
              </p>
            </div>
          </div>

          <button
            onClick={() => goView(VIEWS.NOTIFICATIONS)}
            className="w-10 h-10 flex items-center justify-center rounded-full text-white/80 hover:bg-white/10 transition-colors"
          >
            <IconBell hasUnread={unreadCount > 0} />
          </button>
        </div>

        {/* Earnings wallet card */}
        <WalletCard
          balance={balance}
          onFund={() => goView(VIEWS.WALLET)}
          onWithdraw={() => goView(VIEWS.WALLET, { openWithdraw: true })}
          showWithdraw
          compact
        />
      </header>

      {/* ====== SCROLLABLE CONTENT ====== */}
      <div className="px-content pt-5 flex flex-col gap-6 pb-6">

        {providerProfile?.status === 'pending' && (
          <div className="rounded-sm p-3" style={{ background: '#FEF9EE', border: '1px solid #F5A62340' }}>
            <p className="text-xs font-bold text-ink">Artisan profile waiting for approval</p>
            <p className="text-xs text-ink-3 mt-0.5">
              Homeowners will see you in the services list after an admin approves your profile.
            </p>
            <button onClick={() => goView(VIEWS.ARTISAN_ONBOARDING)} className="text-xs font-bold text-brand mt-2 underline">
              View or edit artisan profile
            </button>
          </div>
        )}
        {providerProfile?.status === 'rejected' && (
          <div className="rounded-sm p-3" style={{ background: '#FEF2F2', border: '1px solid #fecaca' }}>
            <p className="text-xs font-bold text-ink">Artisan profile not approved yet</p>
            <p className="text-xs text-ink-3 mt-0.5">
              Check your details. Save again to send it back for review.
            </p>
            <button onClick={() => goView(VIEWS.ARTISAN_ONBOARDING)} className="text-xs font-bold text-brand mt-2 underline">
              Edit artisan profile
            </button>
          </div>
        )}
        {providerProfile?.status === 'approved' && (
          <button onClick={() => goView(VIEWS.ARTISAN_ONBOARDING)} className="text-sm font-semibold text-brand text-left">
            Edit artisan profile
          </button>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="card p-3 flex flex-col items-center gap-1">
            <p className="text-lg font-bold text-ink">{jobsCompleted}</p>
            <p className="text-xs text-ink-3 text-center leading-tight">Jobs Done</p>
          </div>
          <div className="card p-3 flex flex-col items-center gap-1">
            <p className="text-lg font-bold text-ink">{rating.toFixed(1)}</p>
            <p className="text-xs text-ink-3 text-center leading-tight">Rating</p>
          </div>
          <div className="card p-3 flex flex-col items-center gap-1">
            <p className="text-lg font-bold text-ink" style={{ fontSize: '0.95rem' }}>
              {formatNaira(totalEarned)}
            </p>
            <p className="text-xs text-ink-3 text-center leading-tight">Total Earned</p>
          </div>
        </div>

        {/* Rating stars */}
        <div className="card p-4">
          <p className="text-sm font-bold text-ink mb-2">Your Rating</p>
          <StarRating rating={rating} count={reviewCount} />
          {!isKycVerified && (
            <div
              className="mt-3 rounded-sm p-3 flex items-start gap-2"
              style={{ background: '#FEF9EE', border: '1px solid #F5A623' + '40' }}
            >
              <span className="text-amber flex-shrink-0 mt-0.5"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></span>
              <div>
                <p className="text-xs font-bold text-ink">Complete KYC to unlock all features</p>
                <p className="text-xs text-ink-3 mt-0.5">Identity checks come with the wallet in a later step.</p>
                <button
                  onClick={() => goView(VIEWS.KYC)}
                  className="text-xs font-bold text-brand mt-2 underline"
                >
                  Complete KYC now
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Active jobs */}
        {activeJobs.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="section-title mb-0">Active Jobs</h2>
              <button
                onClick={() => goView(VIEWS.ARTISAN_JOBS)}
                className="text-sm font-semibold text-brand"
              >
                See all
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {activeJobs.slice(0, 2).map((job) => (
                <button
                  key={job.id}
                  onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                  className="card p-4 text-left w-full active:scale-[0.98] transition-transform"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-sm font-bold text-ink truncate flex-1">
                      {job.skill || 'Service Request'}
                    </p>
                    <JobStatusBadge status={job.status} />
                  </div>
                  <p className="text-xs text-ink-3">
                    {job.userName || 'Homeowner'} {job.userState ? `· ${job.userState}` : ''}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* New job requests */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title mb-0">
              New Requests
              {openRequests.length > 0 && (
                <span
                  className="ml-2 inline-flex items-center justify-center w-5 h-5 rounded-full text-white font-bold"
                  style={{ fontSize: '0.6rem', background: '#EF4444' }}
                >
                  {openRequests.length}
                </span>
              )}
            </h2>
            {openRequests.length > 0 && (
              <button
                onClick={() => goView(VIEWS.ARTISAN_JOBS)}
                className="text-sm font-semibold text-brand"
              >
                See all
              </button>
            )}
          </div>

          {jobsLoading ? (
            <div className="flex flex-col gap-3">
              <JobCardSkeleton />
              <JobCardSkeleton />
            </div>
          ) : openRequests.length === 0 ? (
            <EmptyState
              icon={<Inbox size={24} strokeWidth={1.6} />}
              title="No new requests"
              message="Job requests come in the next step of the rebuild"
              compact
            />
          ) : (
            <div className="flex flex-col gap-3">
              {openRequests.slice(0, 3).map((job) => (
                <JobRequestCard
                  key={job.id}
                  job={job}
                  onAccept={handleAccept}
                  onDecline={handleDecline}
                  accepting={accepting}
                />
              ))}
            </div>
          )}
        </section>

        {/* Switch to Homeowner mode */}
        <button
          onClick={() => setShowSwitch(true)}
          className="card p-4 w-full flex items-center gap-3 text-left active:scale-[0.98] transition-transform"
        >
          <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-ink-3 flex-shrink-0">
            <IconSwitch />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-ink">Switch to Homeowner Mode</p>
            <p className="text-xs text-ink-3 mt-0.5">Book services and pay bills</p>
          </div>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </button>

      </div>

      {/* Switch mode confirmation modal */}
      <Modal
        open={showSwitch}
        onClose={() => setShowSwitch(false)}
        title="Switch to Homeowner Mode?"
        showHandle
      >
        <p className="text-sm text-ink-2 mb-5">
          You will be taken to the homeowner dashboard. You can always switch back to artisan mode from your account settings.
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={() => {
              setShowSwitch(false)
              switchMode(MODES.HOMEOWNER)
            }}
            className="btn-primary w-full"
          >
            Yes, Switch Mode
          </button>
          <button
            onClick={() => setShowSwitch(false)}
            className="btn-outline w-full"
          >
            Cancel
          </button>
        </div>
      </Modal>
    </AppShell>
  )
}

export default ArtisanHome
