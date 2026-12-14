import React from 'react'
import { Calendar, MapPin } from 'lucide-react'
import Avatar from '../ui/Avatar'
import { JobStatusBadge } from '../ui/Badge'
import JobPhotos from './JobPhotos'
import { formatDate, formatNaira, formatRelativeTime } from '../../utils/format'
import { JOB_STATUS } from '../../utils/constants'

export const formatJobWhen = (job) => {
  if (!job?.scheduledDate) return ''
  const date = formatDate(`${job.scheduledDate}T00:00:00`)
  const time = job.scheduledTime ? job.scheduledTime.slice(0, 5) : ''
  return time ? `${date} at ${time}` : date
}

// One job card shared by bookings, artisan jobs plus chat summary.
// viewAs decides which person name shows on the card.
const JobCard = ({ job, viewAs = 'homeowner', children, showPhotos = true }) => {
  const personName = viewAs === 'artisan' ? job.homeownerName : job.artisanName
  const personPhoto = viewAs === 'artisan' ? job.homeownerPhotoURL : job.artisanPhotoURL
  const place = [job.area, job.state].filter(Boolean).join(', ')

  return (
    <div className="card p-4 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <Avatar name={personName} src={personPhoto} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold text-ink truncate">{job.skill || 'Service Request'}</p>
            <JobStatusBadge status={job.status} />
          </div>
          <p className="text-xs text-ink-3 mt-0.5 truncate">
            {personName || (viewAs === 'artisan' ? 'Homeowner' : 'Artisan')}
            {job.createdAt ? ` · ${formatRelativeTime(job.createdAt)}` : ''}
          </p>
        </div>
      </div>

      {job.description && (
        <p className="text-sm text-ink-2 leading-relaxed">{job.description}</p>
      )}

      <div className="flex flex-col gap-1.5 text-xs text-ink-3">
        {job.scheduledDate && (
          <span className="flex items-center gap-1.5">
            <Calendar size={14} className="flex-shrink-0" />
            {formatJobWhen(job)}
          </span>
        )}
        {(job.address || place) && (
          <span className="flex items-center gap-1.5">
            <MapPin size={14} className="flex-shrink-0" />
            {[job.address, place].filter(Boolean).join(', ')}
          </span>
        )}
      </div>

      {showPhotos && <JobPhotos photoPaths={job.photoPaths} />}

      {job.expectedBudget !== null && job.expectedBudget !== undefined && job.status === JOB_STATUS.PENDING_QUOTE && (
        <p className="text-xs text-ink-3">
          Expected budget: <span className="font-bold text-ink">{formatNaira(job.expectedBudget)}</span>
          {' '}This only guides the quote.
        </p>
      )}

      {job.quoteAmount !== null && job.quoteAmount !== undefined && (
        <div
          className="rounded-md p-3 flex items-start justify-between gap-3"
          style={{ background: '#F0FDF4', border: '1px solid #bbf7d0' }}
        >
          <div>
            <p className="text-xs text-brand font-semibold">
              {job.status === JOB_STATUS.ACCEPTED_AWAITING_PAYMENT ? 'Agreed quote' : 'Quote'}
            </p>
            <p className="text-base font-bold text-brand">{formatNaira(job.quoteAmount)}</p>
          </div>
          {job.quoteNote && (
            <p className="text-xs text-ink-3 text-right max-w-[55%] leading-relaxed">{job.quoteNote}</p>
          )}
        </div>
      )}

      {job.status === JOB_STATUS.ACCEPTED_AWAITING_PAYMENT && (
        <p className="text-xs font-semibold text-ink-2 bg-surface border border-border rounded-md p-3 leading-relaxed">
          {viewAs === 'artisan'
            ? 'Quote accepted. Waiting for the homeowner to pay into escrow. Do not start work yet.'
            : 'Quote accepted. Open the chat to pay into escrow. Work starts after payment is locked inside Fix9ja.'}
        </p>
      )}

      {job.status === JOB_STATUS.DONE_REQUESTED && (
        <p className="text-xs font-semibold text-ink-2 bg-surface border border-border rounded-md p-3 leading-relaxed">
          {viewAs === 'artisan'
            ? 'You marked this work done. Waiting for the homeowner to confirm.'
            : 'The artisan says the work is done. Open the chat to confirm or open a dispute within 48 hours.'}
        </p>
      )}

      {job.status === JOB_STATUS.DISPUTED && (
        <p className="text-xs font-semibold text-ink-2 bg-surface border border-border rounded-md p-3 leading-relaxed">
          This job is under review. Open the chat to see the dispute details.
        </p>
      )}

      {job.cancelReason && [JOB_STATUS.CANCELLED, JOB_STATUS.REJECTED_BY_ARTISAN].includes(job.status) && (
        <p className="text-xs text-ink-3">Reason: {job.cancelReason}</p>
      )}

      {children}
    </div>
  )
}

export default JobCard
