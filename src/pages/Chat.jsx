import React from 'react'
import { MessageSquare } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Avatar from '../components/ui/Avatar'
import { JobStatusBadge } from '../components/ui/Badge'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { formatRelativeTime } from '../utils/format'

// Chat comes in the next step. One clear empty state. No repeated banners.
const Chat = () => {
  const { isArtisan } = useAuth()
  const { goView, VIEWS } = useApp()
  const jobs = []

  const getOtherPartyName = (job) => (isArtisan ? job.userName || 'Homeowner' : job.artisanName || 'Artisan')

  return (
    <AppShell>
      <PageHeader title="Chats" />

      <div className="px-content pt-5 pb-8">
        {jobs.length === 0 ? (
          <div className="card p-6 text-center">
            <span className="w-12 h-12 rounded-full bg-surface flex items-center justify-center mx-auto mb-3 text-ink-3">
              <MessageSquare size={24} strokeWidth={1.6} />
            </span>
            <h2 className="text-base font-bold text-ink mb-1">No chats yet</h2>
            <p className="text-sm text-ink-3 leading-relaxed mb-5">
              Chat comes in the next step. Your talks {isArtisan ? 'with homeowners' : 'with artisans'} will show here.
            </p>
            {!isArtisan && (
              <button onClick={() => goView(VIEWS.SERVICES)} className="btn-primary w-full py-3.5">
                Find an Artisan
              </button>
            )}
          </div>
        ) : (
          <div className="card overflow-hidden divide-y divide-border">
            {jobs.map((job) => (
              <button
                key={job.id}
                onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                className="flex items-center gap-3 p-4 w-full text-left hover:bg-surface active:bg-surface transition-colors"
              >
                <Avatar
                  src={isArtisan ? job.userPhotoURL : job.artisanPhotoURL || job.artisanAvatarUrl}
                  name={getOtherPartyName(job)}
                  size="md"
                />
                <span className="flex-1 min-w-0">
                  <span className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-sm font-bold text-ink truncate">{getOtherPartyName(job)}</span>
                    {job.createdAt && (
                      <span className="text-2xs text-ink-4 flex-shrink-0">{formatRelativeTime(job.createdAt)}</span>
                    )}
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-xs text-ink-3 truncate">{job.skill || 'Service Request'}</span>
                    <JobStatusBadge status={job.status} />
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}

export default Chat
