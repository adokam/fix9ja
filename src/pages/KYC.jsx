import React from 'react'
import { ShieldCheck, Clock } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { KYC_STATUS } from '../utils/constants'

// Identity checks come with the wallet in a later step.
// No BVN or NIN is collected on this screen yet.
const KYC = () => {
  const { goView, VIEWS } = useApp()
  const { userProfile, isKycVerified } = useAuth()
  const kycStatus = userProfile?.kycStatus || KYC_STATUS.NONE

  return (
    <AppShell>
      <PageHeader
        title="Identity Verification"
        onBack={() => goView(VIEWS.ACCOUNT)}
        backView={VIEWS.ACCOUNT}
      />

      <div className="px-content pt-5 pb-8 flex flex-col gap-5">
        {isKycVerified ? (
          <div className="card p-6 text-center">
            <span className="w-14 h-14 rounded-full bg-green-lt flex items-center justify-center mx-auto mb-3 text-brand">
              <ShieldCheck size={28} strokeWidth={1.6} />
            </span>
            <h2 className="text-base font-bold text-ink mb-1">Identity verified</h2>
            <p className="text-sm text-ink-3">Your identity check is complete.</p>
          </div>
        ) : (
          <>
            <div className="card p-6 text-center">
              <span className="w-14 h-14 rounded-full bg-surface flex items-center justify-center mx-auto mb-3 text-ink-3">
                <Clock size={28} strokeWidth={1.6} />
              </span>
              <h2 className="text-base font-bold text-ink mb-1">Identity checks come later</h2>
              <p className="text-sm text-ink-3 leading-relaxed">
                Checks open with the Fix9ja wallet in the next step.
                {kycStatus === KYC_STATUS.PENDING ? ' Your check is waiting for review.' : ''}
              </p>
            </div>

            <div className="card p-5">
              <h3 className="text-sm font-bold text-ink mb-3">What will be needed</h3>
              <div className="flex flex-col gap-2.5">
                {[
                  'Your BVN or NIN',
                  'Your full name as it is on your bank record',
                  'Your date of birth',
                ].map((line) => (
                  <div key={line} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5" style={{ background: '#2A5A27' }} />
                    <p className="text-sm text-ink-2">{line}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs font-semibold mt-4 rounded-sm p-3" style={{ background: '#FEF9EE', color: '#92400E' }}>
                Do not enter your BVN or NIN anywhere yet. Fix9ja will ask here after checks open.
              </p>
            </div>

            <button type="button" disabled className="btn-primary w-full py-3.5 opacity-50">
              Verification Coming Later
            </button>
          </>
        )}

        <button onClick={() => goView(VIEWS.ACCOUNT)} className="btn-outline w-full py-3">
          Back to Account
        </button>
      </div>
    </AppShell>
  )
}

export default KYC
