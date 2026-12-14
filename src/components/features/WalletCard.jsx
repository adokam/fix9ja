import React, { useState } from 'react'
import { Wallet, ChevronRight, Plus, ArrowUp } from 'lucide-react'
import { formatNaira } from '../../utils/format'

/**
 * WalletCard shows the wallet balance.
 * The wallet is not ready yet, so comingLater stays true for now.
 * It keeps the balance honest and turns fund or withdraw off.
 * compact gives a slim strip for the home screens.
 * onPress opens the wallet screen from the strip.
 */
const WalletCard = ({
  balance = 0,
  onFund,
  onWithdraw,
  onPress,
  showWithdraw = false,
  compact = false,
  comingLater = false,
}) => {
  const [hidden, setHidden] = useState(false)
  const shownBalance = hidden ? '₦ ****' : formatNaira(balance)

  if (compact) {
    return (
      <button
        type="button"
        onClick={onPress || onFund}
        className="card w-full p-4 flex items-center gap-3 text-left active:scale-[0.99] transition-transform"
      >
        <span className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-white" style={{ background: '#0A192F' }}>
          <Wallet size={18} strokeWidth={1.8} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-bold text-ink">Wallet</span>
          <span className="block text-xs text-ink-3 mt-0.5">
            {comingLater ? 'Comes in a later step. No money can move yet.' : 'Tap to open your wallet'}
          </span>
        </span>
        <span className="text-sm font-bold text-ink-3 flex-shrink-0">{shownBalance}</span>
        <span className="text-ink-4 flex-shrink-0"><ChevronRight size={16} /></span>
      </button>
    )
  }

  return (
    <div
      className="rounded-md p-5 text-white"
      style={{
        background: 'linear-gradient(135deg, #0A192F 0%, #1a3a5c 100%)',
        boxShadow: '0 8px 24px rgba(10,25,47,0.3)',
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-white/60 uppercase tracking-wider">
          Wallet Balance
        </p>
        {comingLater && (
          <span className="text-2xs font-bold px-2 py-1 rounded-full" style={{ background: '#F5A623', color: '#0A192F' }}>
            Coming later
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => setHidden((h) => !h)}
        className="font-bold text-white mb-1 text-left"
        style={{ fontSize: '2rem', letterSpacing: '-0.02em' }}
        aria-label="Show or hide balance"
      >
        {shownBalance}
      </button>

      {comingLater && (
        <p className="text-xs text-white/60 mb-4">
          The wallet is not open yet. This balance cannot be spent or withdrawn.
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={comingLater ? undefined : onFund}
          disabled={comingLater}
          className="flex-1 flex items-center justify-center gap-1.5 bg-white/15 rounded-full py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          <Plus size={16} strokeWidth={2.5} />
          {comingLater ? 'Fund Wallet Later' : 'Fund Wallet'}
        </button>

        {showWithdraw && (
          <button
            type="button"
            onClick={comingLater ? undefined : onWithdraw}
            disabled={comingLater}
            className="flex-1 flex items-center justify-center gap-1.5 bg-white/15 rounded-full py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            <ArrowUp size={16} strokeWidth={2.5} />
            {comingLater ? 'Withdraw Later' : 'Withdraw'}
          </button>
        )}
      </div>
    </div>
  )
}

export default WalletCard
