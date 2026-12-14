import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Gift, Inbox, Landmark, Lock } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import Spinner from '../components/ui/Spinner'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { formatDate, formatNaira } from '../utils/format'
import { NIGERIAN_BANKS } from '../utils/banks'
import {
  fetchMyWallet, fetchPayoutAccount, savePayoutAccount,
} from '../supabase/wallet'

// Real wallet from the ledger. Balances come from saved rows only.
// Zero shows as zero. Nothing here fakes money movement.

const LEDGER_LABELS = {
  escrow_hold: 'Escrow payment held',
  escrow_release: 'Job earnings released',
  refund: 'Escrow refund',
  commission: 'Fix9ja commission',
  referral_bonus: 'Referral bonus',
  payout: 'Payout to bank',
  tip: 'Tip',
}

const CREDIT_TYPES = ['escrow_release', 'refund', 'referral_bonus', 'tip']

const statusLabel = (status) => ({
  pending: 'Pending',
  locked: 'Locked',
  completed: 'Completed',
  failed: 'Failed',
}[status] || status)

const BalanceRow = ({ icon, label, value, note }) => (
  <div className="card p-4 flex items-start gap-3">
    <span className="w-10 h-10 rounded-full bg-surface flex items-center justify-center flex-shrink-0 text-ink-3">
      {icon}
    </span>
    <div className="flex-1 min-w-0">
      <p className="text-xs text-ink-3">{label}</p>
      <p className="text-base font-bold text-ink">{formatNaira(value)}</p>
      {note && <p className="text-xs text-ink-3 mt-0.5 leading-relaxed">{note}</p>}
    </div>
  </div>
)

const Wallet = () => {
  const { currentUser } = useAuth()
  const { goView, VIEWS } = useApp()
  const [wallet, setWallet] = useState(null)
  const [payoutAccount, setPayoutAccount] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')

  const load = useCallback(async () => {
    if (!currentUser?.id) return
    try {
      const [walletRows, accountRow] = await Promise.all([
        fetchMyWallet(currentUser.id),
        fetchPayoutAccount(currentUser.id),
      ])
      setWallet(walletRows)
      setPayoutAccount(accountRow)
      if (accountRow) {
        setBankName(accountRow.bankName)
        setAccountNumber(accountRow.accountNumber)
        setAccountName(accountRow.accountName)
      }
      setLoadError('')
    } catch (err) {
      console.error('[Wallet] load failed', err)
      setLoadError('Wallet could not load. Please check your network then try again.')
    } finally {
      setLoading(false)
    }
  }, [currentUser?.id])

  useEffect(() => { load() }, [load])

  const handleSaveAccount = async () => {
    const digits = accountNumber.replace(/\D/g, '')
    if (!bankName) {
      setFormError('Pick your bank first.')
      return
    }
    if (digits.length !== 10) {
      setFormError('Account number must be exactly 10 digits.')
      return
    }
    if (accountName.trim().length < 3) {
      setFormError('Write the account name as it is at the bank.')
      return
    }
    setFormError('')
    setSaving(true)
    try {
      const bank = NIGERIAN_BANKS.find((row) => row.name === bankName)
      const saved = await savePayoutAccount(currentUser.id, {
        bankName,
        bankCode: bank?.code || '',
        accountNumber: digits,
        accountName,
      })
      setPayoutAccount(saved)
      setAccountNumber(saved.accountNumber)
      toast.success('Bank account saved for payout.')
    } catch (err) {
      console.error('[Wallet] save account failed', err)
      setFormError(err.message || 'Bank account could not save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppShell>
      <PageHeader title="Wallet" subtitle="Escrow money, earnings plus payout" />

      <div className="px-content pt-5 pb-8 flex flex-col gap-5">
        {loading ? (
          <div className="card p-8 text-center">
            <Spinner size="md" />
            <p className="text-sm text-ink-3 mt-3">Loading wallet...</p>
          </div>
        ) : loadError ? (
          <div className="card p-5 text-center">
            <p className="text-base font-bold text-ink mb-1">Wallet could not load</p>
            <p className="text-sm text-ink-3 mb-4">{loadError}</p>
            <button type="button" onClick={load} className="btn-primary px-6 min-h-[44px]">
              Try Again
            </button>
          </div>
        ) : wallet && (
          <>
            <div
              className="rounded-md p-5 text-white"
              style={{
                background: 'linear-gradient(135deg, #0A192F 0%, #1a3a5c 100%)',
                boxShadow: '0 8px 24px rgba(10,25,47,0.3)',
              }}
            >
              <p className="text-xs font-semibold text-white/60 uppercase tracking-wider">
                Available balance
              </p>
              <p
                className="font-bold text-white mt-1"
                style={{ fontSize: '2rem', letterSpacing: '-0.02em' }}
              >
                {formatNaira(wallet.availableBalance)}
              </p>
              <p className="text-xs text-white/60 mt-1 leading-relaxed">
                Job earnings plus unlocked referral bonus, minus money
                already paid out to your bank.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <BalanceRow
                icon={<Lock size={18} strokeWidth={1.8} />}
                label="Locked in escrow"
                value={wallet.lockedEscrowTotal}
                note="Money held safely for jobs that are paid but not finished."
              />
              <BalanceRow
                icon={<Landmark size={18} strokeWidth={1.8} />}
                label="Pending payout"
                value={wallet.pendingPayoutTotal}
                note="Money on its way to your bank account."
              />
              <BalanceRow
                icon={<Gift size={18} strokeWidth={1.8} />}
                label="Referral bonus"
                value={wallet.referral.unlockedTotal}
                note={`Unlocked bonus ready to use. Locked bonus is ${formatNaira(wallet.referral.lockedTotal)}.`}
              />
            </div>

            <section>
              <h3 className="section-title">Payout Bank Account</h3>
              <div className="card p-4 flex flex-col gap-3">
                {payoutAccount && (
                  <p className="text-xs font-semibold text-ink-2 bg-surface border border-border rounded-md p-3 leading-relaxed">
                    Saved: {payoutAccount.bankName} account ending{' '}
                    {payoutAccount.accountNumber.slice(-4)} in the name{' '}
                    {payoutAccount.accountName}.{' '}
                    {payoutAccount.verified
                      ? 'This account name is checked.'
                      : 'This account name is not checked yet.'}
                  </p>
                )}
                <div>
                  <label className="block text-sm font-bold text-ink mb-1.5" htmlFor="payout-bank">
                    Bank
                  </label>
                  <select
                    id="payout-bank"
                    className="input-field"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  >
                    <option value="">Pick your bank</option>
                    {NIGERIAN_BANKS.map((bank) => (
                      <option key={`${bank.name}-${bank.code}`} value={bank.name}>
                        {bank.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-ink mb-1.5" htmlFor="payout-number">
                    Account number
                  </label>
                  <input
                    id="payout-number"
                    type="text"
                    inputMode="numeric"
                    className="input-field"
                    placeholder="10 digits"
                    value={accountNumber}
                    maxLength={10}
                    onChange={(e) =>
                      setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-ink mb-1.5" htmlFor="payout-name">
                    Account name
                  </label>
                  <input
                    id="payout-name"
                    type="text"
                    className="input-field"
                    placeholder="Name as it is at the bank"
                    value={accountName}
                    maxLength={100}
                    onChange={(e) => setAccountName(e.target.value)}
                  />
                </div>
                {formError && (
                  <p className="text-sm font-semibold text-danger bg-red-50 border border-red-200 rounded-md p-3">
                    {formError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleSaveAccount}
                  disabled={saving}
                  className="btn-primary w-full py-3"
                >
                  {saving
                    ? <Spinner size="sm" color="white" />
                    : payoutAccount ? 'Update Bank Account' : 'Save Bank Account'}
                </button>
                <p className="text-xs text-ink-3 leading-relaxed">
                  We will check this account name with your bank after the
                  payment provider connection is ready. Check the number
                  well before you save.
                </p>
              </div>
            </section>

            <section>
              <h3 className="section-title">Wallet History</h3>
              <div className="card overflow-hidden">
                {wallet.ledger.length === 0 ? (
                  <EmptyState
                    icon={<Inbox size={24} strokeWidth={1.6} />}
                    title="No wallet history yet"
                    message="Escrow payments, earnings plus payouts will show here."
                    compact
                  />
                ) : (
                  wallet.ledger.map((entry) => {
                    const credit = CREDIT_TYPES.includes(entry.type)
                    return (
                      <div
                        key={entry.id}
                        className="flex items-start gap-3 px-4 py-3 border-b border-border last:border-b-0"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-ink">
                            {LEDGER_LABELS[entry.type] || entry.type}
                          </p>
                          <p className="text-xs text-ink-3 mt-0.5">
                            {entry.createdAt ? formatDate(entry.createdAt) : ''}
                            {' · '}{statusLabel(entry.status)}
                          </p>
                          {entry.note && (
                            <p className="text-xs text-ink-3 mt-0.5 leading-relaxed">
                              {entry.note}
                            </p>
                          )}
                        </div>
                        <p
                          className="text-sm font-bold flex-shrink-0"
                          style={{ color: credit ? '#2A5A27' : '#111827' }}
                        >
                          {credit ? '+' : '-'}{formatNaira(entry.amount)}
                        </p>
                      </div>
                    )
                  })
                )}
              </div>
            </section>
          </>
        )}

        <button onClick={() => goView(VIEWS.SERVICES)} className="btn-outline w-full py-3">
          Find an Artisan
        </button>
      </div>
    </AppShell>
  )
}

export default Wallet
