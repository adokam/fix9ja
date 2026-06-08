import { useState, useEffect, useCallback } from 'react'
import { subscribeToProviders } from '../firebase/db'
import { haversineKm, getProviderCoords } from '../utils/distance'

export const useProviders = (initialSkill=null, userCoords=null) => {
  const [allProviders, setAllProviders] = useState([])
  const [loading,      setLoading]      = useState(true)
  const [searchTerm,   setSearchTerm]   = useState('')
  const [skillFilter,  setSkillFilter]  = useState(initialSkill)

  useEffect(() => { const unsub = subscribeToProviders((data) => { setAllProviders(data); setLoading(false) }); return unsub }, [])
  useEffect(() => { setSkillFilter(initialSkill) }, [initialSkill])

  const providers = allProviders
    .filter((p) => {
      const matchesSkill  = !skillFilter || p.skill === skillFilter
      const term          = searchTerm.toLowerCase().trim()
      const matchesSearch = !term || p.fullName?.toLowerCase().includes(term) || p.skill?.toLowerCase().includes(term) || p.state?.toLowerCase().includes(term)
      return matchesSkill && matchesSearch
    })
    .map((p) => ({ ...p, distanceKm: userCoords ? haversineKm(userCoords, getProviderCoords(p)) : null }))
    .sort((a, b) => {
      // Closer providers first; providers without coords go to the bottom.
      if (a.distanceKm == null && b.distanceKm == null) return 0
      if (a.distanceKm == null) return 1
      if (b.distanceKm == null) return -1
      return a.distanceKm - b.distanceKm
    })

  const clearFilters = useCallback(() => { setSearchTerm(''); setSkillFilter(null) }, [])
  return { providers, loading, searchTerm, setSearchTerm, skillFilter, setSkillFilter, clearFilters }
}
