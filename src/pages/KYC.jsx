import React, { useState } from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Spinner from '../components/ui/Spinner'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useWallet } from '../hooks/useWallet'
import { maskBVN } from '../utils/security'
import { KYC_STATUS } from '../utils/constants'
import ComingNext from '../components/ui/ComingNext'

// =============================================
// ICONS
// =============================================
const IconShield = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
)

const IconCheck = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
)

// =============================================
// ALREADY VERIFIED STATE
// =============================================
const VerifiedView = ({ userProfile }) => {
  const account = userProfile?.virtualAccount
  const [copied, setCopied] = useState(false)

  const copyAccountNumber = () => {
    navigator.clipboard.writeText(account?.accountNumber || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col gap-5 px-content py-6">
      {/* Verified badge */}
      <div className="flex flex-col items-center text-center py-4">
        <div className="w-16 h-16 rounded-full bg-green-lt flex items-center justify-center text-brand mb-4">
          <IconCheck />
        </div>
        <h2 className="text-lg font-bold text-ink mb-1">Identity Verified</h2>
        <p className="text-sm text-ink-3">
          Your identity has been verified by Safe Haven MFB.
        </p>
      </div>

      {/* Virtual account card */}
      {account && (
        <div
          className="rounded-md p-5 text-white"
          style={{ background: 'linear-gradient(135deg, #0A192F 0%, #1a3a5c 100%)' }}
        >
          <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-4">
            Your Wallet Funding Account
          </p>

          <div className="flex flex-col gap-3 mb-5">
            <div>
              <p className="text-xs text-white/50 mb-0.5">Bank Name</p>
              <p className="text-base font-bold text-white">{account.bankName}</p>
            </div>
            <div>
              <p className="text-xs text-white/50 mb-0.5">Account Number</p>
              <p className="text-2xl font-bold text-white tracking-widest">
                {account.accountNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-white/50 mb-0.5">Account Name</p>
              <p className="text-base font-bold text-white">{account.accountName}</p>
            </div>
          </div>

          <button
            onClick={copyAccountNumber}
            className="w-full flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 active:scale-95 transition-all rounded-full py-3 text-sm font-bold text-white"
          >
            {copied ? (
              <>
                <IconCheck />
                Copied!
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                Copy Account Number
              </>
            )}
          </button>
        </div>
      )}

      {/* How to fund info */}
      <div className="rounded-md border border-border bg-white p-4 flex flex-col gap-3">
        <p className="text-sm font-bold text-ink">How to fund your wallet</p>
        {[
          'Open your bank app or USSD',
          'Transfer any amount to the account above',
          'Your Fix9ja wallet is credited instantly',
          'No card required',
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
    </div>
  )
}

// =============================================
// KYC FORM
// =============================================
const KYCForm = ({ onSubmit, loading }) => {
  const [identityType,   setIdentityType]   = useState('BVN')
  const [identityNumber, setIdentityNumber] = useState('')
  const [dateOfBirth,    setDateOfBirth]    = useState('')
  const [errors,         setErrors]         = useState({})
  const [agreed,         setAgreed]         = useState(false)

  const validate = () => {
    const errs = {}
    const clean = identityNumber.replace(/\s/g, '')
    if (!/^\d{11}$/.test(clean)) errs.identityNumber = `Enter a valid 11-digit ${identityType}`
    if (!dateOfBirth)             errs.dateOfBirth    = 'Date of birth is required'
    if (!agreed)                  errs.agreed         = 'You must agree to identity verification'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    onSubmit({
      identityType,
      identityNumber: identityNumber.replace(/\s/g, ''),
      dateOfBirth,
    })
  }

  return (
    <div className="flex flex-col gap-5 px-content py-6">
      {/* Header info */}
      <div
        className="rounded-md p-4 flex items-start gap-3"
        style={{ background: '#F0FDF4', border: '1px solid #bbf7d0' }}
      >
        <div className="text-brand mt-0.5 flex-shrink-0">
          <IconShield />
        </div>
        <div>
          <p className="text-sm font-bold text-ink mb-1">Why we need this</p>
          <p className="text-sm text-ink-2 leading-relaxed">
            To create your personal wallet funding account, we verify your identity through Safe Haven MFB. Your ID details go directly to Safe Haven and are never stored on Fix9ja servers.
          </p>
        </div>
      </div>

      {/* Identity type toggle */}
      <div>
        <p className="text-sm font-semibold text-ink-2 mb-2">Identity type</p>
        <div className="flex bg-surface border border-border rounded-full p-1 w-fit">
          {['BVN', 'NIN'].map((type) => (
            <button
              key={type}
              onClick={() => { setIdentityType(type); setIdentityNumber(''); setErrors({}) }}
              className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${
                identityType === type
                  ? 'bg-navy text-white shadow-sm'
                  : 'text-ink-3 hover:text-ink'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Identity number */}
      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">
          {identityType === 'BVN' ? 'Bank Verification Number (BVN)' : 'National Identification Number (NIN)'}
        </label>
        <input
          type="text"
          value={identityNumber}
          onChange={(e) => {
            setIdentityNumber(e.target.value.replace(/\D/g, '').slice(0, 11))
            setErrors((p) => ({ ...p, identityNumber: '' }))
          }}
          placeholder={`Enter your 11-digit ${identityType}`}
          inputMode="numeric"
          maxLength={11}
          className={`input-field ${errors.identityNumber ? 'error' : ''}`}
        />
        {errors.identityNumber && (
          <p className="text-xs text-danger mt-1">{errors.identityNumber}</p>
        )}
        <p className="text-xs text-ink-4 mt-1">
          {identityType === 'BVN'
            ? 'Dial *565*0# on any network to get your BVN'
            : 'Check your NIN slip or dial *346# on MTN'}
        </p>
      </div>

      {/* Date of birth */}
      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">
          Date of birth
        </label>
        <input
          type="date"
          value={dateOfBirth}
          onChange={(e) => {
            setDateOfBirth(e.target.value)
            setErrors((p) => ({ ...p, dateOfBirth: '' }))
          }}
          max={new Date().toISOString().split('T')[0]}
          className={`input-field ${errors.dateOfBirth ? 'error' : ''}`}
        />
        {errors.dateOfBirth && (
          <p className="text-xs text-danger mt-1">{errors.dateOfBirth}</p>
        )}
      </div>

      {/* Consent checkbox */}
      <div>
        <label className="flex items-start gap-3 cursor-pointer">
          <div className="relative flex-shrink-0 mt-0.5">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => { setAgreed(e.target.checked); setErrors((p) => ({ ...p, agreed: '' })) }}
              className="sr-only"
            />
            <div
              className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                agreed ? 'bg-brand border-brand' : 'bg-white border-border'
              }`}
            >
              {agreed && (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              )}
            </div>
          </div>
          <p className="text-sm text-ink-2 leading-relaxed">
            I consent to my identity being verified by Safe Haven MFB for the purpose of creating a wallet funding account on Fix9ja.
          </p>
        </label>
        {errors.agreed && (
          <p className="text-xs text-danger mt-1 ml-8">{errors.agreed}</p>
        )}
      </div>

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={loading}
        className="btn-primary w-full py-4 text-base"
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <Spinner size="sm" color="white" />
            Verifying identity...
          </span>
        ) : (
          'Verify Identity and Create Account'
        )}
      </button>

      {/* Security note */}
      <p className="text-xs text-ink-4 text-center leading-relaxed">
        Your data is transmitted securely and never stored on Fix9ja servers. Verification is powered by Safe Haven MFB.
      </p>
    </div>
  )
}

// =============================================
// KYC PAGE
// =============================================
const KYC = () => {
  const { goView, VIEWS } = useApp()
  const { userProfile }   = useAuth()
  const { submitKYC, kycLoading } = useWallet()

  const kycStatus = userProfile?.kycStatus || KYC_STATUS.NONE
  const isVerified = kycStatus === KYC_STATUS.VERIFIED || kycStatus === 'verified'

  const handleSubmit = async (data) => {
    const result = await submitKYC(data)
    if (result) {
      // A later step refreshes the profile after a real check.
    }
  }

  return (
    <AppShell>
      <PageHeader
        title={isVerified ? 'Wallet Account' : 'Verify Identity'}
        onBack={() => goView(VIEWS.ACCOUNT)}
        backView={VIEWS.ACCOUNT}
      />

      <ComingNext title="Identity checks come in the next step" />
      {isVerified ? (
        <VerifiedView userProfile={userProfile} />
      ) : (
        <KYCForm onSubmit={handleSubmit} loading={kycLoading} />
      )}
    </AppShell>
  )
}

export default KYC
