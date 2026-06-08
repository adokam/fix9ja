import React, { useState } from 'react'
import { formatNaira } from '../../utils/format'

const IconEye = ({ off }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </>
    )}
  </svg>
)

const IconPlus = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="12" y1="5" x2="12" y2="19"/>
    <line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
)

const IconArrowUp = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="19" x2="12" y2="5"/>
    <polyline points="5 12 12 5 19 12"/>
  </svg>
)

/**
 * WalletCard - balance card used on Home and Wallet screens.
 *
 * Props:
 *   balance       - number
 *   onFund        - called when Fund button is pressed
 *   onWithdraw    - called when Withdraw button is pressed (artisan only)
 *   showWithdraw  - show the withdraw button
 *   compact       - smaller version for Home screen
 */
const WalletCard = ({
  balance      = 0,
  onFund,
  onWithdraw,
  showWithdraw = false,
  compact      = false,
}) => {
  const [hidden, setHidden] = useState(false)

  return (
    <div
      className="rounded-md p-5 text-white"
      style={{
        background: 'linear-gradient(135deg, #0A192F 0%, #1a3a5c 100%)',
        boxShadow: '0 8px 24px rgba(10,25,47,0.3)',
      }}
    >
      {/* Label + hide toggle */}
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-white/60 uppercase tracking-wider">
          Wallet Balance
        </p>
        <button
          onClick={() => setHidden((h) => !h)}
          className="text-white/50 hover:text-white/80 transition-colors"
        >
          <IconEye off={hidden} />
        </button>
      </div>

      {/* Balance */}
      <p
        className="font-bold text-white mb-4"
        style={{ fontSize: compact ? '1.6rem' : '2rem', letterSpacing: '-0.02em' }}
      >
        {hidden ? 'N ****' : formatNaira(balance)}
      </p>

      {/* Action buttons */}
      <div className="flex gap-2">
        <button
          onClick={onFund}
          className="flex-1 flex items-center justify-center gap-1.5 bg-white/15 hover:bg-white/25 active:scale-95 transition-all rounded-full py-2 text-sm font-bold text-white"
        >
          <IconPlus />
          Fund Wallet
        </button>

        {showWithdraw && (
          <button
            onClick={onWithdraw}
            className="flex-1 flex items-center justify-center gap-1.5 bg-white/15 hover:bg-white/25 active:scale-95 transition-all rounded-full py-2 text-sm font-bold text-white"
          >
            <IconArrowUp />
            Withdraw
          </button>
        )}
      </div>
    </div>
  )
}

export default WalletCard
