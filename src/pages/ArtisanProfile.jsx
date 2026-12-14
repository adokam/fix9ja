import React, { useEffect, useState } from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Avatar from '../components/ui/Avatar'
import Badge from '../components/ui/Badge'
import { JobStatusBadge } from '../components/ui/Badge'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { formatDate, formatNaira } from '../utils/format'
import toast from 'react-hot-toast'
import BookingModal from '../components/features/BookingModal'
import SafetyActions from '../components/features/SafetyActions'
import { fetchApprovedProviderById } from '../supabase/profiles'

// =============================================
// ICONS
// =============================================
const IconStar = ({ filled = true }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? '#F5A623' : 'none'} stroke="#F5A623" strokeWidth="1.5">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
)

const IconMapPin = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
    <circle cx="12" cy="10" r="3"/>
  </svg>
)

const IconBriefcase = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
  </svg>
)

const IconCalendar = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
    <line x1="16" y1="2" x2="16" y2="6"/>
    <line x1="8" y1="2" x2="8" y2="6"/>
    <line x1="3" y1="10" x2="21" y2="10"/>
  </svg>
)

const IconLock = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
)

// =============================================
// STAR RATING DISPLAY
// =============================================
const StarRating = ({ rating = 0, count = 0, size = 'md' }) => {
  const stars = Math.round(rating)
  const iconSize = size === 'lg' ? 20 : 16

  if (count === 0) {
    return <p className="text-sm font-semibold text-brand">New on Fix9ja. No reviews yet.</p>
  }

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1,2,3,4,5].map((i) => (
          <svg
            key={i}
            width={iconSize}
            height={iconSize}
            viewBox="0 0 24 24"
            fill={i <= stars ? '#F5A623' : 'none'}
            stroke="#F5A623"
            strokeWidth="1.5"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
        ))}
      </div>
      <span className={`font-bold text-ink ${size === 'lg' ? 'text-base' : 'text-sm'}`}>
        {rating > 0 ? rating.toFixed(1) : '0.0'}
      </span>
      <span className="text-sm text-ink-3">({count} {count === 1 ? 'review' : 'reviews'})</span>
    </div>
  )
}

// =============================================
// ARTISAN PROFILE PAGE
// =============================================
const ArtisanProfile = () => {
  const { goView, VIEWS, viewParams } = useApp()
  const { currentUser, userProfile }  = useAuth()

  const [loadedProvider, setLoadedProvider] = useState(null)
  const [loadingProvider, setLoadingProvider] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)
  const provider = viewParams?.provider || loadedProvider
  const jobs = []

  // A shared link or a refresh carries only the id. Load the profile.
  useEffect(() => {
    if (viewParams?.provider || !viewParams?.providerId) return
    let alive = true
    setLoadingProvider(true)
    fetchApprovedProviderById(viewParams.providerId)
      .then((row) => { if (alive) setLoadedProvider(row) })
      .catch(() => { if (alive) setLoadedProvider(null) })
      .finally(() => { if (alive) setLoadingProvider(false) })
    return () => { alive = false }
  }, [viewParams?.provider, viewParams?.providerId])

  if (!provider) {
    return (
      <AppShell>
        <PageHeader title="Artisan Profile" onBack={() => goView(VIEWS.SERVICES)} />
        <div className="flex flex-col items-center text-center px-content py-20">
          <p className="text-base font-bold text-ink mb-1">{loadingProvider ? 'Loading artisan profile' : 'Artisan not found'}</p>
          <p className="text-sm text-ink-3 mb-5">{loadingProvider ? 'Please wait a moment.' : 'This profile could not be loaded. Browse approved artisans instead.'}</p>
          <button onClick={() => goView(VIEWS.SERVICES)} className="btn-primary px-6 min-h-[44px]">
            Browse Artisans
          </button>
        </div>
      </AppShell>
    )
  }

  const isVerified  = provider.kycStatus === 'verified'
  const rating      = provider.rating       || 0
  const reviewCount = provider.reviewCount  || 0
  const jobsDone    = provider.jobsCompleted|| 0

  const handleBook = () => {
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
    setBookingOpen(true)
  }

  const extraSkills = (provider.skills || []).filter((skill) => skill && skill !== provider.skill)
  const areaLabel = provider.serviceArea
    ? (provider.state ? `${provider.serviceArea}, ${provider.state}` : provider.serviceArea)
    : (provider.state || 'Not specified')

  return (
    <AppShell>
      <PageHeader
        title="Artisan Profile"
        onBack={() => goView(VIEWS.SERVICES)}
        backView={VIEWS.SERVICES}
      />

      <div className="flex flex-col gap-4 px-content pb-28">

        {/* Hero section */}
        <div className="flex flex-col items-center text-center pt-4 pb-2">
          <Avatar
            name={provider.fullName}
            src={provider.avatarUrl}
            size="xl"
            ring={isVerified}
            className="mb-3"
          />
          <div className="flex items-center justify-center gap-2 mb-1 flex-wrap">
            <h1 className="text-xl font-bold text-ink">{provider.fullName}</h1>
            {isVerified ? (
              <Badge variant="success" size="sm" dot>Verified</Badge>
            ) : (
              <Badge variant="success" size="sm" dot>Approved</Badge>
            )}
          </div>
          <p className="text-sm text-ink-3 mb-3">
            {provider.skill || 'Artisan'}{provider.state ? ` · ${provider.state}` : ''}
          </p>
          <StarRating rating={rating} count={reviewCount} size="lg" />
          {extraSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 justify-center mt-3">
              {extraSkills.map((skill) => (
                <span key={skill} className="text-xs font-semibold text-ink-2 bg-white border border-border rounded-full px-2.5 py-1">
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Jobs Done', value: jobsDone },
            { label: 'Rating',    value: reviewCount > 0 && rating > 0 ? rating.toFixed(1) : 'New' },
            { label: 'Reviews',   value: reviewCount },
          ].map((s) => (
            <div key={s.label} className="card p-3 flex flex-col items-center gap-0.5">
              <p className="text-lg font-bold text-ink">{s.value}</p>
              <p className="text-xs text-ink-3">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Credentials card */}
        <div className="card p-4">
          <p className="text-sm font-bold text-ink mb-3">Credentials</p>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <span className="text-ink-3 flex-shrink-0"><IconMapPin /></span>
              <div>
                <p className="text-xs text-ink-4">Service Area</p>
                <p className="text-sm font-semibold text-ink">{areaLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-ink-3 flex-shrink-0"><IconBriefcase /></span>
              <div>
                <p className="text-xs text-ink-4">Skill</p>
                <p className="text-sm font-semibold text-ink">{provider.skill || 'Not specified'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-ink-3 flex-shrink-0"><IconLock /></span>
              <div>
                <p className="text-xs text-ink-4">Phone Number</p>
                <p className="text-sm font-semibold text-ink-3 flex items-center gap-1">
                  <IconLock />
                  Shared after a confirmed booking
                </p>
                <p className="text-xs text-ink-4 mt-0.5">Keep all talk inside Fix9ja chat.</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-ink-3 flex-shrink-0"><IconCalendar /></span>
              <div>
                <p className="text-xs text-ink-4">Member Since</p>
                <p className="text-sm font-semibold text-ink">
                  {provider.createdAt ? formatDate(provider.createdAt) : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* About */}
        <div className="card p-4">
          <p className="text-sm font-bold text-ink mb-2">About</p>
          {provider.bio ? (
            <p className="text-sm text-ink-2 leading-relaxed">{provider.bio}</p>
          ) : (
            <p className="text-sm text-ink-3">No bio added yet.</p>
          )}
        </div>

        <SafetyActions
          currentUserId={currentUser?.id || null}
          targetId={provider.id}
          targetName={provider.fullName}
          onRequireSignIn={() => goView(VIEWS.AUTH, {
            tab: 'signin',
            reason: 'Sign in to report or block a user.',
          })}
        />

        {/* Job history */}
        <div className="card p-4">
          <p className="text-sm font-bold text-ink mb-3">Recent Jobs</p>
          {jobs.length === 0 ? (
            <p className="text-sm text-ink-3 text-center py-4">No completed jobs on Fix9ja yet.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-start justify-between gap-2 py-2 border-b border-border last:border-0"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{job.skill || 'Service'}</p>
                    {job.createdAt && (
                      <p className="text-xs text-ink-4">{formatDate(job.createdAt)}</p>
                    )}
                  </div>
                  <JobStatusBadge status={job.status} />
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Sticky bottom CTA */}
      <div
        className="fixed bottom-0 left-0 right-0 max-w-[480px] mx-auto px-content pb-safe bg-white border-t border-border"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)', paddingTop: '12px' }}
      >
        <button
          onClick={handleBook}
          className="btn-primary w-full py-4 min-h-[52px] text-base"
        >
          Book {provider.fullName?.split(' ')[0]}
        </button>
        <p className="text-xs text-ink-3 text-center mt-2">
          {currentUser && userProfile && provider.id === currentUser.id
            ? 'This is your artisan profile. Homeowners book you from here.'
            : 'Send a booking request. The artisan quotes after seeing your job.'}
        </p>
      </div>

      <BookingModal
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        provider={provider}
      />
    </AppShell>
  )
}

export default ArtisanProfile
