import React, { useCallback, useEffect, useState } from 'react'
import { MessageSquare } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Avatar from '../components/ui/Avatar'
import EmptyState from '../components/ui/EmptyState'
import { JobStatusBadge } from '../components/ui/Badge'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { formatRelativeTime } from '../utils/format'
import { fetchChatList, subscribeToMyJobs } from '../supabase/jobs'
import { subscribeToMyMessages } from '../supabase/notifications'
import CountBadge from '../components/ui/CountBadge'

// Chat list. One chat per job. Last message shows where one exists.
const Chat = () => {
  const { currentUser } = useAuth()
  const { goView, VIEWS } = useApp()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const load = useCallback(async () => {
    if (!currentUser?.id) return
    try {
      const data = await fetchChatList(currentUser.id)
      setRows(data)
      setLoadError('')
    } catch (err) {
      console.error('[Chat] load failed', err)
      setLoadError('Chats could not load. Please check your network then try again.')
    } finally {
      setLoading(false)
    }
  }, [currentUser?.id])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!currentUser?.id) return undefined
    const offJobs = subscribeToMyJobs(currentUser.id, load)
    const offMessages = subscribeToMyMessages(load)
    return () => { offJobs(); offMessages() }
  }, [currentUser?.id, load])

  return (
    <AppShell>
      <PageHeader title="Chats" subtitle="One chat for every job" />

      <div className="px-content pt-4 pb-8 flex flex-col gap-3">
        <p className="text-xs text-ink-3 leading-relaxed bg-surface border border-border rounded-md p-3">
          Keep all talk inside Fix9ja. Phone numbers are blocked in chat so your job stays protected.
        </p>

        {loading ? (
          <div className="card p-5 text-center">
            <p className="text-sm text-ink-3">Loading chats...</p>
          </div>
        ) : loadError ? (
          <div className="card p-5 text-center">
            <p className="text-base font-bold text-ink mb-1">Chats could not load</p>
            <p className="text-sm text-ink-3 mb-4">{loadError}</p>
            <button type="button" onClick={load} className="btn-primary px-6 min-h-[44px]">
              Try Again
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<MessageSquare size={28} strokeWidth={1.6} />}
              title="No chats yet"
              message="Book an artisan to start a job chat. Artisans see chats from booking requests sent to them."
              action={{ label: 'Find an Artisan', onClick: () => goView(VIEWS.SERVICES) }}
              compact
            />
          </div>
        ) : (
          rows.map(({ job, lastMessage, unreadCount }) => {
            const isHomeowner = job.homeownerId === currentUser.id
            const otherName = isHomeowner ? job.artisanName : job.homeownerName
            const otherPhoto = isHomeowner ? job.artisanPhotoURL : job.homeownerPhotoURL
            return (
              <button
                key={job.id}
                type="button"
                onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                className="card flex items-center gap-3 p-3 text-left w-full active:bg-surface transition-colors"
              >
                <Avatar src={otherPhoto} name={otherName} size="md" />
                <span className="flex-1 min-w-0 block">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-ink truncate">{otherName}</span>
                    <span className="text-2xs text-ink-4 flex-shrink-0">
                      {formatRelativeTime(lastMessage?.createdAt || job.createdAt)}
                    </span>
                  </span>
                  <span className={`block text-xs truncate mt-0.5 ${unreadCount > 0 ? 'font-bold text-ink' : 'text-ink-3'}`}>
                    {job.skill} · {lastMessage ? lastMessage.body : 'No messages yet. Say hello.'}
                  </span>
                  <span className="flex items-center justify-between gap-2 mt-1.5">
                    <JobStatusBadge status={job.status} />
                    <CountBadge count={unreadCount} />
                  </span>
                </span>
              </button>
            )
          })
        )}
      </div>
    </AppShell>
  )
}

export default Chat
