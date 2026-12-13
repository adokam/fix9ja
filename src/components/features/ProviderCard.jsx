import React from 'react'
import Avatar from '../ui/Avatar'
import Badge from '../ui/Badge'
import { formatDistance } from '../../utils/distance'
import { MapPin } from 'lucide-react'

const IconStar = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="#F5A623" stroke="#F5A623" strokeWidth="1">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
)

const IconChevron = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
)

/**
 * ProviderCard
 *
 * Displays a single approved artisan in a list.
 * The top part of the card opens the profile when tapped.
 *
 * Props:
 *   provider      - approved provider from the Supabase public view
 *   onViewProfile - called when the card or View Profile is tapped
 *   onBook        - called when Book is tapped
 */
const ProviderCard = ({ provider, onViewProfile, onBook }) => {
  const rating        = provider.rating       || 0
  const reviewCount   = provider.reviewCount  || 0
  const jobsDone      = provider.jobsCompleted || 0
  const isVerified    = provider.kycStatus    === 'verified'
  const distanceLabel = formatDistance(provider.distanceKm)
  const extraSkills   = (provider.skills || []).filter((s) => s && s !== provider.skill)
  const areaLabel     = provider.serviceArea
    ? (provider.state ? `${provider.serviceArea}, ${provider.state}` : provider.serviceArea)
    : provider.state

  return (
    <div className="card p-4 hover:shadow-md transition-shadow">
      <button
        type="button"
        onClick={onViewProfile}
        className="w-full text-left flex items-start gap-3 mb-3"
        aria-label={`View profile of ${provider.fullName || 'artisan'}`}
      >
        <Avatar
          name={provider.fullName}
          src={provider.avatarUrl}
          size="lg"
          ring={isVerified}
        />

        <span className="flex-1 min-w-0 block">
          <span className="flex items-center gap-1.5 mb-0.5 flex-wrap">
            <span className="text-base font-bold text-ink truncate">{provider.fullName}</span>
            {isVerified ? (
              <Badge variant="success" size="sm" dot>Verified</Badge>
            ) : (
              <Badge variant="success" size="sm" dot>Approved</Badge>
            )}
          </span>

          <span className="block text-sm text-ink-3 mb-0.5">
            {provider.skill || 'Artisan'}{areaLabel ? ` · ${areaLabel}` : ''}
          </span>

          <span className="flex items-center gap-3 flex-wrap">
            {reviewCount > 0 ? (
              <span className="flex items-center gap-1">
                <IconStar />
                <span className="text-xs font-bold text-ink">
                  {rating > 0 ? rating.toFixed(1) : '0.0'}
                </span>
                <span className="text-xs text-ink-4">
                  ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              </span>
            ) : (
              <span className="text-xs font-semibold text-brand">New on Fix9ja</span>
            )}
            {jobsDone > 0 && (
              <span className="text-xs text-ink-4">
                {jobsDone} {jobsDone === 1 ? 'job' : 'jobs'} done
              </span>
            )}
            {distanceLabel && (
              <span className="text-xs text-brand font-semibold flex items-center gap-0.5">
                <MapPin size={12} strokeWidth={2} />
                {distanceLabel}
              </span>
            )}
          </span>

          {extraSkills.length > 0 && (
            <span className="flex flex-wrap gap-1.5 mt-2">
              {extraSkills.slice(0, 3).map((skill) => (
                <span key={skill} className="text-2xs font-semibold text-ink-2 bg-surface border border-border rounded-full px-2 py-0.5">
                  {skill}
                </span>
              ))}
            </span>
          )}
        </span>
      </button>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onViewProfile}
          className="flex-1 flex items-center justify-center gap-1 border border-border rounded-full py-2 min-h-[44px] text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all"
        >
          View Profile
          <IconChevron />
        </button>
        <button
          type="button"
          onClick={onBook}
          className="flex-1 btn-primary py-2 min-h-[44px] text-sm"
        >
          Book
        </button>
      </div>
    </div>
  )
}

export default ProviderCard
