import React from 'react'
import { COMING_NEXT_MESSAGE } from '../../lib/comingNext'

// Small plain banner for screens whose data layer comes in a later step.
const ComingNext = ({ title = 'Coming in the next step' }) => (
  <div
    className="mx-content mt-4 rounded-sm p-3"
    style={{ background: '#FEF9EE', border: '1px solid #F5A62340' }}
  >
    <p className="text-xs font-bold text-ink">{title}</p>
    <p className="text-xs text-ink-3 mt-0.5">{COMING_NEXT_MESSAGE}</p>
  </div>
)

export default ComingNext
