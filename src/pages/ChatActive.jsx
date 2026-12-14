import React, { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Send, ShieldAlert } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Avatar from '../components/ui/Avatar'
import Spinner from '../components/ui/Spinner'
import JobCard from '../components/features/JobCard'
import JobActions from '../components/features/JobActions'
import SafetyActions from '../components/features/SafetyActions'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useNotifications } from '../hooks/useNotifications'
import { formatTime } from '../utils/format'
import { containsPhoneNumber, PHONE_BLOCK_WARNING } from '../utils/phoneBlock'
import {
  fetchJobById, fetchMessages, sendMessage,
  subscribeToJobMessages, subscribeToJob,
} from '../supabase/jobs'

// One chat per job. Realtime messages plus job updates.
// Phone numbers are blocked here first. The database blocks them again.
// Voice notes come in a later step. No voice control shows as live.
const ChatActive = () => {
  const { currentUser } = useAuth()
  const { goView, VIEWS, viewParams } = useApp()
  const { markChatAsRead } = useNotifications()
  const jobId = viewParams?.jobId

  const [job, setJob] = useState(null)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [warning, setWarning] = useState('')
  const bottomRef = useRef(null)

  const load = useCallback(async () => {
    if (!jobId) {
      setLoadError('This chat link is missing the job. Open your chats instead.')
      setLoading(false)
      return
    }
    try {
      const [jobRow, messageRows] = await Promise.all([
        fetchJobById(jobId),
        fetchMessages(jobId),
      ])
      if (!jobRow) {
        setLoadError('This job could not be found. It may belong to another account.')
      } else {
        setJob(jobRow)
        setMessages(messageRows)
        setLoadError('')
        markChatAsRead(jobId).catch((err) => {
          console.error('[ChatActive] mark read failed', err)
        })
      }
    } catch (err) {
      console.error('[ChatActive] load failed', err)
      setLoadError('Chat could not load. Please check your network then try again.')
    } finally {
      setLoading(false)
    }
  }, [jobId])

  useEffect(() => { load() }, [load])

  // JobActions calls this after a state change so the card stays fresh.
  const reloadJob = useCallback(async () => {
    if (!jobId) return
    const row = await fetchJobById(jobId)
    if (row) setJob(row)
  }, [jobId])

  useEffect(() => {
    if (!jobId) return undefined
    const offMessages = subscribeToJobMessages(jobId, (message) => {
      setMessages((prev) => (
        prev.some((row) => row.id === message.id) ? prev : [...prev, message]
      ))
      if (message.senderId !== currentUser?.id) {
        markChatAsRead(jobId).catch((err) => {
          console.error('[ChatActive] mark read failed', err)
        })
      }
    })
    const offJob = subscribeToJob(jobId, (updated) => {
      setJob((prev) => (prev ? { ...prev, ...updated } : prev))
    })
    return () => { offMessages(); offJob() }
  }, [jobId, currentUser?.id, markChatAsRead])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, loading])

  const isHomeowner = job && currentUser && job.homeownerId === currentUser.id
  const otherName = job
    ? (isHomeowner ? job.artisanName : job.homeownerName)
    : 'Job Chat'
  const otherPhoto = job
    ? (isHomeowner ? job.artisanPhotoURL : job.homeownerPhotoURL)
    : null

  const handleSend = async () => {
    const text = draft.trim()
    if (!text || sending) return
    if (containsPhoneNumber(text)) {
      setWarning(PHONE_BLOCK_WARNING)
      return
    }
    setWarning('')
    setSending(true)
    try {
      const saved = await sendMessage(jobId, currentUser.id, text)
      setMessages((prev) => (
        prev.some((row) => row.id === saved.id) ? prev : [...prev, saved]
      ))
      setDraft('')
    } catch (err) {
      console.error('[ChatActive] send failed', err)
      if (String(err.message || '').includes('Phone numbers are not allowed')) {
        setWarning(PHONE_BLOCK_WARNING)
      } else if (String(err.message || '').includes('block is in place')) {
        setWarning('You cannot message this person because a block is in place between you two. Talk on a paid active job still works.')
      } else {
        toast.error(err.message || 'Message could not send. Please try again.')
      }
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  if (loading) {
    return (
      <AppShell>
        <PageHeader title="Job Chat" onBack={() => goView(VIEWS.CHAT)} />
        <div className="px-content py-16 text-center">
          <Spinner size="md" />
          <p className="text-sm text-ink-3 mt-3">Loading chat...</p>
        </div>
      </AppShell>
    )
  }

  if (loadError || !job) {
    return (
      <AppShell>
        <PageHeader title="Job Chat" onBack={() => goView(VIEWS.CHAT)} />
        <div className="px-content py-10">
          <div className="card p-5 text-center">
            <p className="text-base font-bold text-ink mb-1">Chat could not open</p>
            <p className="text-sm text-ink-3 mb-4">{loadError}</p>
            <div className="flex flex-col gap-2">
              <button type="button" onClick={load} className="btn-primary w-full py-3">
                Try Again
              </button>
              <button
                type="button"
                onClick={() => goView(VIEWS.CHAT)}
                className="btn-outline w-full py-3"
              >
                Open My Chats
              </button>
            </div>
          </div>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <PageHeader
        title={otherName || 'Job Chat'}
        subtitle={`${job.skill} job chat`}
        onBack={() => goView(VIEWS.CHAT)}
        hideBell
        right={(
          <Avatar name={otherName} src={otherPhoto} size="sm" />
        )}
      />

      <div className="px-content pt-4 pb-40 flex flex-col gap-4">
        <JobCard job={job} viewAs={isHomeowner ? 'homeowner' : 'artisan'}>
          <button
            type="button"
            onClick={() => goView(isHomeowner ? VIEWS.BOOKINGS : VIEWS.ARTISAN_JOBS)}
            className="border border-border rounded-full py-2 min-h-[44px] text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all"
          >
            {isHomeowner ? 'Open My Bookings' : 'Open My Jobs'}
          </button>
        </JobCard>

        <JobActions job={job} currentUserId={currentUser?.id} onJobChange={reloadJob} />

        <SafetyActions
          currentUserId={currentUser?.id || null}
          targetId={isHomeowner ? job.artisanId : job.homeownerId}
          targetName={otherName}
          jobId={job.id}
        />

        <p className="text-xs text-ink-3 leading-relaxed bg-surface border border-border rounded-md p-3 flex gap-2">
          <ShieldAlert size={16} className="flex-shrink-0 text-brand mt-0.5" />
          <span>
            Negotiate the price here. Phone numbers are blocked in chat.
            Keep all talk inside Fix9ja so your job stays protected.
          </span>
        </p>

        <div className="flex flex-col gap-2">
          {messages.length === 0 ? (
            <div className="card p-5 text-center">
              <p className="text-sm font-bold text-ink mb-1">No messages yet</p>
              <p className="text-sm text-ink-3 leading-relaxed">
                {isHomeowner
                  ? 'Say hello. Ask any question about the work while you wait for the quote.'
                  : 'Say hello. Ask any question you need before you send your quote.'}
              </p>
            </div>
          ) : (
            messages.map((message) => {
              const mine = message.senderId === currentUser.id
              return (
                <div
                  key={message.id}
                  className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 ${
                      mine
                        ? 'bg-brand text-white rounded-br-md'
                        : 'bg-white border border-border text-ink rounded-bl-md'
                    }`}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {message.body}
                    </p>
                    <p className={`text-2xs mt-1 text-right ${mine ? 'text-white/70' : 'text-ink-4'}`}>
                      {formatTime(message.createdAt)}
                    </p>
                  </div>
                </div>
              )
            })
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div
        className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-border"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 12px)' }}
      >
        <div className="max-w-[480px] lg:max-w-3xl mx-auto px-content pt-3">
          {warning && (
            <p className="text-xs font-semibold text-danger bg-red-50 border border-red-200 rounded-md p-2.5 mb-2 leading-relaxed">
              {warning}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              className="input-field flex-1 min-h-[48px] max-h-[120px] resize-none"
              placeholder="Write a message"
              value={draft}
              onChange={(e) => { setDraft(e.target.value); if (warning) setWarning('') }}
              onKeyDown={handleKeyDown}
              maxLength={2000}
              rows={1}
              aria-label="Write a message"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={sending || !draft.trim()}
              aria-label="Send message"
              className="btn-primary w-12 h-12 min-h-[48px] px-0 rounded-full flex-shrink-0"
            >
              {sending ? <Spinner size="sm" color="white" /> : <Send size={20} />}
            </button>
          </div>
          <p className="text-2xs text-ink-4 mt-1.5 text-center">
            Voice notes come in a later step.
          </p>
        </div>
      </div>
    </AppShell>
  )
}

export default ChatActive
