import React from 'react'
import { Clock, Inbox, Plus, ArrowUp } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import WalletCard from '../components/features/WalletCard'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useWallet } from '../hooks/useWallet'

// The wallet comes in a later step with identity checks.
// This screen stays honest. No funding. No withdrawal. No fake history.
const Wallet = () => {
  const { isArtisan } = useAuth()
  const { goView, VIEWS } = useApp()
  const { balance } = useWallet()

  const coming = [
    'Fund your wallet by bank transfer',
    'Pay an artisan for a finished job',
    isArtisan ? 'Withdraw your earnings to your bank' : 'Pay bills from one balance',
    'See every payment in one history',
  ]

  return (
    <AppShell>
      <PageHeader title="Wallet" />

      <div className="px-content pt-5 pb-8 flex flex-col gap-5">
        <WalletCard balance={balance} showWithdraw={isArtisan} comingLater />

        <div className="card p-5">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-full bg-surface flex items-center justify-center flex-shrink-0 text-ink-3">
              <Clock size={20} strokeWidth={1.6} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-ink">Wallet opens in the next step</h2>
              <p className="text-xs text-ink-3 mt-1 leading-relaxed">
                Identity checks open with the wallet. Nothing is needed from you now.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 mt-4">
            {coming.map((line) => (
              <div key={line} className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5" style={{ background: '#2A5A27' }} />
                <p className="text-sm text-ink-2">{line}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-2 mt-5">
            <button type="button" disabled className="flex-1 btn-primary py-2.5 text-sm opacity-50 flex items-center justify-center gap-1.5">
              <Plus size={15} strokeWidth={2.5} /> Fund Later
            </button>
            {isArtisan && (
              <button type="button" disabled className="flex-1 btn-outline py-2.5 text-sm opacity-50 flex items-center justify-center gap-1.5">
                <ArrowUp size={15} strokeWidth={2.5} /> Withdraw Later
              </button>
            )}
          </div>
        </div>

        <section>
          <h3 className="section-title">Transaction History</h3>
          <div className="card">
            <EmptyState
              icon={<Inbox size={24} strokeWidth={1.6} />}
              title="No transactions yet"
              message="Your wallet history will appear here after the wallet opens."
              compact
            />
          </div>
        </section>

        <button onClick={() => goView(VIEWS.SERVICES)} className="btn-outline w-full py-3">
          Find an Artisan
        </button>
      </div>
    </AppShell>
  )
}

export default Wallet
