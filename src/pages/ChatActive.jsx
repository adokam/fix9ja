import React, { useEffect, useRef, useState, useCallback } from 'react'
import PageHeader from '../components/layout/PageHeader'
import Avatar from '../components/ui/Avatar'
import Modal from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import MessageBubble from '../components/features/MessageBubble'
import VoiceRecorder from '../components/features/VoiceRecorder'
import AppointmentModal from '../components/features/AppointmentModal'
import { JobStatusBadge } from '../components/ui/Badge'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useChat } from '../hooks/useChat'
import { useJob } from '../hooks/useJob'
import { COMING_NEXT_MESSAGE } from '../lib/comingNext'
import { formatNaira, formatDate, formatTime } from '../utils/format'
import { JOB_STATUS, DISPUTE_REASONS, SUPPORT_WHATSAPP } from '../utils/constants'
import { Scale, MessageCircle } from 'lucide-react'
import toast from 'react-hot-toast'

// =============================================
// ICONS
// =============================================
const IconSend = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/>
    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
)

const IconMic = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
    <line x1="12" y1="19" x2="12" y2="23"/>
    <line x1="8" y1="23" x2="16" y2="23"/>
  </svg>
)

const IconDots = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>
  </svg>
)

// =============================================
// JOB STATUS BAR
// Shows the current job status with relevant action button
// =============================================
const JobStatusBar = ({ job, isHomeowner, onAction, actionLoading }) => {
  if (!job || job.status === JOB_STATUS.OPEN) return null

  const getConfig = () => {
    switch (job.status) {
      case JOB_STATUS.QUOTED:
        return isHomeowner
          ? { text: `Quote received: ${formatNaira(job.quoteAmount)}`, btn: 'Accept Quote', color: '#FEF9EE', textColor: '#C89B3C', action: 'accept_quote' }
          : { text: `Quote sent: ${formatNaira(job.quoteAmount)}`, btn: null, color: '#FEF9EE', textColor: '#C89B3C' }
      case JOB_STATUS.LOCKED:
        return isHomeowner
          ? { text: `Pay ${formatNaira(job.quoteAmount)} to start job`, btn: 'Pay Now', color: '#EFF6FF', textColor: '#1D4ED8', action: 'pay' }
          : { text: 'Waiting for homeowner payment', btn: null, color: '#EFF6FF', textColor: '#1D4ED8' }
      case JOB_STATUS.PAID:
        return { text: 'Payment received. Job can begin.', btn: null, color: '#F0FDF4', textColor: '#2A5A27' }
      case JOB_STATUS.IN_PROGRESS:
        return { text: 'Job is in progress', btn: null, color: '#F0FDF4', textColor: '#2A5A27' }
      case JOB_STATUS.JOB_DONE_REQUESTED:
        return isHomeowner
          ? { text: 'Artisan marked job as done', btn: 'Confirm Done', color: '#F0FDF4', textColor: '#2A5A27', action: 'confirm' }
          : { text: 'Waiting for homeowner to confirm', btn: null, color: '#F0FDF4', textColor: '#2A5A27' }
      case JOB_STATUS.COMPLETED:
        return { text: 'Job completed', btn: null, color: '#F0FDF4', textColor: '#2A5A27' }
      case JOB_STATUS.DISPUTED:
        return { text: 'Dispute raised. Support reviewing.', btn: null, color: '#FEF2F2', textColor: '#EF4444' }
      default:
        return null
    }
  }

  const config = getConfig()
  if (!config) return null

  return (
    <div
      className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-border"
      style={{ background: config.color }}
    >
      <p className="text-xs font-semibold flex-1 leading-tight" style={{ color: config.textColor }}>
        {config.text}
      </p>
      {config.btn && (
        <button
          onClick={() => onAction(config.action)}
          disabled={actionLoading}
          className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold text-white active:scale-95 transition-all disabled:opacity-50"
          style={{ background: config.textColor }}
        >
          {actionLoading ? <Spinner size="sm" color="white" /> : config.btn}
        </button>
      )}
    </div>
  )
}

// =============================================
// APPOINTMENT BAR
// Shown below the status bar when an appointment has been scheduled.
// =============================================
const AppointmentBar = ({ scheduledAt, canEdit, onEdit }) => {
  if (!scheduledAt) return null
  const d = scheduledAt?.toDate ? scheduledAt.toDate() : new Date(scheduledAt)
  if (isNaN(d.getTime())) return null
  return (
    <div
      className="flex items-center justify-between gap-3 px-4 py-2 border-b border-border"
      style={{ background: '#EFF6FF' }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8"  y1="2" x2="8"  y2="6"/>
          <line x1="3"  y1="10" x2="21" y2="10"/>
        </svg>
        <p className="text-xs font-semibold truncate" style={{ color: '#1D4ED8' }}>
          Appointment: {formatDate(d)} at {formatTime(d)}
        </p>
      </div>
      {canEdit && (
        <button
          onClick={onEdit}
          className="flex-shrink-0 text-2xs font-bold underline"
          style={{ color: '#1D4ED8' }}
        >
          Reschedule
        </button>
      )}
    </div>
  )
}

// =============================================
// QUOTE SEND MODAL (artisan only)
// =============================================

// =============================================
// DISPUTE BANNER
// Renders inline above the messages area when a job is disputed/resolved.
// =============================================
const DisputeBanner = ({ job, dispute }) => {
  const resolved = job.status === JOB_STATUS.RESOLVED
  return (
    <div
      className="px-4 py-3 border-b border-border"
      style={{ background: resolved ? '#F0FDF4' : '#FEF2F2' }}
    >
      <div className="flex items-start gap-2">
        <Scale
          size={16}
          className="flex-shrink-0 mt-0.5"
          style={{ color: resolved ? '#2A5A27' : '#EF4444' }}
        />
        <div className="flex-1 min-w-0">
          <p
            className="text-xs font-bold leading-tight"
            style={{ color: resolved ? '#2A5A27' : '#EF4444' }}
          >
            {resolved ? 'Dispute resolved' : 'Dispute under review'}
          </p>
          {dispute?.reason && (
            <p className="text-xs text-ink-2 mt-1 leading-snug">
              <span className="font-semibold">Reason:</span> {dispute.reason}
            </p>
          )}
          <p className="text-2xs text-ink-3 mt-1 leading-snug">
            {resolved
              ? 'Support has resolved this dispute. Funds have been settled.'
              : 'Funds are frozen. Support will reach out within 24 hours.'}
          </p>
        </div>
      </div>
    </div>
  )
}

const QuoteSendModal = ({ open, onClose, onSend, loading }) => {
  const [amount, setAmount] = useState('')
  const [note,   setNote]   = useState('')
  const [error,  setError]  = useState('')

  const amountNum  = parseFloat(amount) || 0
  const commission = Math.round(amountNum * 0.10 * 100) / 100
  const youReceive = amountNum - commission

  const handleSend = () => {
    if (!amount || amountNum < 500) { setError('Minimum quote is ₦500'); return }
    onSend(amountNum, note.trim())
  }

  const handleClose = () => { setAmount(''); setNote(''); setError(''); onClose() }

  return (
    <Modal open={open} onClose={handleClose} title="Send Quote" showHandle showClose>
      <div className="flex flex-col gap-4 pb-2">
        <div>
          <label className="text-sm font-semibold text-ink-2 block mb-1.5">Your price</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-3 font-bold text-sm">N</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setError('') }}
              placeholder="0"
              inputMode="numeric"
              className={`input-field pl-8 ${error ? 'error' : ''}`}
              autoFocus
            />
          </div>
          {error && <p className="text-xs text-danger mt-1">{error}</p>}
        </div>

        {amountNum >= 500 && (
          <div className="rounded-sm p-3 flex flex-col gap-2" style={{ background: '#F0FDF4', border: '1px solid #bbf7d0' }}>
            {[
              { label: 'Quote',        value: formatNaira(amountNum), color: '#111827' },
              { label: 'Commission',   value: `-${formatNaira(commission)}`, color: '#EF4444' },
              { label: 'You receive',  value: formatNaira(youReceive), color: '#2A5A27' },
            ].map((r) => (
              <div key={r.label} className="flex items-center justify-between">
                <p className="text-xs text-ink-3">{r.label}</p>
                <p className="text-sm font-bold" style={{ color: r.color }}>{r.value}</p>
              </div>
            ))}
          </div>
        )}

        <div>
          <label className="text-sm font-semibold text-ink-2 block mb-1.5">
            Note <span className="font-normal text-ink-4">(optional)</span>
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Includes materials and 2 hours labour"
            rows={3}
            className="input-field resize-none"
            maxLength={200}
          />
        </div>

        <button onClick={handleSend} disabled={loading} className="btn-primary w-full py-4">
          {loading ? <Spinner size="sm" color="white" /> : 'Send Quote'}
        </button>
        <button onClick={handleClose} className="btn-ghost w-full">Cancel</button>
      </div>
    </Modal>
  )
}

// =============================================
// DISPUTE MODAL
// =============================================
const DisputeModal = ({ open, onClose, onSubmit, loading }) => {
  const [reason, setReason] = useState('')
  const [error,  setError]  = useState('')

  const handleSubmit = () => {
    if (!reason) { setError('Select a reason'); return }
    onSubmit(reason)
  }

  return (
    <Modal open={open} onClose={onClose} title="Open a Dispute" showHandle showClose>
      <div className="flex flex-col gap-3 pb-2">
        <p className="text-sm text-ink-2">Select the reason for your dispute.</p>
        {DISPUTE_REASONS.map((r) => (
          <button
            key={r}
            onClick={() => { setReason(r); setError('') }}
            className={`p-3 rounded-sm border text-left text-sm font-semibold transition-all ${
              reason === r ? 'border-danger bg-red-50 text-danger' : 'border-border text-ink-2'
            }`}
          >
            {r}
          </button>
        ))}
        {error && <p className="text-xs text-danger">{error}</p>}
        <button onClick={handleSubmit} disabled={loading} className="btn-danger w-full py-4 mt-2">
          {loading ? <Spinner size="sm" color="white" /> : 'Open Dispute'}
        </button>
        <button onClick={onClose} className="btn-ghost w-full">Cancel</button>
      </div>
    </Modal>
  )
}

// =============================================
// CHAT ACTIVE PAGE
// =============================================
const ChatActive = () => {
  const { currentUser, isArtisan, userProfile } = useAuth()
  const { goView, VIEWS, viewParams }            = useApp()

  const jobId    = viewParams?.jobId
  const provider = viewParams?.provider

  const [job]           = useState(null)
  const [dispute]       = useState(null)
  const [inputText,     setInputText]     = useState('')
  const [recordingMode, setRecordingMode] = useState(false)
  const [showQuote,     setShowQuote]     = useState(false)
  const [showDispute,   setShowDispute]   = useState(false)
  const [showSchedule,  setShowSchedule]  = useState(false)
  const [scheduling,    setScheduling]    = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [showMenu,      setShowMenu]      = useState(false)

  const messagesEndRef = useRef(null)
  const textareaRef    = useRef(null)

  const {
    messages, typingUsers, sending, voiceLoading,
    sendText, sendVoice, sendQuote, sendSystemMessage, handleTyping,
  } = useChat(jobId)

  const {
    submitQuote, acceptQuote, payForJob,
    confirmComplete, openDispute, loading: jobLoading,
  } = useJob()

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typingUsers])

  const isHomeowner = !isArtisan
  const otherName   = isArtisan
    ? job?.userName || 'Homeowner'
    : job?.artisanName || provider?.fullName || 'Artisan'

  const handleSend = async () => {
    if (!inputText.trim()) return
    const text = inputText
    setInputText('')
    await sendText(text)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleStatusAction = async (action) => {
    setActionLoading(true)
    try {
      if (action === 'accept_quote') {
        const ok = await acceptQuote(jobId)
        if (ok) toast.success('Quote accepted. Proceed to payment.')
      } else if (action === 'pay') {
        const ok = await payForJob(jobId)
        if (ok) toast.success('Payment successful! Job can now begin.')
      } else if (action === 'confirm') {
        const ok = await confirmComplete(jobId)
        if (ok) toast.success('Job confirmed complete!')
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleQuoteSend = async (amount, note) => {
    const ok = await submitQuote(jobId, amount, note)
    if (ok) {
      setShowQuote(false)
      await sendQuote(amount, note)
    }
  }

  const handleDisputeSubmit = async (reason) => {
    const ok = await openDispute(jobId, reason)
    if (ok) setShowDispute(false)
  }

  // Accept-from-bubble: only accept the quote here. The homeowner then sees the
  // "Pay Now" action in the JobStatusBar. Keeping each backend call separate
  // makes failures easy to trace.
  const handleAcceptQuote = async () => {
    setActionLoading(true)
    try {
      await acceptQuote(jobId)
    } finally {
      setActionLoading(false)
    }
  }

  // Appointment scheduling comes with jobs plus chat in a later step.
  const handleScheduleConfirm = async () => {
    setScheduling(false)
    setShowSchedule(false)
    toast.error(COMING_NEXT_MESSAGE)
  }

  // Jobs and chat open in the next step. Until a real job loads,
  // show one clear panel instead of a live looking chat box.
  if (!job) {
    return (
      <div className="flex flex-col max-w-[480px] mx-auto min-h-screen" style={{ background: '#F9FAFB' }}>
        <div className="bg-white border-b border-border" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <div className="flex items-center gap-3 px-3 h-14">
            <button
              onClick={() => goView(VIEWS.CHAT)}
              className="w-9 h-9 flex items-center justify-center text-ink-2 hover:bg-surface rounded-full transition-colors"
              aria-label="Back to chats"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
            <p className="text-sm font-bold text-ink">Chat</p>
          </div>
        </div>
        <div className="px-content pt-6 pb-8">
          <div className="card p-6 text-center">
            <span className="w-12 h-12 rounded-full bg-surface flex items-center justify-center mx-auto mb-3 text-ink-3">
              <MessageCircle size={24} strokeWidth={1.6} />
            </span>
            <h2 className="text-base font-bold text-ink mb-1">Chat comes in the next step</h2>
            <p className="text-sm text-ink-3 leading-relaxed mb-5">
              There is no job chat to open yet. Chats open with bookings in the next step.
            </p>
            <button onClick={() => goView(VIEWS.CHAT)} className="btn-primary w-full py-3.5">
              Back to Chats
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="flex flex-col max-w-[480px] mx-auto"
      style={{ height: '100dvh', background: '#F9FAFB' }}
    >
      {/* Header */}
      <div
        className="flex-shrink-0 bg-white border-b border-border"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex items-center gap-3 px-3 h-14">
          <button
            onClick={() => goView(VIEWS.CHAT)}
            className="w-9 h-9 flex items-center justify-center text-ink-2 hover:bg-surface rounded-full transition-colors"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>

          <Avatar name={otherName} size="sm" />

          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-ink truncate">{otherName}</p>
            <p className="text-xs text-ink-3 truncate">
              {job?.skill || 'Service Request'}
            </p>
          </div>

          <div className="flex items-center gap-1">
            {job && (
              <button
                onClick={() => goView(VIEWS.BOOKINGS)}
                className="text-xs font-semibold text-brand px-2 py-1 rounded-full border border-brand/20 hover:bg-green-lt transition-colors"
              >
                View Job
              </button>
            )}

            {/* Unified actions menu. Collects every action available to the
                current user for the current job state. The dots button only
                renders if at least one action is available. */}
            {(() => {
              if (!job) return null
              const canSendQuote   = isArtisan && [JOB_STATUS.OPEN, JOB_STATUS.QUOTED].includes(job.status)
              const canSchedule    = [JOB_STATUS.LOCKED, JOB_STATUS.PAID, JOB_STATUS.IN_PROGRESS].includes(job.status)
              const canDispute     = isHomeowner && [JOB_STATUS.PAID, JOB_STATUS.IN_PROGRESS, JOB_STATUS.JOB_DONE_REQUESTED].includes(job.status)
              if (!canSendQuote && !canSchedule && !canDispute) return null
              return (
                <div className="relative">
                  <button
                    onClick={() => setShowMenu((s) => !s)}
                    className="w-9 h-9 flex items-center justify-center text-ink-3 hover:bg-surface rounded-full transition-colors"
                    aria-label="Open chat menu"
                  >
                    <IconDots />
                  </button>
                  {showMenu && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                      <div className="absolute right-0 top-10 bg-white rounded-md border border-border shadow-modal z-20 min-w-[180px] overflow-hidden">
                        {canSendQuote && (
                          <button
                            onClick={() => { setShowMenu(false); setShowQuote(true) }}
                            className="w-full px-4 py-3 text-sm font-semibold text-ink text-left hover:bg-surface transition-colors"
                          >
                            {job.status === JOB_STATUS.QUOTED ? 'Send New Quote' : 'Send Quote'}
                          </button>
                        )}
                        {canSchedule && (
                          <button
                            onClick={() => { setShowMenu(false); setShowSchedule(true) }}
                            className="w-full px-4 py-3 text-sm font-semibold text-ink text-left hover:bg-surface transition-colors"
                          >
                            {job.scheduledAt ? 'Reschedule Appointment' : 'Schedule Appointment'}
                          </button>
                        )}
                        {canDispute && (
                          <button
                            onClick={() => { setShowMenu(false); setShowDispute(true) }}
                            className="w-full px-4 py-3 text-sm font-semibold text-danger text-left hover:bg-red-50 transition-colors"
                          >
                            Open Dispute
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            })()}
          </div>
        </div>

        {/* Job status bar */}
        {job && (
          <JobStatusBar
            job={job}
            isHomeowner={isHomeowner}
            onAction={handleStatusAction}
            actionLoading={actionLoading}
          />
        )}

        {/* Appointment bar (visible whenever a date has been set) */}
        {job?.scheduledAt && (
          <AppointmentBar
            scheduledAt={job.scheduledAt}
            canEdit={[JOB_STATUS.LOCKED, JOB_STATUS.PAID, JOB_STATUS.IN_PROGRESS].includes(job.status)}
            onEdit={() => setShowSchedule(true)}
          />
        )}

        {/* Dispute banner. Shows whenever the job is disputed or resolved.
            Read-only: chat stays visible but the input is locked below. */}
        {job && [JOB_STATUS.DISPUTED, JOB_STATUS.RESOLVED].includes(job.status) && (
          <DisputeBanner job={job} dispute={dispute} />
        )}
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-4" style={{ WebkitOverflowScrolling: 'touch' }}>
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <div className="w-14 h-14 rounded-full bg-green-lt flex items-center justify-center text-brand mb-3">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </div>
            <p className="text-sm font-bold text-ink mb-1">Start the conversation</p>
            <p className="text-xs text-ink-3 max-w-[200px]">
              Describe your job in detail so the artisan can give you an accurate quote.
            </p>
          </div>
        )}

        {messages.map((msg) => {
          // The "Accept and Pay" button only appears on the *active* quote bubble:
          // the job must still be in QUOTED state and the bubble's amount must
          // match the current quoteAmount on the job. This hides stale quote
          // bubbles after a new quote is sent or after acceptance.
          const isActiveQuote =
            msg.type === 'quote' &&
            job?.status === JOB_STATUS.QUOTED &&
            Number(msg.amount) === Number(job?.quoteAmount)
          return (
            <MessageBubble
              key={msg.id}
              message={msg}
              isSent={msg.senderId === currentUser?.id}
              onAcceptPay={isActiveQuote ? handleAcceptQuote : null}
            />
          )
        })}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 mb-2">
            <Avatar name={otherName} size="xs" />
            <div className="bg-white border border-border rounded-2xl px-3 py-2 flex items-center gap-1">
              {[0,1,2].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-ink-3 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div
        className="flex-shrink-0 bg-white border-t border-border"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {job?.status === JOB_STATUS.DISPUTED ? (
          <div className="px-4 py-3 flex items-center gap-2 text-ink-3 text-xs">
            <Scale size={16} className="text-danger flex-shrink-0" />
            <p className="flex-1">
              Chat is locked while support reviews this dispute.
            </p>
            <a
              href={`https://wa.me/${SUPPORT_WHATSAPP}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-brand flex items-center gap-1"
            >
              <MessageCircle size={14} /> Support
            </a>
          </div>
        ) : recordingMode ? (
          <VoiceRecorder
            onSend={async (blob, dur) => {
              await sendVoice(blob, dur)
              setRecordingMode(false)
            }}
            onCancel={() => setRecordingMode(false)}
            loading={voiceLoading}
          />
        ) : (
          <div className="flex items-end gap-2 px-3 py-2">
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value)
                handleTyping()
                // Auto-grow textarea
                e.target.style.height = 'auto'
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
              }}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              rows={1}
              className="flex-1 bg-surface border border-border rounded-2xl px-4 py-2.5 text-sm text-ink placeholder:text-ink-4 resize-none focus:outline-none focus:border-brand transition-colors"
              style={{ minHeight: '44px', maxHeight: '120px' }}
            />

            {inputText.trim() ? (
              <button
                onClick={handleSend}
                disabled={sending}
                className="w-11 h-11 rounded-full bg-brand flex items-center justify-center text-white flex-shrink-0 active:scale-95 transition-all disabled:opacity-50"
              >
                {sending
                  ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <IconSend />
                }
              </button>
            ) : (
              <button
                onClick={() => setRecordingMode(true)}
                className="w-11 h-11 flex items-center justify-center text-ink-3 hover:text-brand transition-colors flex-shrink-0"
              >
                <IconMic />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <QuoteSendModal
        open={showQuote}
        onClose={() => setShowQuote(false)}
        onSend={handleQuoteSend}
        loading={jobLoading}
      />

      <DisputeModal
        open={showDispute}
        onClose={() => setShowDispute(false)}
        onSubmit={handleDisputeSubmit}
        loading={jobLoading}
      />

      <AppointmentModal
        open={showSchedule}
        onClose={() => setShowSchedule(false)}
        onConfirm={handleScheduleConfirm}
        loading={scheduling}
        currentValue={job?.scheduledAt}
      />
    </div>
  )
}

export default ChatActive
