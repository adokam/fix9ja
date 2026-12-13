import React, { useState, useEffect } from 'react'
import { AlertTriangle, Lightbulb, Clock, Inbox } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Modal from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import TransactionItem from '../components/features/TransactionItem'
import { TransactionSkeleton } from '../components/ui/SkeletonLoader'
import { useWallet } from '../hooks/useWallet'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { formatNaira } from '../utils/format'
import { isValidWithdrawalAmount, isValidAccountNumber } from '../utils/validators'
import { NIGERIAN_BANKS } from '../utils/banks'
import ComingNext from '../components/ui/ComingNext'

// =============================================
// FUND WALLET MODAL
// Shows the user's virtual account details for bank transfer
// =============================================
const FundModal = ({ open, onClose, virtualAccount, onGoKYC }) => {
  const [copied, setCopied] = useState(false)

  const copy = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Modal open={open} onClose={onClose} title="Fund Wallet" showHandle showClose>
      {!virtualAccount ? (
        <div className="flex flex-col items-center text-center gap-4 py-4">
          <div className="w-14 h-14 rounded-full bg-amber/10 flex items-center justify-center text-amber">
            <AlertTriangle size={26} />
          </div>
          <div>
            <p className="text-base font-bold text-ink mb-1">Account Not Set Up</p>
            <p className="text-sm text-ink-3 leading-relaxed">
              You need to verify your identity first to get your personal wallet funding account number.
            </p>
          </div>
          <button onClick={onGoKYC} className="btn-primary w-full">
            Verify Identity Now
          </button>
          <button onClick={onClose} className="btn-ghost w-full">Cancel</button>
        </div>
      ) : (
        <div className="flex flex-col gap-5 pb-2">
          {/* Account card */}
          <div
            className="rounded-md p-5 text-white"
            style={{ background: 'linear-gradient(135deg, #0A192F 0%, #1a3a5c 100%)' }}
          >
            <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-4">
              Transfer to this account
            </p>
            <div className="flex flex-col gap-3 mb-4">
              <div>
                <p className="text-xs text-white/50 mb-0.5">Bank Name</p>
                <p className="text-base font-bold text-white">{virtualAccount.bankName}</p>
              </div>
              <div>
                <p className="text-xs text-white/50 mb-0.5">Account Number</p>
                <div className="flex items-center gap-3">
                  <p className="text-2xl font-bold text-white tracking-widest">
                    {virtualAccount.accountNumber}
                  </p>
                  <button
                    onClick={() => copy(virtualAccount.accountNumber)}
                    className="flex items-center gap-1 bg-white/20 hover:bg-white/30 rounded-full px-3 py-1 text-xs font-bold text-white transition-colors"
                  >
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
              <div>
                <p className="text-xs text-white/50 mb-0.5">Account Name</p>
                <p className="text-base font-bold text-white">{virtualAccount.accountName}</p>
              </div>
            </div>
          </div>

          {/* Steps */}
          <div className="flex flex-col gap-2">
            {[
              'Open your bank app, USSD, or visit any bank',
              'Transfer any amount to the account above',
              'Your Fix9ja wallet is credited within seconds',
            ].map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0 mt-0.5"
                  style={{ fontSize: '0.65rem', background: '#2A5A27' }}
                >
                  {i + 1}
                </span>
                <p className="text-sm text-ink-2">{step}</p>
              </div>
            ))}
          </div>

          <div
            className="rounded-sm p-3 flex items-start gap-2"
            style={{ background: '#F0FDF4', border: '1px solid #bbf7d0' }}
          >
            <Lightbulb size={16} className="text-brand flex-shrink-0 mt-0.5" />
            <p className="text-xs text-brand leading-relaxed">
              This account number is yours permanently. You can save it in your bank app as a beneficiary for faster future transfers.
            </p>
          </div>

          <button onClick={onClose} className="btn-outline w-full">Done</button>
        </div>
      )}
    </Modal>
  )
}

// =============================================
// WITHDRAW MODAL
// =============================================
const WithdrawModal = ({ open, onClose, balance, onWithdraw, loading, resolveBank }) => {
  const [step,        setStep]        = useState(1)
  const [amount,      setAmount]      = useState('')
  const [bankCode,    setBankCode]    = useState('')
  const [accountNo,   setAccountNo]   = useState('')
  const [accountName, setAccountName] = useState('')
  const [resolving,   setResolving]   = useState(false)
  const [errors,      setErrors]      = useState({})

  const selectedBank = NIGERIAN_BANKS.find((b) => b.code === bankCode)

  useEffect(() => {
    if (accountNo.length === 10 && bankCode) {
      setResolving(true)
      setAccountName('')
      resolveBank(accountNo, bankCode)
        .then((r) => { setAccountName(r.accountName); setErrors((p) => ({ ...p, accountNo: '' })) })
        .catch((e) => { setErrors((p) => ({ ...p, accountNo: e.message })) })
        .finally(() => setResolving(false))
    } else {
      setAccountName('')
    }
  }, [accountNo, bankCode])

  const handleNext = () => {
    const errs = {}
    const amtNum = Number(amount)
    const { valid: av, error: ae } = isValidWithdrawalAmount(amtNum, balance)
    if (!av)                            errs.amount    = ae
    if (!bankCode)                      errs.bankCode  = 'Select your bank'
    if (!isValidAccountNumber(accountNo)) errs.accountNo = 'Enter a valid 10-digit account number'
    if (!accountName)                   errs.accountNo = 'Account could not be verified. Check details.'
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setStep(2)
  }

  const handleConfirm = async () => {
    const success = await onWithdraw({
      amount:        Number(amount),
      accountNumber: accountNo,
      bankCode,
      bankName:      selectedBank?.name || '',
      accountName,
    })
    if (success) handleClose()
  }

  const handleClose = () => {
    setStep(1); setAmount(''); setBankCode('')
    setAccountNo(''); setAccountName(''); setErrors({})
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="Withdraw Funds" showHandle showClose fullHeight>
      {step === 1 ? (
        <div className="flex flex-col gap-4 pb-2">
          <div className="rounded-sm p-3" style={{ background: '#F0FDF4' }}>
            <p className="text-xs text-brand font-semibold">Available balance</p>
            <p className="text-xl font-bold text-brand">{formatNaira(balance)}</p>
          </div>

          <div>
            <label className="text-sm font-semibold text-ink-2 block mb-1.5">Amount</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-3 font-bold text-sm">N</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => { setAmount(e.target.value); setErrors((p) => ({ ...p, amount: '' })) }}
                placeholder="0"
                inputMode="numeric"
                className={`input-field pl-8 ${errors.amount ? 'error' : ''}`}
              />
            </div>
            {errors.amount && <p className="text-xs text-danger mt-1">{errors.amount}</p>}
            <p className="text-xs text-ink-4 mt-1">Min: N2,000 / Max: N200,000 per day</p>
          </div>

          <div>
            <label className="text-sm font-semibold text-ink-2 block mb-1.5">Bank</label>
            <select
              value={bankCode}
              onChange={(e) => { setBankCode(e.target.value); setErrors((p) => ({ ...p, bankCode: '' })) }}
              className={`input-field ${errors.bankCode ? 'error' : ''}`}
            >
              <option value="">Select your bank</option>
              {NIGERIAN_BANKS.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
            </select>
            {errors.bankCode && <p className="text-xs text-danger mt-1">{errors.bankCode}</p>}
          </div>

          <div>
            <label className="text-sm font-semibold text-ink-2 block mb-1.5">Account number</label>
            <input
              type="text"
              value={accountNo}
              onChange={(e) => { setAccountNo(e.target.value.replace(/\D/g, '').slice(0, 10)); setErrors((p) => ({ ...p, accountNo: '' })) }}
              placeholder="10-digit account number"
              inputMode="numeric"
              className={`input-field ${errors.accountNo ? 'error' : ''}`}
            />
            {errors.accountNo && <p className="text-xs text-danger mt-1">{errors.accountNo}</p>}
            {resolving && (
              <div className="flex items-center gap-2 mt-2">
                <Spinner size="sm" />
                <p className="text-xs text-ink-3">Verifying account...</p>
              </div>
            )}
            {accountName && !resolving && (
              <div className="flex items-center gap-1.5 mt-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2A5A27" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                <p className="text-xs font-bold text-brand">{accountName}</p>
              </div>
            )}
          </div>

          <button onClick={handleNext} className="btn-primary w-full py-4 mt-1">Continue</button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-sm text-ink-2">Confirm your withdrawal details.</p>
          <div className="rounded-md border border-border bg-surface p-4 flex flex-col gap-3">
            {[
              { label: 'Amount',       value: formatNaira(Number(amount)) },
              { label: 'Bank',         value: selectedBank?.name || '' },
              { label: 'Account',      value: accountNo },
              { label: 'Account Name', value: accountName },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <p className="text-sm text-ink-3">{row.label}</p>
                <p className="text-sm font-bold text-ink text-right">{row.value}</p>
              </div>
            ))}
          </div>
          <div className="rounded-sm p-3 flex items-start gap-2" style={{ background: '#FEF9EE' }}>
            <Clock size={16} className="text-amber flex-shrink-0 mt-0.5" />
            <p className="text-xs text-ink-2 leading-relaxed">
              Withdrawals are processed within 24 hours. You will get a notification when done.
            </p>
          </div>
          <button onClick={handleConfirm} disabled={loading} className="btn-primary w-full py-4">
            {loading ? <Spinner size="sm" color="white" /> : 'Confirm Withdrawal'}
          </button>
          <button onClick={() => setStep(1)} className="btn-outline w-full">Go Back</button>
        </div>
      )}
    </Modal>
  )
}

// =============================================
// TRANSACTION DETAIL MODAL
// =============================================
const TxDetailModal = ({ tx, open, onClose }) => {
  if (!tx) return null
  const isCredit = tx.type === 'credit'
  return (
    <Modal open={open} onClose={onClose} title="Transaction Details" showHandle showClose>
      <div className="flex flex-col gap-3 pb-4">
        <div className="flex items-center justify-center py-4">
          <p className="text-3xl font-bold" style={{ color: isCredit ? '#2A5A27' : '#111827' }}>
            {isCredit ? '+' : '-'}{formatNaira(tx.amount)}
          </p>
        </div>
        {[
          { label: 'Type',        value: tx.category?.replace(/_/g, ' ') },
          { label: 'Description', value: tx.description },
          { label: 'Reference',   value: tx.reference },
          { label: 'Status',      value: tx.status },
          { label: 'Date',        value: tx.created_at?.toDate?.().toLocaleString('en-NG') || '' },
        ].filter((r) => r.value).map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4 py-2 border-b border-border last:border-0">
            <p className="text-sm text-ink-3 flex-shrink-0">{row.label}</p>
            <p className="text-sm font-semibold text-ink text-right capitalize">{row.value}</p>
          </div>
        ))}
      </div>
    </Modal>
  )
}

// =============================================
// WALLET PAGE
// =============================================
const Wallet = () => {
  const { isArtisan }  = useAuth()
  const { goView, VIEWS, viewParams } = useApp()
  const {
    balance, totalFunded, totalSpent, totalEarned,
    transactions, txLoading,
    withdrawLoading, virtualAccount,
    requestWithdrawal, resolveBank,
  } = useWallet()

  const [showFund,     setShowFund]     = useState(false)
  const [showWithdraw, setShowWithdraw] = useState(false)
  const [selectedTx,   setSelectedTx]  = useState(null)
  const [eyeOpen,      setEyeOpen]     = useState(true)

  useEffect(() => {
    if (viewParams?.openWithdraw) setShowWithdraw(true)
    if (viewParams?.openFund)     setShowFund(true)
  }, [viewParams])

  return (
    <AppShell>
      <PageHeader title="Wallet" dark noBorder />
      <ComingNext title="Wallet comes in the next step" />

      {/* Balance section. Flush with the dark header. Full width. No rounded
          corners so no surface color peeks through at the edges. */}
      <div
        className="text-white w-full"
        style={{
          background:    'linear-gradient(180deg, #0A192F 0%, #1a3a5c 100%)',
          padding:       '20px 20px 28px',
        }}
      >
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-white/50 uppercase tracking-wider">Total Balance</p>
            <button onClick={() => setEyeOpen((e) => !e)} className="text-white/50 hover:text-white/80 transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {eyeOpen
                  ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>
                  : <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></>
                }
              </svg>
            </button>
          </div>

          <p className="font-bold text-white mb-5" style={{ fontSize: '2.2rem', letterSpacing: '-0.02em' }}>
            {eyeOpen ? formatNaira(balance) : 'N ****'}
          </p>

          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              { label: 'Total Funded', value: totalFunded },
              { label: 'Total Spent',  value: totalSpent  },
              { label: 'Total Earned', value: totalEarned },
            ].map((s) => (
              <div key={s.label} className="flex flex-col gap-0.5">
                <p className="text-xs text-white/40 leading-tight">{s.label}</p>
                <p className="text-sm font-bold text-white/80">{eyeOpen ? formatNaira(s.value) : '****'}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setShowFund(true)}
              className="flex-1 flex items-center justify-center gap-1.5 bg-white/15 hover:bg-white/25 active:scale-95 transition-all rounded-full py-2.5 text-sm font-bold text-white"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Fund Wallet
            </button>
            {isArtisan && (
              <button
                onClick={() => setShowWithdraw(true)}
                className="flex-1 flex items-center justify-center gap-1.5 bg-white/15 hover:bg-white/25 active:scale-95 transition-all rounded-full py-2.5 text-sm font-bold text-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
                Withdraw
              </button>
            )}
          </div>
      </div>

      <div className="px-content flex flex-col gap-5 pb-6 pt-5">

        {/* Transaction history */}
        <section>
          <h2 className="section-title">Transaction History</h2>
          {txLoading ? (
            <div className="card divide-y divide-border overflow-hidden">
              {[1,2,3,4].map((i) => <TransactionSkeleton key={i} />)}
            </div>
          ) : transactions.length === 0 ? (
            <>
              <EmptyState
                icon={<Inbox size={28} strokeWidth={1.6} />}
                title="No transactions yet"
                message={isArtisan
                  ? 'Fund your wallet or withdraw your earnings to get started.'
                  : 'Fund your wallet using your personal account number to get started.'
                }
                compact
              />
              <div className="flex gap-2 px-2 -mt-3">
                <button
                  onClick={() => setShowFund(true)}
                  className="flex-1 btn-primary py-2.5 text-sm"
                >
                  Fund Wallet
                </button>
                {isArtisan && (
                  <button
                    onClick={() => setShowWithdraw(true)}
                    className="flex-1 btn-outline py-2.5 text-sm"
                  >
                    Withdraw
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="card divide-y divide-border overflow-hidden">
              {transactions.map((tx) => (
                <TransactionItem key={tx.id} tx={tx} onPress={() => setSelectedTx(tx)} />
              ))}
            </div>
          )}
        </section>
      </div>

      <FundModal
        open={showFund}
        onClose={() => setShowFund(false)}
        virtualAccount={virtualAccount}
        onGoKYC={() => { setShowFund(false); goView(VIEWS.KYC) }}
      />

      <WithdrawModal
        open={showWithdraw}
        onClose={() => setShowWithdraw(false)}
        balance={balance}
        onWithdraw={requestWithdrawal}
        loading={withdrawLoading}
        resolveBank={resolveBank}
      />

      <TxDetailModal
        tx={selectedTx}
        open={!!selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </AppShell>
  )
}

export default Wallet
