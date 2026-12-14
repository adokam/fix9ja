import React, { useCallback, useEffect, useState } from 'react'
import { Bell, ChevronRight, Inbox, Wrench, Pencil, Repeat } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import WalletCard from '../components/features/WalletCard'
import Avatar from '../components/ui/Avatar'
import Badge from '../components/ui/Badge'
import { JobStatusBadge } from '../components/ui/Badge'
import Modal from '../components/ui/Modal'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useWallet } from '../hooks/useWallet'
import { useNotifications } from '../hooks/useNotifications'
import { getFirstName, formatNaira, formatRelativeTime } from '../utils/format'
import { JOB_STATUS, ACTIVE_JOB_STATUSES } from '../utils/constants'
import { fetchMyJobs, subscribeToMyJobs } from '../supabase/jobs'

const STATUS_COPY = {
  approved: { badge: 'Approved', variant: 'success', title: 'Your artisan profile is live', message: 'Homeowners can see you in the services list.' },
  pending: { badge: 'Waiting for approval', variant: 'warning', title: 'Artisan profile waiting for approval', message: 'Homeowners will see you in the services list after an admin approves your profile.' },
  rejected: { badge: 'Not approved yet', variant: 'danger', title: 'Artisan profile not approved yet', message: 'Check your details. Save again to send it back for review.' },
}

const SectionHead = ({ title, actionLabel, onAction }) => (
  <div className="flex items-center justify-between mb-3">
    <h2 className="section-title mb-0">{title}</h2>
    {actionLabel && (
      <button onClick={onAction} className="text-sm font-semibold text-brand flex items-center gap-0.5">
        {actionLabel} <ChevronRight size={16} />
      </button>
    )}
  </div>
)

const CompactEmpty = ({ Icon, title, message }) => (
  <div className="card flex items-center gap-3 p-4">
    <span className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-ink-3 flex-shrink-0">
      <Icon size={20} strokeWidth={1.8} />
    </span>
    <div className="min-w-0">
      <p className="text-sm font-bold text-ink">{title}</p>
      <p className="text-xs text-ink-3 mt-0.5">{message}</p>
    </div>
  </div>
)

// Artisan home. Profile and status first. Requests and active jobs next.
// Earnings strip stays compact while the wallet is not ready.
const ArtisanHome = () => {
  const { currentUser, userProfile, providerProfile, isKycVerified } = useAuth()
  const { goView, VIEWS, switchMode, MODES } = useApp()
  const { balance, totalEarned } = useWallet()
  const { unreadCount } = useNotifications()
  const [showSwitch, setShowSwitch] = useState(false)

  const [jobs, setJobs] = useState([])

  const load = useCallback(async () => {
    if (!currentUser?.id) return
    try {
      setJobs(await fetchMyJobs(currentUser.id, 'artisan'))
    } catch (err) {
      console.error('[ArtisanHome] jobs load failed', err)
    }
  }, [currentUser?.id])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!currentUser?.id) return undefined
    return subscribeToMyJobs(currentUser.id, load)
  }, [currentUser?.id, load])

  const openRequests = jobs.filter((j) => j.status === JOB_STATUS.PENDING_QUOTE)
  const activeJobs = jobs.filter((j) =>
    ACTIVE_JOB_STATUSES.includes(j.status) && j.status !== JOB_STATUS.PENDING_QUOTE)

  const firstName = getFirstName(userProfile?.fullName)
  const rating = providerProfile?.rating || userProfile?.rating || 0
  const jobsCompleted = providerProfile?.jobsCompleted || userProfile?.jobsCompleted || 0
  const status = providerProfile?.status || null
  const statusCopy = status ? STATUS_COPY[status] : null
  const photo = providerProfile?.photoURL || providerProfile?.avatarUrl || userProfile?.photoURL || userProfile?.avatarUrl

  return (
    <AppShell>
      <header
        className="px-content"
        style={{
          background: '#0A192F',
          paddingTop: 'max(env(safe-area-inset-top), 16px)',
          paddingBottom: '20px',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar src={photo} name={userProfile?.fullName} size="lg" ring />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-base font-bold text-white truncate">{firstName || 'Artisan'}</p>
                {statusCopy && <Badge variant={statusCopy.variant} size="sm" dot={status === 'approved'}>{statusCopy.badge}</Badge>}
                {isKycVerified && <Badge variant="success" size="sm">Verified</Badge>}
              </div>
              <p className="text-xs text-white/50 mt-0.5 truncate">
                {providerProfile?.skill || userProfile?.skill || 'Artisan'}
                {(providerProfile?.state || userProfile?.state) ? ` · ${providerProfile?.state || userProfile?.state}` : ''}
              </p>
            </div>
          </div>

          <button
            onClick={() => goView(VIEWS.NOTIFICATIONS)}
            className="relative w-10 h-10 flex items-center justify-center rounded-full text-white/80 hover:bg-white/10 transition-colors flex-shrink-0"
            aria-label="Open notifications"
          >
            <Bell size={22} strokeWidth={1.8} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full border-2" style={{ background: '#EF4444', borderColor: '#0A192F' }} />
            )}
          </button>
        </div>
      </header>

      <div className="px-content pt-5 pb-8 flex flex-col gap-6">
        {statusCopy ? (
          <div
            className="rounded-md p-4"
            style={
              status === 'approved'
                ? { background: '#F0FDF4', border: '1px solid #bbf7d0' }
                : status === 'rejected'
                  ? { background: '#FEF2F2', border: '1px solid #fecaca' }
                  : { background: '#FEF9EE', border: '1px solid #F5A62340' }
            }
          >
            <p className="text-sm font-bold text-ink">{statusCopy.title}</p>
            <p className="text-xs text-ink-3 mt-1">{statusCopy.message}</p>
            <button onClick={() => goView(VIEWS.ARTISAN_ONBOARDING)} className="btn-outline py-2 px-4 text-sm mt-3 flex items-center gap-1.5">
              <Pencil size={14} /> Edit Artisan Profile
            </button>
          </div>
        ) : (
          <div className="card p-4">
            <p className="text-sm font-bold text-ink">No artisan profile yet</p>
            <p className="text-xs text-ink-3 mt-1">Add your skill and area so homeowners can find you after approval.</p>
            <button onClick={() => goView(VIEWS.ARTISAN_ONBOARDING)} className="btn-primary py-2.5 px-4 text-sm mt-3">
              Set Up Artisan Profile
            </button>
          </div>
        )}

        <section>
          <SectionHead
            title="New Requests"
            actionLabel={openRequests.length > 0 ? 'See all' : null}
            onAction={() => goView(VIEWS.ARTISAN_JOBS)}
          />
          {openRequests.length === 0 ? (
            <CompactEmpty
              Icon={Inbox}
              title="No new requests"
              message="Booking requests from homeowners near you will show here."
            />
          ) : (
            <div className="flex flex-col gap-3">
              {openRequests.slice(0, 3).map((job) => (
                <button
                  key={job.id}
                  onClick={() => goView(VIEWS.ARTISAN_JOBS)}
                  className="card p-4 text-left w-full active:scale-[0.98] transition-transform"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-sm font-bold text-ink truncate flex-1">{job.skill || 'Service Request'}</p>
                    <JobStatusBadge status={job.status} />
                  </div>
                  <p className="text-xs text-ink-3">{job.homeownerName || 'Homeowner'}{job.state ? ` · ${job.state}` : ''}</p>
                  {job.createdAt && <p className="text-xs text-ink-4 mt-1">{formatRelativeTime(job.createdAt)}</p>}
                </button>
              ))}
            </div>
          )}
        </section>

        <section>
          <SectionHead
            title="Active Jobs"
            actionLabel={activeJobs.length > 0 ? 'See all' : null}
            onAction={() => goView(VIEWS.ARTISAN_JOBS)}
          />
          {activeJobs.length === 0 ? (
            <CompactEmpty
              Icon={Wrench}
              title="No active jobs"
              message="Quoted plus accepted jobs will show here."
            />
          ) : (
            <div className="flex flex-col gap-3">
              {activeJobs.slice(0, 2).map((job) => (
                <button
                  key={job.id}
                  onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                  className="card p-4 text-left w-full active:scale-[0.98] transition-transform"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-sm font-bold text-ink truncate flex-1">{job.skill || 'Service Request'}</p>
                    <JobStatusBadge status={job.status} />
                  </div>
                  <p className="text-xs text-ink-3">{job.homeownerName || 'Homeowner'}{job.state ? ` · ${job.state}` : ''}</p>
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="grid grid-cols-3 gap-3">
          <div className="card p-3 flex flex-col items-center gap-1">
            <p className="text-lg font-bold text-ink">{jobsCompleted}</p>
            <p className="text-xs text-ink-3 text-center leading-tight">Jobs Done</p>
          </div>
          <div className="card p-3 flex flex-col items-center gap-1">
            <p className="text-lg font-bold text-ink">{Number(rating).toFixed(1)}</p>
            <p className="text-xs text-ink-3 text-center leading-tight">Rating</p>
          </div>
          <div className="card p-3 flex flex-col items-center gap-1">
            <p className="text-base font-bold text-ink">{formatNaira(totalEarned)}</p>
            <p className="text-xs text-ink-3 text-center leading-tight">Total Earned</p>
          </div>
        </div>

        <WalletCard balance={balance} onPress={() => goView(VIEWS.WALLET)} compact />

        <button
          onClick={() => setShowSwitch(true)}
          className="card p-4 w-full flex items-center gap-3 text-left active:scale-[0.98] transition-transform"
        >
          <span className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-ink-3 flex-shrink-0">
            <Repeat size={18} strokeWidth={1.8} />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-bold text-ink">Switch to Homeowner Mode</span>
            <span className="block text-xs text-ink-3 mt-0.5">Book services and browse artisans</span>
          </span>
          <span className="text-ink-4"><ChevronRight size={16} /></span>
        </button>
      </div>

      <Modal open={showSwitch} onClose={() => setShowSwitch(false)} title="Switch to Homeowner Mode?" showHandle>
        <p className="text-sm text-ink-2 mb-5">
          You will open the homeowner dashboard. You can switch back from your account at any time.
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={() => { setShowSwitch(false); switchMode(MODES.HOMEOWNER) }}
            className="btn-primary w-full py-3.5"
          >
            Yes, Switch Mode
          </button>
          <button onClick={() => setShowSwitch(false)} className="btn-outline w-full py-3">Cancel</button>
        </div>
      </Modal>
    </AppShell>
  )
}

export default ArtisanHome
