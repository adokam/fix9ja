import { useEffect, useState, useCallback } from 'react'

const STORAGE_KEY = 'fix9ja_user_coords'

/**
 * useGeolocation
 *
 * Requests the user's current coordinates via the browser Geolocation API.
 * Persists the last successful fix in localStorage so we can sort providers
 * by distance immediately on subsequent visits while a fresh fix is loading.
 *
 * Returns: { coords, status, error, request }
 *   status: 'idle' | 'prompt' | 'loading' | 'granted' | 'denied' | 'unsupported' | 'error'
 */
export const useGeolocation = ({ autoRequest = true } = {}) => {
  const [coords, setCoords] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : null
    } catch { return null }
  })
  const [status, setStatus] = useState('idle')
  const [error,  setError]  = useState(null)

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unsupported'); return
    }
    setStatus('loading')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude, ts: Date.now() }
        setCoords(next); setStatus('granted'); setError(null)
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* ignore */ }
      },
      (err) => {
        setError(err?.message || 'Location unavailable')
        setStatus(err?.code === 1 ? 'denied' : 'error')
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 }
    )
  }, [])

  useEffect(() => {
    if (!autoRequest) return
    if (typeof navigator === 'undefined' || !navigator.permissions) { request(); return }
    navigator.permissions.query({ name: 'geolocation' }).then((res) => {
      if (res.state === 'granted') request()
      else if (res.state === 'prompt') { setStatus('prompt'); request() }
      else setStatus('denied')
    }).catch(() => request())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { coords, status, error, request }
}