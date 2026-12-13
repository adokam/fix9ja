import React, { useEffect, useState } from 'react'
import { getInitials } from '../../utils/format'

/**
 * Avatar - user photo with initials fallback.
 *
 * Props:
 *   src       - image URL
 *   name      - full name (used for initials fallback)
 *   size      - 'xs' | 'sm' | 'md' | 'lg' | 'xl'
 *   online    - show green online indicator dot
 *   ring      - show brand colored ring
 *   className - extra classes
 */

const sizes = {
  xs: { outer: 'w-6 h-6',   text: 'text-2xs', dot: 'w-1.5 h-1.5' },
  sm: { outer: 'w-8 h-8',   text: 'text-xs',  dot: 'w-2 h-2'     },
  md: { outer: 'w-10 h-10', text: 'text-sm',  dot: 'w-2.5 h-2.5' },
  lg: { outer: 'w-14 h-14', text: 'text-base',dot: 'w-3 h-3'     },
  xl: { outer: 'w-20 h-20', text: 'text-xl',  dot: 'w-3.5 h-3.5' },
}

// Deterministic color from name string
const AVATAR_COLORS = [
  { bg: '#EEF6EE', text: '#2A5A27' },
  { bg: '#FEF9EE', text: '#C89B3C' },
  { bg: '#EFF6FF', text: '#1D4ED8' },
  { bg: '#FFF1F2', text: '#BE123C' },
  { bg: '#F5F3FF', text: '#6D28D9' },
  { bg: '#ECFEFF', text: '#0E7490' },
]

const getColor = (name) => {
  if (!name) return AVATAR_COLORS[0]
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

const Avatar = ({
  src,
  name,
  size      = 'md',
  online    = false,
  ring      = false,
  className = '',
}) => {
  const s      = sizes[size] || sizes.md
  const color  = getColor(name)
  const initials = getInitials(name)
  // A failed image falls back to initials for that address only.
  // A new address gets a fresh try, so one bad load cannot hide
  // a photo uploaded later in the same session.
  const [failedSrc, setFailedSrc] = useState(null)
  useEffect(() => { setFailedSrc(null) }, [src])
  const showPhoto = Boolean(src) && failedSrc !== src

  return (
    <div className={`relative inline-flex flex-shrink-0 ${className}`}>
      <div
        className={`
          ${s.outer} rounded-full overflow-hidden flex items-center justify-center
          ${ring ? 'ring-2 ring-brand ring-offset-1' : ''}
        `}
        style={!showPhoto ? { background: color.bg } : {}}
      >
        {showPhoto ? (
          <img
            key={src}
            src={src}
            alt={name || 'User'}
            className="w-full h-full object-cover"
            onError={() => setFailedSrc(src)}
          />
        ) : (
          <span
            className={`font-bold select-none ${s.text}`}
            style={{ color: color.text }}
          >
            {initials}
          </span>
        )}
      </div>

      {/* Online dot */}
      {online && (
        <span
          className={`absolute bottom-0 right-0 ${s.dot} rounded-full border-2 border-white`}
          style={{ background: '#22C55E' }}
        />
      )}
    </div>
  )
}

export default Avatar
