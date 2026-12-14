import React, { useEffect, useMemo, useRef, useState } from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import ProviderCard from '../components/features/ProviderCard'
import ServiceSearch from '../components/features/ServiceSearch'
import { ArtisanCardSkeleton } from '../components/ui/SkeletonLoader'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useProviders } from '../hooks/useProviders'
import { useGeolocation } from '../hooks/useGeolocation'
import { SERVICE_CATALOG, SERVICE_CATEGORIES_GROUPED } from '../utils/serviceCatalog'
import { NIGERIAN_STATES } from '../utils/constants'
import { filterProvidersByState, sortProvidersByLocation } from '../utils/location'
import BookingModal from '../components/features/BookingModal'
import { fetchMyBlockedIds } from '../supabase/safety'
import toast from 'react-hot-toast'
import { SearchX, MapPin, X } from 'lucide-react'

// Small set of popular skills surfaced as quick-tap chips above the results.
const POPULAR_CHIPS = ['Electrician', 'Plumber', 'House Cleaner', 'AC Technician', 'Carpenter', 'Painter', 'Hair Stylist', 'Auto Mechanic']

const CATEGORY_NAMES = Object.keys(SERVICE_CATEGORIES_GROUPED)

const Services = () => {
  const { goView, VIEWS, viewParams } = useApp()
  const { currentUser, userProfile }  = useAuth()
  const { coords, status: geoStatus, request: requestLocation } = useGeolocation()
  const {
    providers, allProviders, loading, loadError,
    searchTerm, setSearchTerm,
    skillFilter, setSkillFilter,
  } = useProviders(viewParams?.skill || null, coords)
  const [bookingProvider, setBookingProvider] = useState(null)
  // Location scope. Signed in users default to their profile state.
  // Guests default to All Nigeria until they pick a state.
  const [scope, setScope] = useState('all')
  const [selectedState, setSelectedState] = useState('')
  const [locationTouched, setLocationTouched] = useState(false)
  const [blockedIds, setBlockedIds] = useState([])

  // Blocked artisans stay out of my discovery list.
  // Guests see the normal list. A failed check keeps the list as is.
  useEffect(() => {
    if (!currentUser?.id) { setBlockedIds([]); return undefined }
    let alive = true
    fetchMyBlockedIds(currentUser.id)
      .then((ids) => { if (alive) setBlockedIds(ids) })
      .catch((err) => console.error('[Services] blocked list failed', err))
    return () => { alive = false }
  }, [currentUser?.id])

  useEffect(() => {
    if (locationTouched) return
    if (userProfile?.state) {
      setSelectedState(userProfile.state)
      setScope('near')
    }
  }, [userProfile?.state, locationTouched])

  // Category comes from a category tile. It narrows results to the skills
  // inside that group of the service catalog.
  const [categoryFilter, setCategoryFilter] = useState(viewParams?.category || null)
  const chipsRef = useRef(null)

  // Pick up search text passed in from the landing page search box.
  useEffect(() => {
    setSearchTerm(viewParams?.search || '')
  }, [viewParams?.search]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setCategoryFilter(viewParams?.category || null)
  }, [viewParams?.category])

  // Scroll active chip into view if coming from a specific skill
  useEffect(() => {
    if (viewParams?.skill) {
      setTimeout(() => {
        const activeChip = chipsRef.current?.querySelector('[data-active="true"]')
        activeChip?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
      }, 100)
    }
  }, [viewParams?.skill])

  const categorySkills = useMemo(() => {
    if (!categoryFilter) return null
    return new Set((SERVICE_CATEGORIES_GROUPED[categoryFilter] || []).map((s) => s.value))
  }, [categoryFilter])

  const unblockedProviders = useMemo(
    () => providers.filter((p) => !blockedIds.includes(p.id)),
    [providers, blockedIds],
  )

  const categoryProviders = useMemo(() => {
    if (!categorySkills) return unblockedProviders
    return unblockedProviders.filter((p) =>
      categorySkills.has(p.skill) || (p.skills || []).some((s) => categorySkills.has(s))
    )
  }, [unblockedProviders, categorySkills])

  // Near me means same state only. Far artisans never mix in silently.
  const visibleProviders = useMemo(() => {
    const scoped = scope === 'near' && selectedState
      ? filterProvidersByState(categoryProviders, selectedState)
      : categoryProviders
    return sortProvidersByLocation(scoped, {
      state: selectedState || userProfile?.state || null,
      areaText: searchTerm,
    })
  }, [categoryProviders, scope, selectedState, searchTerm, userProfile?.state])

  const stateArtisanCount = useMemo(
    () => (selectedState
      ? filterProvidersByState(allProviders.filter((p) => !blockedIds.includes(p.id)), selectedState).length
      : 0),
    [allProviders, selectedState, blockedIds],
  )

  const hasFilter = Boolean(skillFilter || categoryFilter || searchTerm.trim())

  const clearFilters = () => {
    setSkillFilter(null)
    setCategoryFilter(null)
    setSearchTerm('')
  }

  const pickSkill = (skill) => {
    setSkillFilter(skill)
    setCategoryFilter(null)
    setSearchTerm('')
  }

  const pickCategory = (category) => {
    setCategoryFilter(category)
    setSkillFilter(null)
    setSearchTerm('')
  }

  const submitSearch = (text) => {
    setSearchTerm(text)
    setSkillFilter(null)
    setCategoryFilter(null)
  }

  const handleBook = (provider) => {
    if (!currentUser || !userProfile) {
      goView(VIEWS.AUTH, {
        tab: 'signin',
        reason: 'Sign in to book an artisan.',
      })
      return
    }
    if (provider.id === currentUser.id) {
      toast.error('You cannot book yourself. Pick another artisan.')
      return
    }
    setBookingProvider(provider)
  }

  const handleViewProfile = (provider) => {
    goView(VIEWS.ARTISAN_PROFILE, { provider })
  }

  const selectedService = SERVICE_CATALOG.find((s) => s.value === skillFilter)

  const emptyTitle = scope === 'near' && selectedState && stateArtisanCount === 0
    ? `No approved artisans in ${selectedState} yet`
    : searchTerm.trim()
    ? `No artisans match "${searchTerm.trim()}" yet`
    : selectedService
      ? `No approved ${selectedService.label} artisans yet`
      : categoryFilter
        ? `No approved artisans in ${categoryFilter} yet`
        : 'No approved artisans yet'

  const categoryTiles = (
    <div className="grid grid-cols-2 gap-2">
      {CATEGORY_NAMES.map((category) => (
        <button
          key={category}
          type="button"
          onClick={() => pickCategory(category)}
          className={`text-left rounded-md border p-3 min-h-[56px] transition-all active:scale-[0.98] ${categoryFilter === category ? 'border-brand bg-green-lt' : 'border-border bg-white hover:border-brand/40'}`}
        >
          <span className="block text-sm font-bold text-ink">{category}</span>
          <span className="block text-xs text-ink-4 mt-0.5">
            {SERVICE_CATEGORIES_GROUPED[category].length} services
          </span>
        </button>
      ))}
    </div>
  )

  return (
    <AppShell>
      <PageHeader
        title="Find an Artisan"
        subtitle="Browse approved artisans. No account needed to look around."
        right={!currentUser ? (
          <button
            type="button"
            onClick={() => goView(VIEWS.AUTH, { tab: 'signin' })}
            className="text-sm font-bold text-brand px-3 min-h-[44px]"
          >
            Sign In
          </button>
        ) : null}
      />

      <div className="flex flex-col gap-4 pb-6 pt-4">

        {/* Service search. Picking a catalog item filters by skill.
            Typing free text plus Search filters by that text. */}
        <div className="px-content">
          <ServiceSearch
            value={skillFilter}
            initialQuery={searchTerm}
            placeholder="Search services"
            showSubmitButton
            onSelect={(val) => pickSkill(val)}
            onSearchSubmit={submitSearch}
            onClear={clearFilters}
          />
          <p className="text-xs text-ink-4 mt-2">
            Try plumber, AC repair or house cleaning.
          </p>
        </div>

        {/* Location scope. Near me is same state only. */}
        <div className="px-content flex flex-col gap-2">
          <div className="flex bg-white border border-border rounded-full p-1" role="tablist" aria-label="Artisan location">
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'near'}
              disabled={!selectedState}
              onClick={() => { setLocationTouched(true); setScope('near') }}
              className={`flex-1 min-h-[44px] rounded-full text-sm font-bold transition-all disabled:opacity-40 ${
                scope === 'near' ? 'bg-navy text-white' : 'text-ink-3'
              }`}
            >
              Near me{selectedState ? ` (${selectedState})` : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'all'}
              onClick={() => { setLocationTouched(true); setScope('all') }}
              className={`flex-1 min-h-[44px] rounded-full text-sm font-bold transition-all ${
                scope === 'all' ? 'bg-navy text-white' : 'text-ink-3'
              }`}
            >
              All Nigeria
            </button>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            <MapPin size={16} className="text-brand flex-shrink-0" />
            <span className="font-semibold flex-shrink-0">Your state</span>
            <select
              className="input-field flex-1 min-h-[44px] py-2"
              value={selectedState}
              onChange={(e) => {
                setLocationTouched(true)
                setSelectedState(e.target.value)
                if (e.target.value) setScope('near')
              }}
              aria-label="Your state"
            >
              <option value="">Select state</option>
              {NIGERIAN_STATES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <p className="text-xs text-ink-4 leading-relaxed">
            {scope === 'near' && selectedState
              ? `Showing approved artisans in ${selectedState} only.`
              : 'Showing approved artisans across Nigeria. Pick your state to see nearby artisans first.'}
          </p>
        </div>

        {/* Popular service chips */}
        <div
          ref={chipsRef}
          className="flex gap-2 px-content overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            data-active={!skillFilter && !categoryFilter && !searchTerm.trim()}
            onClick={clearFilters}
            className={`flex-shrink-0 px-4 min-h-[44px] rounded-full text-sm font-bold border transition-all active:scale-95 ${!hasFilter ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border hover:border-brand/40'}`}
          >
            All
          </button>
          {POPULAR_CHIPS.map((skill) => {
            const active = skillFilter === skill
            return (
              <button
                key={skill}
                type="button"
                data-active={active}
                onClick={() => (active ? clearFilters() : pickSkill(skill))}
                className={`flex-shrink-0 px-4 min-h-[44px] rounded-full text-sm font-bold border transition-all active:scale-95 ${active ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border hover:border-brand/40'}`}
              >
                {skill}
              </button>
            )
          })}
          <span className="flex-shrink-0 w-2" aria-hidden="true" />
        </div>

        {/* Active search or category filter */}
        {(searchTerm.trim() || categoryFilter) && (
          <div className="px-content flex flex-wrap gap-2">
            {searchTerm.trim() && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="flex items-center gap-1.5 bg-navy text-white text-xs font-bold rounded-full pl-3 pr-2 min-h-[36px]"
              >
                Search: {searchTerm.trim()}
                <X size={14} />
              </button>
            )}
            {categoryFilter && (
              <button
                type="button"
                onClick={() => setCategoryFilter(null)}
                className="flex items-center gap-1.5 bg-navy text-white text-xs font-bold rounded-full pl-3 pr-2 min-h-[36px]"
              >
                Category: {categoryFilter}
                <X size={14} />
              </button>
            )}
          </div>
        )}

        {/* Distance note. It only shows when location is on plus
            there are artisans on screen to sort. */}
        {visibleProviders.length > 0 && coords && (geoStatus === 'granted' || geoStatus === 'idle') && (
          <div className="px-content">
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-brand/5 text-xs text-brand font-semibold">
              <MapPin size={14} className="flex-shrink-0" />
              Sorted by distance from your location
            </div>
          </div>
        )}
        {visibleProviders.length > 0 && !coords && (geoStatus === 'denied' || geoStatus === 'unsupported' || geoStatus === 'error') && (
          <div className="px-content">
            <button
              type="button"
              onClick={requestLocation}
              className="w-full flex items-center justify-between gap-2 px-3 min-h-[44px] rounded-lg bg-surface text-xs text-ink-2 hover:bg-border/40 transition-colors"
            >
              <span className="flex items-center gap-2">
                <MapPin size={14} />
                Turn on location to sort by distance
              </span>
              <span className="font-bold text-brand">Turn on</span>
            </button>
          </div>
        )}

        {/* Results */}
        <div className="px-content flex flex-col gap-3">
          {loading ? (
            <>
              <ArtisanCardSkeleton />
              <ArtisanCardSkeleton />
              <ArtisanCardSkeleton />
              <ArtisanCardSkeleton />
            </>
          ) : loadError ? (
            <div className="card p-5 text-center">
              <span className="w-12 h-12 rounded-full bg-surface flex items-center justify-center mx-auto mb-3 text-ink-3">
                <SearchX size={24} strokeWidth={1.6} />
              </span>
              <p className="text-base font-bold text-ink mb-1">Artisans could not load</p>
              <p className="text-sm text-ink-3 mb-4">{loadError}</p>
              <button
                type="button"
                onClick={() => goView(VIEWS.LANDING)}
                className="btn-primary px-6 min-h-[44px]"
              >
                Back to Home
              </button>
            </div>
          ) : visibleProviders.length === 0 ? (
            <div className="flex flex-col gap-4">
              <div className="card p-5 text-center">
                <span className="w-12 h-12 rounded-full bg-green-lt flex items-center justify-center mx-auto mb-3 text-brand">
                  <SearchX size={24} strokeWidth={1.6} />
                </span>
                <p className="text-base font-bold text-ink mb-1">{emptyTitle}</p>
                <p className="text-sm text-ink-3 leading-relaxed">
                  {scope === 'near' && selectedState
                    ? `No approved artisans in ${selectedState} yet. You can look across All Nigeria or browse a category below.`
                    : 'Fix9ja is still early. Approved artisans will show here as they join. Browse a category below or create a free account.'}
                </p>
                {scope === 'near' && selectedState && (
                  <button
                    type="button"
                    onClick={() => { setLocationTouched(true); setScope('all') }}
                    className="mt-4 btn-primary px-6 min-h-[44px]"
                  >
                    See All Nigeria
                  </button>
                )}
                {hasFilter && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-4 border border-border rounded-full px-5 min-h-[44px] text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all"
                  >
                    Clear Filters
                  </button>
                )}
              </div>

              <div>
                <p className="text-sm font-bold text-ink mb-2">Browse by category</p>
                {categoryTiles}
              </div>

              <div className="rounded-md p-5 text-center" style={{ background: 'linear-gradient(135deg, #0A192F 0%, #112d1e 100%)' }}>
                <p className="text-base font-bold text-white mb-1">Are you a skilled worker?</p>
                <p className="text-sm text-white/70 mb-4">
                  Set up your artisan profile now so customers can find you here.
                </p>
                <button
                  type="button"
                  onClick={() => goView(VIEWS.AUTH, { tab: 'signup', mode: 'artisan' })}
                  className="btn-primary px-6 min-h-[44px]"
                >
                  Register as Artisan
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs text-ink-4 font-semibold">
                {visibleProviders.length} approved {visibleProviders.length === 1 ? 'artisan' : 'artisans'} found
                {selectedService ? ` for ${selectedService.label}` : ''}
                {categoryFilter ? ` in ${categoryFilter}` : ''}
                {scope === 'near' && selectedState ? ` in ${selectedState}` : ' across Nigeria'}
              </p>
              {visibleProviders.map((provider) => (
                <ProviderCard
                  key={provider.id}
                  provider={provider}
                  onViewProfile={() => handleViewProfile(provider)}
                  onBook={() => handleBook(provider)}
                />
              ))}
            </>
          )}
        </div>

      </div>

      <BookingModal
        open={Boolean(bookingProvider)}
        onClose={() => setBookingProvider(null)}
        provider={bookingProvider}
      />
    </AppShell>
  )
}

export default Services
