import React from 'react'

// Small red badge with a white number. Hidden at zero. Caps at 99+.
const CountBadge = ({ count, className = '' }) => {
  if (!count || count < 1) return null
  return (
    <span
      aria-label={`${count} unread`}
      className={`min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full text-white font-bold ${className}`}
      style={{ fontSize: '0.6rem', background: '#EF4444' }}
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}

export default CountBadge
