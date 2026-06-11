import React, { useEffect, useState } from 'react'
import AppShell from '../components/layout/AppShell'
import WalletCard from '../components/features/WalletCard'
import { JobStatusBadge } from '../components/ui/Badge'
import Avatar from '../components/ui/Avatar'
import { ArtisanCardSkeleton, JobCardSkeleton } from '../components/ui/SkeletonLoader'
import EmptyState from '../components/ui/EmptyState'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useWallet } from '../hooks/useWallet'
import { useNotifications } from '../hooks/useNotifications'
import { subscribeToUserJobs } from '../firebase/db'
import { getGreeting, getFirstName, formatRelativeTime } from '../utils/format'
import { JOB_STATUS } from '../utils/constants'
import { Zap, Wrench, Snowflake, Sparkles, Smartphone, Wifi, Lightbulb, Tv, ClipboardList, MessageSquare } from 'lucide-react'
import ServiceSearch from '../components/features/ServiceSearch'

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

const IconChevron = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
)

// =============================================
// SERVICE GRID ITEMS
// =============================================
const SERVICE_ITEMS = [
  { label: 'Electrician', Icon: Zap,       skill: 'Electrician',   bg: '#FEF9EE', color: '#C89B3C' },
  { label: 'Plumber',     Icon: Wrench,    skill: 'Plumber',       bg: '#EFF6FF', color: '#1D4ED8' },
  { label: 'AC Repair',   Icon: Snowflake, skill: 'AC Technician', bg: '#ECFEFF', color: '#0E7490' },
  { label: 'Cleaner',     Icon: Sparkles,  skill: 'House Cleaner', bg: '#F0FDF4', color: '#2A5A27' },
]

// =============================================
// QUICK PAY ITEMS
// =============================================
const QUICK_PAY_ITEMS = [
  { label: 'Airtime',  Icon: Smartphone, bg: '#F0FDF4', color: '#2A5A27' },
  { label: 'Data',     Icon: Wifi,       bg: '#EFF6FF', color: '#1D4ED8' },
  { label: 'NEPA',     Icon: Lightbulb,  bg: '#FEF9EE', color: '#C89B3C' },
  { label: 'Cable TV', Icon: Tv,         bg: '#FFF1F2', color: '#BE123C' },
]

// =============================================
// ACTIVE BOOKING STATUSES
// =============================================
const ACTIVE_STATUSES = [
  JOB_STATUS.PAID,
  JOB_STATUS.IN_PROGRESS,
  JOB_STATUS.JOB_DONE_REQUESTED,
  JOB_STATUS.LOCKED,
  JOB_STATUS.QUOTED,
]

// =============================================
// HOMEOWNER DASHBOARD
// =============================================
const Home = () => {
  const { userProfile, currentUser }    = useAuth()
  const { goView, VIEWS }               = useApp()
  const { balance }                     = useWallet()
  const { unreadCount }                 = useNotifications()

  const [jobs,        setJobs]        = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)

  const firstName = getFirstName(userProfile?.fullName)
  const greeting  = getGreeting()

  // Active bookings = jobs in progress
  const activeJobs  = jobs.filter((j) => ACTIVE_STATUSES.includes(j.status))
  // Recent chats: only jobs that actually have an artisan assigned
  const recentChats = jobs.filter((j) => j.artisanId).slice(0, 3)

  useEffect(() => {
    if (!currentUser) return
    const unsub = subscribeToUserJobs(
      currentUser.uid,
      (data) => { setJobs(data); setJobsLoading(false) },
      () => { setJobsLoading(false) }, // on error: drop skeleton, show empty state
    )
    return unsub
  }, [currentUser])

  return (
    <AppShell>
      {/* ====== NAVY HEADER ====== */}
      <header
        className="px-content pt-safe"
        style={{
          background:    '#0A192F',
          paddingTop:    'max(env(safe-area-inset-top), 16px)',
          paddingBottom: '20px',
        }}
      >
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-0.5">
              {greeting}
            </p>
            <h1 className="text-xl font-bold text-white">
              {firstName ? `${firstName}!` : 'Welcome!'}
            </h1>
          </div>

          {/* Bell icon */}
          <button
            onClick={() => goView(VIEWS.NOTIFICATIONS)}
            className="w-10 h-10 flex items-center justify-center rounded-full text-white/80 hover:bg-white/10 transition-colors"
          >
            <IconBell hasUnread={unreadCount > 0} />
          </button>
        </div>

        {/* Wallet card inside navy header */}
        <WalletCard
          balance={balance}
          onFund={() => goView(VIEWS.WALLET)}
          compact
        />
      </header>

      {/* ====== SCROLLABLE CONTENT ====== */}
      <div className="px-content pt-5 flex flex-col gap-6 pb-6">

        {/* Searchable service catalog */}
        <ServiceSearch
          variant="button"
          placeholder="Search any service..."
          onSelect={(val) => goView(VIEWS.SERVICES, { skill: val })}
        />

        {/* Active Bookings */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title mb-0">Active Bookings</h2>
            {activeJobs.length > 0 && (
              <button
                onClick={() => goView(VIEWS.BOOKINGS)}
                className="text-sm font-semibold text-brand flex items-center gap-0.5"
              >
                See all <IconChevron />
              </button>
            )}
          </div>

          {jobsLoading ? (
            <div className="flex flex-col gap-3">
              <JobCardSkeleton />
              <JobCardSkeleton />
            </div>
          ) : activeJobs.length === 0 ? (
            <div
              className="rounded-md border border-border bg-white flex items-center gap-4 p-4"
              style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
            >
              <span className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-ink-3"><ClipboardList size={20} /></span>
              <div>
                <p className="text-sm font-bold text-ink">No active bookings</p>
                <p className="text-xs text-ink-3 mt-0.5">Book an artisan to get started</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {activeJobs.slice(0, 3).map((job) => (
                <button
                  key={job.id}
                  onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                  className="card p-4 text-left w-full active:scale-[0.98] transition-transform"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="text-sm font-bold text-ink truncate flex-1">{job.skill || 'Service Request'}</p>
                    <JobStatusBadge status={job.status} />
                  </div>
                  <p className="text-xs text-ink-3 truncate">{job.description || 'No description'}</p>
                  {job.createdAt && (
                    <p className="text-xs text-ink-4 mt-1">{formatRelativeTime(job.createdAt)}</p>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Services Grid */}
        <section>
          <h2 className="section-title">What do you need?</h2>
          <div className="grid grid-cols-4 gap-3">
            {SERVICE_ITEMS.map((svc) => (
              <button
                key={svc.label}
                onClick={() => goView(VIEWS.SERVICES, { skill: svc.skill })}
                className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
              >
                <div
                  className="w-14 h-14 rounded-md flex items-center justify-center"
                  style={{ background: svc.bg, color: svc.color }}
                >
                  <svc.Icon size={24} strokeWidth={1.8} />
                </div>
                <span className="text-xs font-semibold text-ink-2 text-center leading-tight">
                  {svc.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Find Artisan CTA */}
        <button
          onClick={() => goView(VIEWS.SERVICES)}
          className="btn-primary w-full py-4 text-base"
        >
          Find an Artisan
        </button>

        {/* Quick Pay */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title mb-0">Quick Pay</h2>
            <button
              onClick={() => goView(VIEWS.BILLS)}
              className="text-sm font-semibold text-brand flex items-center gap-0.5"
            >
              See all <IconChevron />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {QUICK_PAY_ITEMS.map((item) => (
              <button
                key={item.label}
                onClick={() => goView(VIEWS.BILLS, { tab: item.label.toLowerCase() })}
                className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
              >
                <div
                  className="w-14 h-14 rounded-md flex items-center justify-center"
                  style={{ background: item.bg, color: item.color }}
                >
                  <item.Icon size={24} strokeWidth={1.8} />
                </div>
                <span className="text-xs font-semibold text-ink-2 text-center leading-tight">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Chats */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title mb-0">Recent Chats</h2>
            {recentChats.length > 0 && (
              <button
                onClick={() => goView(VIEWS.CHAT)}
                className="text-sm font-semibold text-brand flex items-center gap-0.5"
              >
                See all <IconChevron />
              </button>
            )}
          </div>

          {jobsLoading ? (
            <div className="flex flex-col gap-2">
              {[1,2].map((i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-md bg-white border border-border">
                  <div className="skeleton w-10 h-10 rounded-full flex-shrink-0" />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="skeleton h-3 w-1/2" />
                    <div className="skeleton h-2.5 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentChats.length === 0 ? (
            <EmptyState
              icon={<MessageSquare size={28} strokeWidth={1.6} />}
              title="No chats yet"
              message="Your conversations with artisans will appear here"
              compact
            />
          ) : (
            <div className="flex flex-col gap-2">
              {recentChats.map((job) => (
                <button
                  key={job.id}
                  onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                  className="flex items-center gap-3 p-3 rounded-md bg-white border border-border text-left w-full active:bg-surface transition-colors"
                >
                  <Avatar
                    name={job.artisanName || 'Artisan'}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-ink truncate">
                      {job.artisanName || 'Artisan'}
                    </p>
                    <p className="text-xs text-ink-3 truncate">
                      {job.skill || 'Service Request'}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <JobStatusBadge status={job.status} />
                    {job.createdAt && (
                      <span className="text-2xs text-ink-4">{formatRelativeTime(job.createdAt)}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

      </div>
    </AppShell>
  )
}

export default Home
