import React, { useEffect, useState } from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Avatar from '../components/ui/Avatar'
import { JobStatusBadge } from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { subscribeToUserJobs, subscribeToArtisanJobs } from '../firebase/db'
import { formatRelativeTime } from '../utils/format'
import { MessageSquare } from 'lucide-react'

const Chat = () => {
  const { currentUser, isArtisan } = useAuth()
  const { goView, VIEWS }          = useApp()
  const [jobs,    setJobs]    = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!currentUser) return
    const subscribeFn = isArtisan ? subscribeToArtisanJobs : subscribeToUserJobs
    const unsub = subscribeFn(
      currentUser.uid,
      (data) => {
        // Only show jobs that have an artisan assigned (actual chats)
        setJobs(data.filter((j) => j.artisanId))
        setLoading(false)
      },
      () => setLoading(false),
    )
    return unsub
  }, [currentUser, isArtisan])

  const getOtherPartyName = (job) => {
    if (isArtisan) return job.userName || 'Homeowner'
    return job.artisanName || 'Artisan'
  }

  return (
    <AppShell>
      <PageHeader title="Chats" />

      <div className="pb-6">
        {loading ? (
          <div className="flex flex-col divide-y divide-border">
            {[1,2,3].map((i) => (
              <div key={i} className="flex items-center gap-3 px-content py-4">
                <div className="skeleton w-12 h-12 rounded-full flex-shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="skeleton h-3.5 w-1/2" />
                  <div className="skeleton h-3 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={<MessageSquare size={28} strokeWidth={1.6} />}
            title="No chats yet"
            message={isArtisan
              ? 'Accept a job request to start chatting with homeowners.'
              : 'Book a service to start chatting with artisans.'
            }
            action={{
              label:   isArtisan ? 'View Job Requests' : 'Find an Artisan',
              onClick: () => goView(isArtisan ? VIEWS.ARTISAN_JOBS : VIEWS.SERVICES),
            }}
          />
        ) : (
          <div className="divide-y divide-border">
            {jobs.map((job) => (
              <button
                key={job.id}
                onClick={() => goView(VIEWS.CHAT_ACTIVE, { jobId: job.id })}
                className="flex items-center gap-3 px-content py-4 w-full text-left hover:bg-surface active:bg-surface transition-colors"
              >
                <Avatar
                  name={getOtherPartyName(job)}
                  size="md"
                  className="flex-shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <p className="text-sm font-bold text-ink truncate">
                      {getOtherPartyName(job)}
                    </p>
                    {job.createdAt && (
                      <span className="text-2xs text-ink-4 flex-shrink-0">
                        {formatRelativeTime(job.createdAt)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-ink-3 truncate flex-1">
                      {job.skill || 'Service Request'}
                    </p>
                    <JobStatusBadge status={job.status} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}

export default Chat
