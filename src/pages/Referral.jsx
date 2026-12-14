import React, { useCallback, useEffect, useState } from 'react'
import { Copy, Gift, Lock, Share2, Unlock, Users } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Modal from '../components/ui/Modal'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { fetchMyReferrals, fetchReferralStats } from '../supabase/referrals'
import { REFERRAL_BONUS } from '../utils/constants'
import { formatNaira } from '../utils/format'

const RULES = [
  'Invite a friend with your code or your invite link.',
  'You get ' + formatNaira(REFERRAL_BONUS) + ' locked. Your friend also gets ' + formatNaira(REFERRAL_BONUS) + ' locked.',
  'Nobody collects bonus for signup alone.',
  'Bonus unlocks after your friend completes a first job on Fix9ja.',
  'Homeowner bonus reduces the next job payment.',
  'Artisan bonus joins the payout. It is withdrawn together with job money.',
  'One bonus per phone number. Fake accounts get nothing.',
  'Bonus becomes ready to use when the wallet launches. Locked bonus is saved safely until then.',
]

const formatDate = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
}

const Referral = () => {
  const { currentUser, userProfile } = useAuth()
  const { goView, VIEWS } = useApp()
  const [copied, setCopied] = useState('')
  const [showRules, setShowRules] = useState(false)
  const [stats, setStats] = useState(null)
  const [people, setPeople] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const code = userProfile?.referralCode || ''
  const inviteLink = code
    ? 'https://fix9ja.vercel.app/signup?referral=' + encodeURIComponent(code)
    : ''
  const shareText = code
    ? 'Join Fix9ja with my invite link. We both get ' + formatNaira(REFERRAL_BONUS) +
      ' locked bonus. It unlocks after your first completed job. ' + inviteLink
    : ''

  const load = useCallback(async () => {
    if (!currentUser) return
    setLoading(true)
    setLoadError(false)
    try {
      const [nextStats, nextPeople] = await Promise.all([
        fetchReferralStats(),
        fetchMyReferrals(),
      ])
      setStats(nextStats)
      setPeople(nextPeople)
    } catch (err) {
      console.error('[Referral] load failed', err)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [currentUser])

  useEffect(() => { load() }, [load])

  const copyText = async (text, label) => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      setTimeout(() => setCopied(''), 2000)
    } catch {
      setCopied('')
    }
  }

  const share = async () => {
    if (!code) return
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Join Fix9ja', text: shareText, url: inviteLink })
        return
      } catch {
        return
      }
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(shareText), '_blank', 'noopener')
  }

  const statCards = [
    { icon: Users, label: 'Invited', value: stats ? String(stats.invitedCount) : '...' },
    { icon: Lock, label: 'Locked bonus', value: stats ? formatNaira(stats.lockedTotal) : '...' },
    { icon: Unlock, label: 'Unlocked bonus', value: stats ? formatNaira(stats.unlockedTotal) : '...' },
  ]

  return (
    <AppShell>
      <PageHeader
        title="Referral Program"
        onBack={() => goView(VIEWS.ACCOUNT)}
        right={(
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="text-sm font-semibold text-ink-2 px-2 py-2"
          >
            Rules
          </button>
        )}
      />

      <div className="px-content pt-5 pb-8 flex flex-col gap-5">
        <div className="rounded-md p-6 text-center text-white" style={{ background: 'linear-gradient(135deg, #0A192F 0%, #1a3a5c 100%)' }}>
          <div className="w-14 h-14 rounded-full bg-white/10 mx-auto mb-3 flex items-center justify-center">
            <Gift size={28} strokeWidth={1.8} />
          </div>
          <h2 className="text-xl font-bold text-white mb-1">
            Invite friends. Both of you get {formatNaira(REFERRAL_BONUS)}
          </h2>
          <p className="text-sm text-white/70">
            Bonus stays locked until your friend completes a first job.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {statCards.map(({ icon: Icon, label, value }) => (
            <div key={label} className="card p-3 text-center">
              <Icon size={18} className="mx-auto mb-1 text-brand" />
              <p className="text-base font-bold text-ink">{value}</p>
              <p className="text-xs text-ink-3">{label}</p>
            </div>
          ))}
        </div>

        {loadError && (
          <div className="card p-4 text-center">
            <p className="text-sm text-ink-2 mb-3">
              Your referral numbers could not load. Your code below still works.
            </p>
            <button type="button" onClick={load} className="btn-primary px-5 py-2.5">
              Try again
            </button>
          </div>
        )}

        <div className="card p-5">
          <p className="text-sm font-semibold text-ink-2 mb-3 text-center">Your Referral Code</p>
          <div className="flex items-center justify-between bg-surface rounded-sm border border-border px-4 py-3 mb-3">
            <span className="text-xl font-bold text-ink tracking-widest">{code || 'Not ready yet'}</span>
            <button
              type="button"
              onClick={() => copyText(code, 'code')}
              disabled={!code}
              className="flex items-center gap-1 text-sm font-bold text-brand disabled:opacity-40"
            >
              <Copy size={15} />
              {copied === 'code' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => copyText(inviteLink, 'link')}
            disabled={!code}
            className="w-full text-sm font-semibold text-brand py-2 disabled:opacity-40"
          >
            {copied === 'link' ? 'Invite link copied' : 'Copy invite link'}
          </button>
          <button
            type="button"
            onClick={share}
            disabled={!code}
            className="btn-primary w-full py-3.5 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Share2 size={17} />
            Invite Friends
          </button>
        </div>

        <div className="card p-4">
          <p className="text-sm font-bold text-ink mb-2">How locked bonus works</p>
          <p className="text-sm text-ink-2">
            Bonus is not cash for signup. It opens after a first completed job.
            Homeowner bonus reduces the next job payment. Artisan bonus joins the payout.
            Tap Rules at the top to read every rule.
          </p>
        </div>

        <div className="card p-4">
          <p className="text-sm font-bold text-ink mb-3">People you invited</p>
          {loading ? (
            <p className="text-sm text-ink-3">Loading your invited people...</p>
          ) : people.length === 0 ? (
            <p className="text-sm text-ink-3">
              Nobody has joined with your code yet. Share your invite link to start.
            </p>
          ) : (
            <div className="flex flex-col">
              {people.map((person, index) => (
                <div
                  key={person.joinedAt + '-' + index}
                  className="flex items-center justify-between gap-3 py-3 border-b border-border last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{person.firstName}</p>
                    <p className="text-xs text-ink-3">Joined {formatDate(person.joinedAt)}</p>
                  </div>
                  <span className="text-xs font-semibold text-ink-2 text-right">
                    {person.bonusStatus === 'unlocked' || person.firstJobDone
                      ? 'Bonus unlocked'
                      : person.bonusStatus === 'none'
                        ? 'No bonus for this account'
                        : 'Waiting for first job'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={showRules} onClose={() => setShowRules(false)} title="Referral Rules" showClose>
        <div className="flex flex-col gap-3 pb-2">
          {RULES.map((rule, index) => (
            <div key={rule} className="flex items-start gap-3">
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0 mt-0.5"
                style={{ fontSize: '0.65rem', background: '#2A5A27' }}
              >
                {index + 1}
              </span>
              <p className="text-sm text-ink-2">{rule}</p>
            </div>
          ))}
        </div>
      </Modal>
    </AppShell>
  )
}

export default Referral
