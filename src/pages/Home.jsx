import React, { useCallback, useEffect, useState } from 'react'
import { Bell, ChevronRight, Zap, Wrench, Snowflake, Sparkles, Smartphone, Wifi, Lightbulb, Tv, ClipboardList, MessageSquare } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import WalletCard from '../components/features/WalletCard'
import { JobStatusBadge } from '../components/ui/Badge'
import Avatar from '../components/ui/Avatar'
import ServiceSearch from '../components/features/ServiceSearch'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useWallet } from '../hooks/useWallet'
import { useNotifications } from '../hooks/useNotifications'
import { getGreeting, getFirstName, formatRelativeTime } from '../utils/format'
import { ACTIVE_JOB_STATUSES } from '../utils/constants'
import { fetchMyJobs, fetchChatList, subscribeToMyJobs } from '../supabase/jobs'

const SERVICE_ITEMS = [
  { label: 'Electrician', Icon: Zap, skill: 'Electrician', bg: '#FEF9EE', color: '#C89B3C' },
  { label: 'Plumber', Icon: Wrench, skill: 'Plumber', bg: '#EFF6FF', color: '#1D4ED8' },
  { label: 'AC Repair', Icon: Snowflake, skill: 'AC Technician', bg: '#ECFEFF', color: '#0E7490' },
  { label: 'Cleaner', Icon: Sparkles, skill: 'House Cleaner', bg: '#F0FDF4', color: '#2A5A27' },
]

const QUICK_PAY_ITEMS = [
  { label: 'Airtime', tab: 'airtime', Icon: Smartphone, bg: '#F0FDF4', color: '#2A5A27' },
  { label: 'Data', tab: 'data', Icon: Wifi, bg: '#EFF6FF', color: '#1D4ED8' },
  { label: 'NEPA', tab: 'electricity', Icon: Lightbulb, bg: '#FEF9EE', color: '#C89B3C' },
  { label: 'Cable TV', tab: 'cable', Icon: Tv, bg: '#FFF1F2', color: '#BE123C' },
]


const SectionHead = ({ title, actionLabel, onAction, tag }) => (
  <div className="flex items-center justify-between mb-3">
    <h2 className="section-title mb-0 flex items-center gap-2">
      {title}
      {tag && (
        <span className="text-2xs font-bold px-2 py-0.5 rounded-full" style={{ background: '#FEF9EE', color: '#C89B3C' }}>
          {tag}
        </span>
      )}
    </h2>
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

// Homeowner home. Order is greeting then search then services.
// Bookings, quick pay, wallet strip then chats sit below.
const Home = () => {
  const { currentUser, userProfile } = useAuth()
  const { goView, VIEWS } = useApp()
  const { balance } = useWallet()
  const { unreadCount } = useNotifications()

  const [jobs, setJobs] = useState([])
  const [chatRows, setChatRows] = useState([])

  const load = useCallback(async () => {
    if (!currentUser?.id) return
    try {
      const [jobRows, chats] = await Promise.all([
        fetchMyJobs(currentUser.id, 'homeowner'),
        fetchChatList(currentUser.id),
      ])
      setJobs(jobRows)
      setChatRows(chats)
    } catch (err) {
      console.error('[Home] jobs load failed', err)
    }
  }, [currentUser?.id])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!currentUser?.id) return undefined
    return subscribeToMyJobs(currentUser.id, load)
  }, [currentUser?.id, load])

  const activeJobs = jobs.filter((j) => ACTIVE_JOB_STATUSES.includes(j.status))
  const recentChats = chatRows.slice(0, 3)

  const firstName = getFirstName(userProfile?.fullName)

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
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => goView(VIEWS.ACCOUNT)} aria-label="Open account">
              <Avatar
                src={userProfile?.photoURL || userProfile?.avatarUrl}
                name={userProfile?.fullName}
                size="md"
                ring
              />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white/50 uppercase tracking-wider">
                {getGreeting()}
              </p>
              <h1 className="text-xl font-bold text-white truncate">
                {firstName ? `${firstName}!` : 'Welcome!'}
              </h1>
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
        <ServiceSearch
          variant="button"
          placeholder="Search any service..."
          onSelect={(val) => goView(VIEWS.SERVICES, { skill: val })}
        />

        <section>
          <SectionHead title="What do you need?" />
          <div className="grid grid-cols-4 gap-3">
            {SERVICE_ITEMS.map((svc) => (
              <button
                key={svc.label}
                onClick={() => goView(VIEWS.SERVICES, { skill: svc.skill })}
                className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
              >
                <span className="w-14 h-14 rounded-md flex items-center justify-center" style={{ background: svc.bg, color: svc.color }}>
                  <svc.Icon size={24} strokeWidth={1.8} />
                </span>
                <span className="text-xs font-semibold text-ink-2 text-center leading-tight">{svc.label}</span>
              </button>
            ))}
          </div>
        </section>

        <button onClick={() => goView(VIEWS.SERVICES)} className="btn-primary w-full py-4 text-base">
          Find an Artisan
        </button>

        <section>
          <SectionHead
            title="Active Bookings"
            actionLabel={activeJobs.length > 0 ? 'See all' : null}
            onAction={() => goView(VIEWS.BOOKINGS)}
          />
          {activeJobs.length === 0 ? (
            <CompactEmpty
              Icon={ClipboardList}
              title="No active bookings"
              message="Pick an artisan near you and send a booking request."
            />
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
                  <p className="text-xs text-ink-3 truncate">{job.artisanName} · {job.description || 'No description'}</p>
                  {job.createdAt && <p className="text-xs text-ink-4 mt-1">{formatRelativeTime(job.createdAt)}</p>}
                </button>
              ))}
            </div>
          )}
        </section>

        <section>
          <SectionHead title="Quick Pay" tag="Coming later" actionLabel="See all" onAction={() => goView(VIEWS.BILLS)} />
          <div className="grid grid-cols-4 gap-3">
            {QUICK_PAY_ITEMS.map((item) => (
              <button
                key={item.label}
                onClick={() => goView(VIEWS.BILLS, { tab: item.tab })}
                className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
              >
                <span className="w-14 h-14 rounded-md flex items-center justify-center" style={{ background: item.bg, color: item.color }}>
                  <item.Icon size={24} strokeWidth={1.8} />
                </span>
                <span className="text-xs font-semibold text-ink-2 text-center leading-tight">{item.label}</span>
              </button>
            ))}
          </div>
        </section>

        <WalletCard balance={balance} onPress={() => goView(VIEWS.WALLET)} compact />

        <section>
          <SectionHead
            title="Recent Chats"
            actionLabel={recentChats.length > 0 ? 'See all' : null}
            onAction={() => goView(VIEWS.CHAT)}
          />
          {recentChats.length === 0 ? (
            <CompactEmpty
              Icon={MessageSquare}
              title="No chats yet"
              message="Talks with artisans will show here after you book."
            />
          ) : (
            <div className="flex flex-col gap-2">
              {recentChats.map(({ job, lastMessage }) => (
                <button
                  key={job.id}
                  onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                  className="card flex items-center gap-3 p-3 text-left w-full active:bg-surface transition-colors"
                >
                  <Avatar src={job.artisanPhotoURL} name={job.artisanName || 'Artisan'} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-ink truncate">{job.artisanName || 'Artisan'}</p>
                    <p className="text-xs text-ink-3 truncate">
                      {lastMessage ? lastMessage.body : `${job.skill || 'Service Request'} · No messages yet`}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <JobStatusBadge status={job.status} />
                    <span className="text-2xs text-ink-4">
                      {formatRelativeTime(lastMessage?.createdAt || job.createdAt)}
                    </span>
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
