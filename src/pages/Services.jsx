import React, { useEffect, useRef } from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import ProviderCard from '../components/features/ProviderCard'
import ServiceSearch from '../components/features/ServiceSearch'
import EmptyState from '../components/ui/EmptyState'
import { ArtisanCardSkeleton } from '../components/ui/SkeletonLoader'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useProviders } from '../hooks/useProviders'
import { useGeolocation } from '../hooks/useGeolocation'
import { createJob } from '../firebase/db'
import { SERVICE_CATALOG } from '../utils/serviceCatalog'
import toast from 'react-hot-toast'
import { SearchX, MapPin, Loader2 } from 'lucide-react'

// Small set of popular skills surfaced as quick-tap chips above the dropdown.
const POPULAR_CHIPS = ['Electrician','Plumber','House Cleaner','AC Technician','Carpenter','Painter','Hair Stylist','Auto Mechanic']

const Services = () => {
  const { goView, VIEWS, viewParams }    = useApp()
  const { currentUser, userProfile }     = useAuth()
  const { coords, status: geoStatus, request: requestLocation } = useGeolocation()
  const {
    providers, loading,
    searchTerm,
    skillFilter, setSkillFilter,
  } = useProviders(viewParams?.skill || null, coords)

  const chipsRef        = useRef(null)

  // Scroll active chip into view if coming from a specific skill
  useEffect(() => {
    if (viewParams?.skill) {
      setTimeout(() => {
        const activeChip = chipsRef.current?.querySelector('[data-active="true"]')
        activeChip?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
      }, 100)
    }
  }, [viewParams?.skill])

  /**
   * Book a job with a provider.
   * Creates a job document in Firestore and navigates to ChatActive.
   */
  const handleBook = async (provider) => {
    if (!currentUser || !userProfile) {
      toast.error('Please sign in to book a service.')
      return
    }

    try {
      const jobRef = await createJob({
        userId:       currentUser.uid,
        userName:     userProfile.fullName,
        userState:    userProfile.state,
        artisanId:    provider.id,
        artisanName:  provider.fullName,
        artisanSkill: provider.skill,
        skill:        provider.skill,
        description:  '',
        status:       'open',
      })

      toast.success(`Chat opened with ${provider.fullName}`)
      goView(VIEWS.CHAT_ACTIVE, { jobId: jobRef.id, provider })
    } catch {
      toast.error('Could not start booking. Please try again.')
    }
  }

  const handleViewProfile = (provider) => {
    goView(VIEWS.ARTISAN_PROFILE, { provider })
  }

  const selectedService = SERVICE_CATALOG.find((s) => s.value === skillFilter)

  return (
    <AppShell>
      <PageHeader title="Find Artisan" />

      <div className="flex flex-col gap-4 pb-6">

        {/* Service combobox */}
        <div className="px-content">
          <ServiceSearch
            value={skillFilter}
            onSelect={(val) => setSkillFilter(val)}
            onClear={() => setSkillFilter(null)}
          />
        </div>

        {/* Popular service chips */}
        <div
          ref={chipsRef}
          className="flex gap-2 px-content overflow-x-auto scroll-smooth-x pb-1"
        >
          <button
            data-active={skillFilter === null}
            onClick={() => setSkillFilter(null)}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-bold border transition-all active:scale-95 ${skillFilter === null ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border hover:border-brand/40'}`}
          >
            All
          </button>
          {POPULAR_CHIPS.map((skill) => {
            const active = skillFilter === skill
            return (
              <button
                key={skill}
                data-active={active}
                onClick={() => setSkillFilter(active ? null : skill)}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-bold border transition-all active:scale-95 ${active ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border hover:border-brand/40'}`}
              >
                {skill}
              </button>
            )
          })}
        </div>

        {/* Location status banner */}
        <div className="px-content">
          {geoStatus === 'loading' && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface text-xs text-ink-3">
              <Loader2 size={14} className="animate-spin" />
              Detecting your location to sort closest artisans first...
            </div>
          )}
          {coords && (geoStatus === 'granted' || geoStatus === 'idle') && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-brand/5 text-xs text-brand font-semibold">
              <MapPin size={14} />
              Sorted by distance from your location
            </div>
          )}
          {(geoStatus === 'denied' || geoStatus === 'unsupported' || geoStatus === 'error') && !coords && (
            <button
              onClick={requestLocation}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface text-xs text-ink-2 hover:bg-border/40 transition-colors"
            >
              <span className="flex items-center gap-2">
                <MapPin size={14} />
                Enable location to see closest artisans first
              </span>
              <span className="font-bold text-brand">Enable</span>
            </button>
          )}
        </div>

        {/* Results */}
        <div className="px-content flex flex-col gap-3">
          {loading ? (
            <>
              <ArtisanCardSkeleton />
              <ArtisanCardSkeleton />
              <ArtisanCardSkeleton />
              <ArtisanCardSkeleton />
            </>
          ) : providers.length === 0 ? (
            <EmptyState
              icon={<SearchX size={28} strokeWidth={1.6} />}
              title="No artisans found"
              message={
                selectedService
                  ? `No verified ${selectedService.label}s available right now. Check back soon.`
                  : skillFilter
                    ? `No verified ${skillFilter}s available right now. Check back soon.`
                    : 'No verified artisans available yet. Check back soon.'
              }
              action={
                skillFilter
                  ? { label: 'Clear Filters', onClick: () => setSkillFilter(null) }
                  : undefined
              }
            />
          ) : (
            <>
              <p className="text-xs text-ink-4 font-semibold">
                {providers.length} verified {providers.length === 1 ? 'artisan' : 'artisans'} found
                {selectedService ? ` for ${selectedService.label}` : ''}
              </p>
              {providers.map((provider) => (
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
    </AppShell>
  )
}

export default Services
