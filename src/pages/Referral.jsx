import React, { useState } from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { REFERRAL_BONUS } from '../utils/constants'
import { formatNaira } from '../utils/format'

const Referral = () => {
  const { userProfile } = useAuth()
  const { goView, VIEWS } = useApp()
  const [copied, setCopied] = useState(false)

  const code = userProfile?.referralCode || 'Loading...'

  const copy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const share = () => {
    const text = 'Join Fix9ja and get your home sorted! Use my referral code '+code+' when you sign up and we both earn '+formatNaira(REFERRAL_BONUS)+'. Download: https://fix9ja.vercel.app'
    if (navigator.share) {
      navigator.share({ title:'Fix9ja Referral', text })
    } else {
      navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <AppShell>
      <PageHeader title="Referral Program" onBack={() => goView(VIEWS.ACCOUNT)} />

      <div className="px-content py-6 flex flex-col gap-5">
        {/* Hero */}
        <div className="rounded-md p-6 text-center text-white" style={{background:'linear-gradient(135deg, #0A192F 0%, #1a3a5c 100%)'}}>
          <p className="text-4xl mb-3">🎁</p>
          <h2 className="text-xl font-bold text-white mb-1">Earn {formatNaira(REFERRAL_BONUS)} per referral</h2>
          <p className="text-sm text-white/70">Both you and your friend earn {formatNaira(REFERRAL_BONUS)} when they sign up with your code.</p>
        </div>

        {/* Code card */}
        <div className="card p-5">
          <p className="text-sm font-semibold text-ink-2 mb-3 text-center">Your Referral Code</p>
          <div className="flex items-center justify-between bg-surface rounded-sm border border-border px-4 py-3 mb-4">
            <span className="text-xl font-bold text-ink tracking-widest">{code}</span>
            <button onClick={copy} className="text-sm font-bold text-brand hover:text-brand-hover transition-colors">
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <button onClick={share} className="btn-primary w-full py-4">Share My Code</button>
        </div>

        {/* How it works */}
        <div className="card p-4">
          <p className="text-sm font-bold text-ink mb-3">How it works</p>
          <div className="flex flex-col gap-3">
            {[
              'Share your code with friends and family',
              'They sign up on Fix9ja using your code',
              'Both of you get '+formatNaira(REFERRAL_BONUS)+' credited to your wallets instantly',
              'No limit on how many people you can refer',
            ].map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0 mt-0.5" style={{fontSize:'0.65rem',background:'#2A5A27'}}>{i+1}</span>
                <p className="text-sm text-ink-2">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
export default Referral
