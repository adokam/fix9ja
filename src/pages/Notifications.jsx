import React, { useState } from 'react'
import toast from 'react-hot-toast'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import Spinner from '../components/ui/Spinner'
import { useApp } from '../context/AppContext'
import { useNotifications } from '../hooks/useNotifications'
import { formatRelativeTime } from '../utils/format'
import {
  Bell, ClipboardList, Handshake, XCircle, BadgeCheck, AlertTriangle,
} from 'lucide-react'

const NOTIF_ICONS = {
  new_job: ClipboardList,
  quote_received: ClipboardList,
  quote_updated: ClipboardList,
  quote_accepted: Handshake,
  quote_rejected: XCircle,
  job_cancelled: XCircle,
  job_rejected: XCircle,
  artisan_approved: BadgeCheck,
  artisan_rejected: AlertTriangle,
}

const Notifications = () => {
  const { goView, VIEWS } = useApp()
  const {
    notifications, unreadCount, loading, loadError, refresh, markRead, markAllRead,
  } = useNotifications()
  const [markingAll, setMarkingAll] = useState(false)

  const handleMarkAll = async () => {
    if (markingAll) return
    setMarkingAll(true)
    try {
      await markAllRead()
    } catch (err) {
      console.error('[Notifications] mark all failed', err)
      toast.error('Could not mark all read. Please try again.')
    } finally {
      setMarkingAll(false)
    }
  }

  const handleTap = async (notif) => {
    if (!notif.read) {
      try {
        await markRead(notif.id)
      } catch (err) {
        console.error('[Notifications] mark read failed', err)
        toast.error('Could not mark this read. Please try again.')
      }
    }
    if (notif.type === 'report') {
      goView(VIEWS.ADMIN)
    } else if (notif.jobId) {
      goView(VIEWS.CHAT_ACTIVE, { jobId: notif.jobId })
    } else if (notif.type === 'artisan_approved') {
      goView(VIEWS.ARTISAN_HOME)
    } else if (notif.type === 'artisan_rejected') {
      goView(VIEWS.ARTISAN_ONBOARDING)
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Notifications"
        subtitle="Job plus account updates"
        right={unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAll}
            disabled={markingAll}
            className="text-xs font-bold text-brand px-3 py-2 min-h-[44px] rounded-full border border-brand/20 hover:bg-green-lt transition-colors disabled:opacity-60"
          >
            {markingAll ? 'Saving...' : 'Mark all read'}
          </button>
        )}
      />

      <div className="px-content pt-5 pb-8">
        {loading && notifications.length === 0 ? (
          <div className="card p-8 text-center">
            <Spinner size="md" />
            <p className="text-sm text-ink-3 mt-3">Loading notifications...</p>
          </div>
        ) : loadError && notifications.length === 0 ? (
          <div className="card p-5 text-center">
            <p className="text-base font-bold text-ink mb-1">Notifications could not load</p>
            <p className="text-sm text-ink-3 mb-4">{loadError}</p>
            <button type="button" onClick={refresh} className="btn-primary px-6 min-h-[44px]">
              Try Again
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<Bell size={24} strokeWidth={1.6} />}
              title="No notifications yet"
              message="New job requests, quotes plus account updates will show here. Chat messages use the red badge on Chats."
              compact
            />
          </div>
        ) : (
          <div className="card overflow-hidden divide-y divide-border">
            {notifications.map((notif) => {
              const NIcon = NOTIF_ICONS[notif.type] || Bell
              return (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => handleTap(notif)}
                  className={'flex items-start gap-3 p-4 w-full text-left transition-colors hover:bg-surface ' + (notif.read ? '' : 'bg-green-lt/50')}
                >
                  <div className="w-9 h-9 rounded-full bg-white border border-border flex items-center justify-center flex-shrink-0 mt-0.5 text-ink-2">
                    <NIcon size={16} strokeWidth={1.8} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={'text-sm text-ink ' + (notif.read ? 'font-semibold' : 'font-bold')}>
                      {notif.title}
                    </p>
                    <p className="text-xs text-ink-2 mt-0.5 leading-relaxed">{notif.body}</p>
                    {notif.createdAt && (
                      <p className="text-2xs text-ink-4 mt-1">
                        {formatRelativeTime(notif.createdAt)}
                      </p>
                    )}
                  </div>
                  {!notif.read && (
                    <span
                      aria-label="Unread"
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-2"
                      style={{ background: '#EF4444' }}
                    />
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </AppShell>
  )
}
export default Notifications
