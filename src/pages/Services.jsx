import React, { useEffect, useRef } from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import ProviderCard from '../components/features/ProviderCard'
import EmptyState from '../components/ui/EmptyState'
import { ArtisanCardSkeleton } from '../components/ui/SkeletonLoader'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useProviders } from '../hooks/useProviders'
import { createJob } from '../firebase/db'
import { SERVICE_CATEGORIES } from '../utils/constants'
import toast from 'react-hot-toast'
import { SearchX } from 'lucide-react'

const IconSearch = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/>
    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
)

const IconX = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
)

const Services = () => {
  const { goView, VIEWS, viewParams }    = useApp()
  const { currentUser, userProfile }     = useAuth()
  const {
    providers, loading,
    searchTerm, setSearchTerm,
    skillFilter, setSkillFilter,
  } = useProviders(viewParams?.skill || null)

  const searchRef       = useRef(null)
  const chipsRef        = useRef(null)

  // Auto-focus search if coming from a specific skill
  useEffect(() => {
    if (viewParams?.skill) {
      // Scroll chips to active one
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

  return (
    <AppShell>
      <PageHeader title="Find Artisan" />

      <div className="flex flex-col gap-4 pb-6">

        {/* Search bar */}
        <div className="px-content">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-4 pointer-events-none">
              <IconSearch />
            </span>
            <input
              ref={searchRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, skill or state..."
              className="input-field pl-11 pr-10"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-4 hover:text-ink-2 transition-colors"
              >
                <IconX />
              </button>
            )}
          </div>
        </div>

        {/* Category chips - horizontally scrollable */}
        <div
          ref={chipsRef}
          className="flex gap-2 px-content overflow-x-auto scroll-smooth-x pb-1"
        >
          {SERVICE_CATEGORIES.map((cat) => {
            const active = skillFilter === cat.value
            return (
              <button
                key={cat.label}
                data-active={active}
                onClick={() => setSkillFilter(active ? null : cat.value)}
                className={`
                  flex-shrink-0 px-4 py-2 rounded-full text-sm font-bold
                  border transition-all active:scale-95
                  ${active
                    ? 'bg-brand text-white border-brand'
                    : 'bg-white text-ink-2 border-border hover:border-brand/40'
                  }
                `}
              >
                {cat.label}
              </button>
            )
          })}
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
                searchTerm
                  ? `No results for "${searchTerm}". Try a different name or skill.`
                  : skillFilter
                    ? `No verified ${skillFilter}s available right now. Check back soon.`
                    : 'No verified artisans available yet. Check back soon.'
              }
              action={
                (searchTerm || skillFilter)
                  ? { label: 'Clear Filters', onClick: () => { setSearchTerm(''); setSkillFilter(null) } }
                  : undefined
              }
            />
          ) : (
            <>
              <p className="text-xs text-ink-4 font-semibold">
                {providers.length} verified {providers.length === 1 ? 'artisan' : 'artisans'} found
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
