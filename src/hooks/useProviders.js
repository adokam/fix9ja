import { useState, useEffect, useCallback } from 'react'
import { subscribeToProviders } from '../firebase/db'

export const useProviders = (initialSkill=null) => {
  const [allProviders, setAllProviders] = useState([])
  const [loading,      setLoading]      = useState(true)
  const [searchTerm,   setSearchTerm]   = useState('')
  const [skillFilter,  setSkillFilter]  = useState(initialSkill)

  useEffect(() => { const unsub = subscribeToProviders((data) => { setAllProviders(data); setLoading(false) }); return unsub }, [])
  useEffect(() => { setSkillFilter(initialSkill) }, [initialSkill])

  const providers = allProviders.filter((p) => {
    const matchesSkill  = !skillFilter || p.skill === skillFilter
    const term          = searchTerm.toLowerCase().trim()
    const matchesSearch = !term || p.fullName?.toLowerCase().includes(term) || p.skill?.toLowerCase().includes(term) || p.state?.toLowerCase().includes(term)
    return matchesSkill && matchesSearch
  })

  const clearFilters = useCallback(() => { setSearchTerm(''); setSkillFilter(null) }, [])
  return { providers, loading, searchTerm, setSearchTerm, skillFilter, setSkillFilter, clearFilters }
}
