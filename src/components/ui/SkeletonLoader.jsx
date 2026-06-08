import React from 'react'

/**
 * Skeleton - a single shimmer placeholder block.
 *
 * Props:
 *   width     - CSS width string (default: '100%')
 *   height    - CSS height string (default: '16px')
 *   rounded   - 'sm' | 'md' | 'full'
 *   className - extra classes
 */
export const Skeleton = ({
  width     = '100%',
  height    = '16px',
  rounded   = 'md',
  className = '',
}) => {
  const r = rounded === 'full' ? '9999px' : rounded === 'md' ? '8px' : '4px'
  return (
    <div
      className={`skeleton ${className}`}
      style={{ width, height, borderRadius: r }}
    />
  )
}

/**
 * ArtisanCardSkeleton - shimmer for artisan/provider cards
 */
export const ArtisanCardSkeleton = () => (
  <div className="card p-4 flex items-start gap-3">
    <Skeleton width="48px" height="48px" rounded="full" className="flex-shrink-0" />
    <div className="flex-1 flex flex-col gap-2">
      <Skeleton width="60%" height="14px" />
      <Skeleton width="40%" height="12px" />
      <Skeleton width="80%" height="12px" />
    </div>
  </div>
)

/**
 * JobCardSkeleton - shimmer for job/booking cards
 */
export const JobCardSkeleton = () => (
  <div className="card p-4 flex flex-col gap-3">
    <div className="flex items-center justify-between">
      <Skeleton width="50%" height="14px" />
      <Skeleton width="20%" height="20px" rounded="full" />
    </div>
    <Skeleton width="70%" height="12px" />
    <Skeleton width="40%" height="12px" />
  </div>
)

/**
 * TransactionSkeleton - shimmer for transaction list items
 */
export const TransactionSkeleton = () => (
  <div className="flex items-center gap-3 py-3 px-4">
    <Skeleton width="36px" height="36px" rounded="full" className="flex-shrink-0" />
    <div className="flex-1 flex flex-col gap-1.5">
      <Skeleton width="55%" height="13px" />
      <Skeleton width="35%" height="11px" />
    </div>
    <Skeleton width="60px" height="13px" />
  </div>
)

/**
 * ProfileSkeleton - shimmer for the account/profile header
 */
export const ProfileSkeleton = () => (
  <div className="flex flex-col items-center gap-3 py-6">
    <Skeleton width="72px" height="72px" rounded="full" />
    <div className="flex flex-col items-center gap-1.5">
      <Skeleton width="140px" height="16px" />
      <Skeleton width="100px" height="12px" />
    </div>
  </div>
)

/**
 * NotificationSkeleton - shimmer for notification list items
 */
export const NotificationSkeleton = () => (
  <div className="flex items-start gap-3 p-4">
    <Skeleton width="32px" height="32px" rounded="full" className="flex-shrink-0 mt-0.5" />
    <div className="flex-1 flex flex-col gap-1.5">
      <Skeleton width="75%" height="13px" />
      <Skeleton width="50%" height="11px" />
    </div>
  </div>
)

/**
 * ListSkeleton - renders N skeleton items of a given type
 */
const ListSkeleton = ({ count = 4, type = 'artisan' }) => {
  const map = {
    artisan:      ArtisanCardSkeleton,
    job:          JobCardSkeleton,
    transaction:  TransactionSkeleton,
    notification: NotificationSkeleton,
  }
  const Item = map[type] || ArtisanCardSkeleton

  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }).map((_, i) => (
        <Item key={i} />
      ))}
    </div>
  )
}

export default ListSkeleton
