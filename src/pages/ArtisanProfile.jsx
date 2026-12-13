import React from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Avatar from '../components/ui/Avatar'
import Badge from '../components/ui/Badge'
import { JobStatusBadge } from '../components/ui/Badge'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { COMING_NEXT_MESSAGE } from '../lib/comingNext'
import { formatDate, formatNaira } from '../utils/format'
import toast from 'react-hot-toast'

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

  const provider    = viewParams?.provider
  const jobs        = []

  if (!provider) {
    return (
      <AppShell>
        <PageHeader title="Artisan Profile" onBack={() => goView(VIEWS.SERVICES)} />
        <div className="flex items-center justify-center py-20">
          <p className="text-sm text-ink-3">Provider not found.</p>
        </div>
      </AppShell>
    )
  }

  const isVerified  = provider.kycStatus === 'verified'
  const rating      = provider.rating       || 0
  const reviewCount = provider.reviewCount  || 0
  const jobsDone    = provider.jobsCompleted|| 0

  const handleBook = async () => {
    if (!currentUser || !userProfile) {
      toast.error('Please sign in first.')
      goView(VIEWS.AUTH, { tab: 'signin' })
      return
    }
    toast.error(COMING_NEXT_MESSAGE)
  }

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
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-ink">{provider.fullName}</h1>
            {isVerified && <Badge variant="success" size="sm" dot>Verified</Badge>}
          </div>
          <p className="text-sm text-ink-3 mb-3">
            {provider.skill} {provider.state ? `· ${provider.state}` : ''}
          </p>
          <StarRating rating={rating} count={reviewCount} size="lg" />
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Jobs Done', value: jobsDone },
            { label: 'Rating',    value: rating > 0 ? rating.toFixed(1) : '0.0' },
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
                <p className="text-sm font-semibold text-ink">{provider.serviceArea ? `${provider.serviceArea}, ${provider.state || ''}` : provider.state || 'Not specified'}</p>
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
                  Shared after booking
                </p>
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
        {provider.bio && (
          <div className="card p-4">
            <p className="text-sm font-bold text-ink mb-2">About</p>
            <p className="text-sm text-ink-2 leading-relaxed">{provider.bio}</p>
          </div>
        )}

        {/* Job history */}
        <div className="card p-4">
          <p className="text-sm font-bold text-ink mb-3">Recent Jobs</p>
          {jobs.length === 0 ? (
            <p className="text-sm text-ink-3 text-center py-4">Job history comes in a later step.</p>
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
          className="btn-primary w-full py-4 text-base"
        >
          Book {provider.fullName?.split(' ')[0]}
        </button>
      </div>

    </AppShell>
  )
}

export default ArtisanProfile
