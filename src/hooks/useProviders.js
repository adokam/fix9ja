import { useState, useEffect, useCallback } from 'react'
import { fetchApprovedProviders } from '../supabase/profiles'
import { haversineKm, getProviderCoords } from '../utils/distance'

// Approved providers come from the Supabase public_providers view.
// Pending providers never appear here.
export const useProviders = (initialSkill = null, userCoords = null) => {
  const [allProviders, setAllProviders] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [skillFilter, setSkillFilter] = useState(initialSkill)

  useEffect(() => {
    let alive = true
    fetchApprovedProviders()
      .then((data) => {
        if (!alive) return
        setAllProviders(data)
        setLoadError(null)
      })
      .catch((err) => {
        console.error('[useProviders] load failed', err)
        if (alive) {
          setAllProviders([])
          setLoadError('Artisans could not load. Please check your network then try again.')
        }
      })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  useEffect(() => { setSkillFilter(initialSkill) }, [initialSkill])

  const providers = allProviders
    .filter((p) => {
      const matchesSkill = !skillFilter || p.skill === skillFilter || (p.skills || []).includes(skillFilter)
      const term = searchTerm.toLowerCase().trim()
      const matchesSearch = !term
        || p.fullName?.toLowerCase().includes(term)
        || p.skill?.toLowerCase().includes(term)
        || p.state?.toLowerCase().includes(term)
        || p.serviceArea?.toLowerCase().includes(term)
      return matchesSkill && matchesSearch
    })
    .map((p) => ({ ...p, distanceKm: userCoords ? haversineKm(userCoords, getProviderCoords(p)) : null }))
    .sort((a, b) => {
      if (a.distanceKm == null && b.distanceKm == null) return 0
      if (a.distanceKm == null) return 1
      if (b.distanceKm == null) return -1
      return a.distanceKm - b.distanceKm
    })

  const clearFilters = useCallback(() => { setSearchTerm(''); setSkillFilter(null) }, [])
  return { providers, allProviders, loading, loadError, searchTerm, setSearchTerm, skillFilter, setSkillFilter, clearFilters }
}
