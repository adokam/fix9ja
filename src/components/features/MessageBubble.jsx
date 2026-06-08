import React, { useState, useRef } from 'react'
import { formatTime, formatDuration, formatNaira } from '../../utils/format'

const IconPlay  = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
const IconPause = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
const IconCheck = ({ double }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    {double
      ? <><polyline points="20 6 9 17 4 12"/><polyline points="23 6 12 17 9 14"/></>
      : <polyline points="20 6 9 17 4 12"/>
    }
  </svg>
)

// =============================================
// VOICE NOTE PLAYER
// =============================================
const VoicePlayer = ({ audioUrl, duration, isSent }) => {
  const [playing,  setPlaying]  = useState(false)
  const [progress, setProgress] = useState(0)
  const audioRef = useRef(null)

  const toggle = () => {
    if (!audioRef.current) return
    if (playing) { audioRef.current.pause(); setPlaying(false) }
    else         { audioRef.current.play();  setPlaying(true)  }
  }

  const handleTimeUpdate = () => {
    if (!audioRef.current) return
    const pct = (audioRef.current.currentTime / (audioRef.current.duration || 1)) * 100
    setProgress(pct)
  }

  const handleEnded = () => { setPlaying(false); setProgress(0) }

  const bgColor   = isSent ? 'rgba(255,255,255,0.2)' : '#F0FDF4'
  const barColor  = isSent ? 'rgba(255,255,255,0.6)' : '#2A5A27'
  const textColor = isSent ? 'rgba(255,255,255,0.8)' : '#6B7280'

  return (
    <div className="flex items-center gap-2 min-w-[160px]">
      <button
        onClick={toggle}
        className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 active:scale-95 transition-transform"
        style={{ background: barColor, color: isSent ? '#fff' : '#fff' }}
      >
        {playing ? <IconPause /> : <IconPlay />}
      </button>

      <div className="flex-1 flex flex-col gap-1">
        <div
          className="h-1.5 rounded-full overflow-hidden"
          style={{ background: bgColor }}
        >
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{ width: `${progress}%`, background: barColor }}
          />
        </div>
        <span className="text-2xs font-semibold" style={{ color: textColor }}>
          {formatDuration(duration)}
        </span>
      </div>

      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        className="hidden"
      />
    </div>
  )
}

// =============================================
// QUOTE BUBBLE
// =============================================
const QuoteBubble = ({ message, onAcceptPay }) => {
  return (
    <div className="rounded-md border border-border bg-white shadow-card overflow-hidden max-w-[260px]">
      <div className="px-4 py-3 border-b border-border" style={{ background: '#F0FDF4' }}>
        <p className="text-xs font-semibold text-brand uppercase tracking-wider">Quote</p>
        <p className="text-xl font-bold text-brand">{formatNaira(message.amount)}</p>
      </div>
      {message.note && (
        <p className="px-4 py-2 text-sm text-ink-2 italic">"{message.note}"</p>
      )}
      {onAcceptPay && (
        <div className="px-4 pb-3 pt-1">
          <button
            onClick={() => onAcceptPay(message.amount)}
            className="w-full btn-primary py-2 text-sm"
          >
            Accept and Pay
          </button>
        </div>
      )}
    </div>
  )
}

// =============================================
// MESSAGE BUBBLE
// =============================================
const MessageBubble = ({ message, isSent, onAcceptPay }) => {
  const { type, text, audioUrl, duration, ts, read } = message

  // System messages — centred grey text
  if (type === 'system') {
    return (
      <div className="flex justify-center my-2">
        <span
          className="text-xs text-ink-4 bg-surface rounded-full px-3 py-1 border border-border"
        >
          {text}
        </span>
      </div>
    )
  }

  // Quote — shown inline, not as a bubble
  if (type === 'quote') {
    return (
      <div className={`flex ${isSent ? 'justify-end' : 'justify-start'} mb-1`}>
        <div>
          {!isSent && (
            <p className="text-2xs text-ink-4 mb-1 ml-1">{message.senderName}</p>
          )}
          <QuoteBubble message={message} onAcceptPay={!isSent ? onAcceptPay : null} />
          <p className="text-2xs text-ink-4 mt-1 mx-1 text-right">
            {ts ? formatTime(ts) : ''}
          </p>
        </div>
      </div>
    )
  }

  // Text or voice bubbles
  const sentBg   = '#2A5A27'
  const recvBg   = '#FFFFFF'
  const sentText = '#FFFFFF'
  const recvText = '#111827'

  return (
    <div className={`flex ${isSent ? 'justify-end' : 'justify-start'} mb-1`}>
      <div className={`max-w-[75%] ${isSent ? 'items-end' : 'items-start'} flex flex-col`}>
        {/* Sender name for received messages */}
        {!isSent && (
          <p className="text-2xs text-ink-4 mb-1 ml-3">{message.senderName}</p>
        )}

        <div
          className="rounded-2xl px-3.5 py-2.5"
          style={{
            background:       isSent ? sentBg : recvBg,
            color:            isSent ? sentText : recvText,
            borderTopRightRadius: isSent ? '4px' : '16px',
            borderTopLeftRadius:  isSent ? '16px' : '4px',
            boxShadow:        isSent ? 'none' : '0 1px 4px rgba(0,0,0,0.08)',
            border:           isSent ? 'none' : '1px solid #E5E7EB',
          }}
        >
          {type === 'voice' ? (
            <VoicePlayer audioUrl={audioUrl} duration={duration} isSent={isSent} />
          ) : (
            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{text}</p>
          )}
        </div>

        {/* Time + read receipt */}
        <div className={`flex items-center gap-1 mt-0.5 mx-1 ${isSent ? 'flex-row-reverse' : ''}`}>
          <span className="text-2xs text-ink-4">
            {ts ? formatTime(ts) : ''}
          </span>
          {isSent && (
            <span style={{ color: read ? '#3B82F6' : '#9CA3AF' }}>
              <IconCheck double={read} />
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default MessageBubble
