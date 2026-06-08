import React from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import { useApp } from '../context/AppContext'
import { useNotifications } from '../hooks/useNotifications'
import { markNotificationRead, markAllNotificationsRead } from '../firebase/db'
import { useAuth } from '../context/AuthContext'
import { formatRelativeTime } from '../utils/format'

const NOTIF_ICONS = {
  wallet_funded:'💰', withdrawal_requested:'🏦', withdrawal_completed:'✅', withdrawal_failed:'❌',
  quote_received:'📋', quote_accepted:'🤝', job_paid:'💳', job_completed:'🎉',
  job_done_requested:'🔔', dispute_opened:'⚠️', kyc_verified:'🪪', bill_payment:'⚡',
}

const Notifications = () => {
  const { goView, VIEWS } = useApp()
  const { currentUser }   = useAuth()
  const { notifications, unreadCount } = useNotifications()

  const handleMarkAll = () => { if(currentUser) markAllNotificationsRead(currentUser.uid).catch(()=>{}) }

  const handleTap = (notif) => {
    if (!notif.read && currentUser) markNotificationRead(notif.id).catch(()=>{})
    if (notif.jobId) goView(VIEWS.CHAT_ACTIVE, { jobId: notif.jobId })
    else if (notif.type?.includes('wallet') || notif.type?.includes('withdrawal')) goView(VIEWS.WALLET)
    else if (notif.type === 'kyc_verified') goView(VIEWS.KYC)
  }

  return (
    <AppShell>
      <PageHeader
        title="Notifications"
        right={unreadCount > 0 && (
          <button onClick={handleMarkAll} className="text-xs font-bold text-brand px-3 py-1 rounded-full border border-brand/20 hover:bg-green-lt transition-colors">
            Mark all read
          </button>
        )}
      />

      <div className="pb-6">
        {notifications.length === 0 ? (
          <EmptyState icon="🔔" title="No notifications yet" message="You will see job updates, payment alerts and more here." />
        ) : (
          <div className="divide-y divide-border">
            {notifications.map((notif) => (
              <button key={notif.id} onClick={() => handleTap(notif)}
                className={'flex items-start gap-3 px-content py-4 w-full text-left transition-colors hover:bg-surface '+(notif.read?'':'bg-green-lt/50')}>
                <div className="w-9 h-9 rounded-full bg-white border border-border flex items-center justify-center text-lg flex-shrink-0 mt-0.5">
                  {NOTIF_ICONS[notif.type] || '🔔'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={'text-sm font-bold text-ink truncate '+(notif.read?'font-semibold':'')}>{notif.title}</p>
                  <p className="text-xs text-ink-2 mt-0.5 leading-relaxed">{notif.body}</p>
                  {notif.createdAt && <p className="text-2xs text-ink-4 mt-1">{formatRelativeTime(notif.createdAt)}</p>}
                </div>
                {!notif.read && <span className="w-2 h-2 rounded-full bg-brand flex-shrink-0 mt-2" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
export default Notifications
