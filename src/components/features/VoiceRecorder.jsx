import React, { useState, useRef, useEffect } from 'react'
import { formatDuration } from '../../utils/format'

const IconMic     = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
const IconStop    = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
const IconTrash   = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
const IconSend    = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
const IconPlay    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
const IconPause   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>

/**
 * VoiceRecorder
 *
 * Inline voice note recorder inside the chat input bar.
 * States: idle -> recording -> preview -> (sent or discarded)
 *
 * Props:
 *   onSend    - (blob, durationSeconds) called when user sends the note
 *   onCancel  - called when user cancels recording mode
 *   loading   - shows spinner while uploading
 */
const VoiceRecorder = ({ onSend, onCancel, loading }) => {
  const [state,    setState]    = useState('idle')     // idle | recording | preview
  const [duration, setDuration] = useState(0)
  const [audioUrl, setAudioUrl] = useState(null)
  const [playing,  setPlaying]  = useState(false)

  const mediaRecorderRef = useRef(null)
  const chunksRef        = useRef([])
  const timerRef         = useRef(null)
  const audioBlobRef     = useRef(null)
  const audioRef         = useRef(null)

  // Clean up on unmount
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current)
      if (audioUrl) URL.revokeObjectURL(audioUrl)
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop()
      }
    }
  }, [audioUrl])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr     = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      mediaRecorderRef.current = mr
      chunksRef.current        = []

      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      mr.onstop = () => {
        const blob   = new Blob(chunksRef.current, { type: 'audio/webm' })
        const url    = URL.createObjectURL(blob)
        audioBlobRef.current = blob
        setAudioUrl(url)
        setState('preview')
        stream.getTracks().forEach((t) => t.stop())
      }

      mr.start()
      setState('recording')
      setDuration(0)
      timerRef.current = setInterval(() => {
        setDuration((d) => {
          if (d >= 120) { stopRecording(); return d } // Max 2 min
          return d + 1
        })
      }, 1000)
    } catch {
      alert('Microphone access is required to send voice notes.')
    }
  }

  const stopRecording = () => {
    clearInterval(timerRef.current)
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
    }
  }

  const handleDiscard = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    setAudioUrl(null)
    setDuration(0)
    setState('idle')
    onCancel()
  }

  const handleSend = async () => {
    if (!audioBlobRef.current) return
    await onSend(audioBlobRef.current, duration)
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    setAudioUrl(null)
    setDuration(0)
    setState('idle')
  }

  const togglePlay = () => {
    if (!audioRef.current) return
    if (playing) {
      audioRef.current.pause()
      setPlaying(false)
    } else {
      audioRef.current.play()
      setPlaying(true)
    }
  }

  // Recording state
  if (state === 'recording') {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-t border-border">
        {/* Pulse dot */}
        <div className="flex items-center gap-2 flex-1">
          <span className="w-3 h-3 rounded-full bg-danger animate-pulse flex-shrink-0" />
          <span className="text-sm font-bold text-danger">{formatDuration(duration)}</span>
          <span className="text-xs text-ink-3">Recording...</span>
        </div>
        <button
          onClick={stopRecording}
          className="w-11 h-11 rounded-full bg-danger flex items-center justify-center text-white flex-shrink-0 active:scale-95 transition-transform"
        >
          <IconStop />
        </button>
      </div>
    )
  }

  // Preview state
  if (state === 'preview') {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-t border-border">
        {/* Discard */}
        <button
          onClick={handleDiscard}
          className="w-9 h-9 flex items-center justify-center text-ink-3 hover:text-danger transition-colors flex-shrink-0"
        >
          <IconTrash />
        </button>

        {/* Play/pause + duration */}
        <div className="flex-1 flex items-center gap-2 bg-surface rounded-full px-3 py-2">
          <button
            onClick={togglePlay}
            className="w-7 h-7 rounded-full bg-brand flex items-center justify-center text-white flex-shrink-0 active:scale-95 transition-transform"
          >
            {playing ? <IconPause /> : <IconPlay />}
          </button>
          <div className="flex-1 h-1 bg-border rounded-full overflow-hidden">
            <div className="h-full bg-brand rounded-full" style={{ width: '100%' }} />
          </div>
          <span className="text-xs font-semibold text-ink-3 flex-shrink-0">{formatDuration(duration)}</span>
        </div>

        {/* Send */}
        <button
          onClick={handleSend}
          disabled={loading}
          className="w-11 h-11 rounded-full bg-brand flex items-center justify-center text-white flex-shrink-0 active:scale-95 transition-transform disabled:opacity-50"
        >
          {loading
            ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            : <IconSend />
          }
        </button>

        {audioUrl && (
          <audio
            ref={audioRef}
            src={audioUrl}
            onEnded={() => setPlaying(false)}
            className="hidden"
          />
        )}
      </div>
    )
  }

  // Idle — just the mic button (rendered inline by parent)
  return (
    <button
      onClick={startRecording}
      className="w-10 h-10 flex items-center justify-center text-ink-3 hover:text-brand transition-colors flex-shrink-0"
      title="Send voice note"
    >
      <IconMic />
    </button>
  )
}

export default VoiceRecorder
