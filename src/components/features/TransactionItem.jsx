import React from 'react'
import { CreditCard, Lock, Wallet as WalletIcon, BarChart3, Smartphone, Wifi, Lightbulb, Tv, Dice5, Landmark, Undo2, Gift, Banknote } from 'lucide-react'
import { formatNaira, formatRelativeTime } from '../../utils/format'
import { TRANSACTION_CATEGORIES } from '../../utils/constants'

const ICONS = {
  wallet_fund:    { Icon: CreditCard, bg: '#F0FDF4', color: '#2A5A27' },
  job_payment:    { Icon: Lock,       bg: '#EFF6FF', color: '#1D4ED8' },
  job_earnings:   { Icon: WalletIcon, bg: '#F0FDF4', color: '#2A5A27' },
  commission:     { Icon: BarChart3,  bg: '#FEF9EE', color: '#C89B3C' },
  airtime:        { Icon: Smartphone, bg: '#F5F3FF', color: '#6D28D9' },
  data:           { Icon: Wifi,       bg: '#EFF6FF', color: '#1D4ED8' },
  electricity:    { Icon: Lightbulb,  bg: '#FEF9EE', color: '#C89B3C' },
  cable:          { Icon: Tv,         bg: '#FFF1F2', color: '#BE123C' },
  betting:        { Icon: Dice5,      bg: '#FFF1F2', color: '#BE123C' },
  withdrawal:     { Icon: Landmark,   bg: '#FEF9EE', color: '#C89B3C' },
  refund:         { Icon: Undo2,      bg: '#F0FDF4', color: '#2A5A27' },
  referral_bonus: { Icon: Gift,       bg: '#FFF9EE', color: '#C89B3C' },
}

const DEFAULT_ICON = { Icon: Banknote, bg: '#F9FAFB', color: '#6B7280' }

const TransactionItem = ({ tx, onPress }) => {
  const icon    = ICONS[tx.category] || DEFAULT_ICON
  const isCredit = tx.type === 'credit'

  return (
    <button
      onClick={onPress}
      className="flex items-center gap-3 px-4 py-3 w-full text-left hover:bg-surface active:bg-surface transition-colors"
    >
      {/* Icon */}
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ background: icon.bg, color: icon.color }}
      >
        <icon.Icon size={18} strokeWidth={1.8} />
      </div>

      {/* Description + date */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-ink truncate">
          {tx.description || tx.category || 'Transaction'}
        </p>
        <p className="text-xs text-ink-3 mt-0.5">
          {tx.created_at ? formatRelativeTime(tx.created_at) : ''}
          {tx.status === 'pending' && (
            <span className="ml-2 text-amber font-semibold">Pending</span>
          )}
          {tx.status === 'failed' && (
            <span className="ml-2 text-danger font-semibold">Failed</span>
          )}
        </p>
      </div>

      {/* Amount */}
      <p
        className="text-sm font-bold flex-shrink-0"
        style={{ color: isCredit ? '#2A5A27' : '#111827' }}
      >
        {isCredit ? '+' : '-'}{formatNaira(tx.amount)}
      </p>
    </button>
  )
}

export default TransactionItem
