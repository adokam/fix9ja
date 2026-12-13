import React, { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { requireSupabase } from '../supabase/client'
import { sanitizeName, sanitizePhone } from '../utils/security'
import { validateSignUpForm, isValidEmail } from '../utils/validators'
import { NIGERIAN_STATES, SUPPORT_HOURS } from '../utils/constants'
import Spinner from '../components/ui/Spinner'
import toast from 'react-hot-toast'

const getAuthErrorMessage = (err, fallback) => {
  const message = (err?.message || '').toLowerCase()
  if (err?.code === 'app/missing-supabase-config') return err.message
  if (message.includes('email not confirmed')) {
    return 'Please confirm your email first. Open the link we sent to your inbox, then sign in.'
  }
  if (message.includes('invalid login credentials')) return 'Incorrect email or password.'
  if (message.includes('already registered') || message.includes('already exists')) {
    return 'An account with this email already exists. Please sign in.'
  }
  if (message.includes('rate limit') || message.includes('too many')) {
    return 'Too many attempts. Please wait a few minutes then try again.'
  }
  if (message.includes('password')) return 'Your password does not meet the rules. Use at least 8 characters with a letter plus a number.'
  if (message.includes('fetch') || message.includes('network')) {
    return 'Network problem. Please check your connection then try again.'
  }
  return fallback
}

// Icons ──────────────────────────────────────────────────
const IconEye = ({ off }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    {off ? (
      <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></>
    ) : (
      <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>
    )}
  </svg>
)
const IconBack = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
)
const IconHome2 = () => (
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
)
const IconCheck2 = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
)
const IconHammer2 = () => (
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M15 12l-8.5 8.5c-.83.83-2.17.83-3 0a2.12 2.12 0 0 1 0-3L12 9"/><path d="M17.64 15L22 10.64"/><path d="M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.408 5.408 0 0 0-7.43 0L6.5 7.5l3 3"/></svg>
)

// Password field ────────────────────────────────────────
const PwInput = ({ id, value, onChange, placeholder, autoComplete }) => {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange}
        placeholder={placeholder} autoComplete={autoComplete}
        className="w-full border border-border rounded-sm px-4 py-3 pr-12 text-base text-ink placeholder:text-ink-4 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors"
      />
      <button type="button" tabIndex={-1} onClick={() => setShow(s => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-4 hover:text-ink-2 transition-colors">
        <IconEye off={show} />
      </button>
    </div>
  )
}

// Forgot password modal ─────────────────────────────────
const ForgotModal = ({ onClose }) => {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const handle = async () => {
    if (!isValidEmail(email)) { toast.error('Enter a valid email address'); return }
    setLoading(true)
    try {
      const client = requireSupabase()
      const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: window.location.origin,
      })
      if (error) throw error
      setSent(true)
    }
    catch { toast.error('Could not send reset email. Please try again.') }
    finally { setLoading(false) }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-6 pb-10 sm:pb-8 mx-0 sm:mx-4">
        <div className="w-10 h-1 bg-border rounded-full mx-auto mb-5 sm:hidden" />
        {sent ? (
          <div className="text-center py-2">
            <div className="w-14 h-14 bg-green-lt rounded-full flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2A5A27" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h3 className="text-lg font-bold text-ink mb-2">Check your email</h3>
            <p className="text-sm text-ink-3 mb-6">A password reset link has been sent to your email.</p>
            <button onClick={onClose} className="btn-primary w-full">Done</button>
          </div>
        ) : (
          <>
            <h3 className="text-lg font-bold text-ink mb-1">Reset your password</h3>
            <p className="text-sm text-ink-3 mb-5">Enter your email and we will send you a reset link.</p>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com"
              className="w-full border border-border rounded-sm px-4 py-3 text-base text-ink placeholder:text-ink-4 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 mb-4" autoFocus />
            <button onClick={handle} disabled={loading} className="btn-primary w-full mb-3">
              {loading ? <Spinner size="sm" color="white" /> : 'Send Reset Link'}
            </button>
            <button onClick={onClose} className="btn-ghost w-full">Cancel</button>
          </>
        )}
      </div>
    </div>
  )
}

// Sign in form ──────────────────────────────────────────
const SignInForm = ({ onForgot }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const handle = async () => {
    const errs = {}
    if (!isValidEmail(email)) errs.email = 'Enter a valid email address'
    if (!password) errs.password = 'Enter your password'
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const client = requireSupabase()
      const { error } = await client.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })
      if (error) throw error
      toast.success('Welcome back!')
    } catch (err) {
      toast.error(getAuthErrorMessage(err, 'Sign in failed. Please try again.'))
    } finally { setLoading(false) }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="block text-sm font-semibold text-ink-2 mb-1.5">Email address</label>
        <input type="email" value={email} onChange={e => { setEmail(e.target.value); setErrors(p => ({...p, email: ''})) }}
          placeholder="your@email.com" autoComplete="email"
          className={`w-full border rounded-sm px-4 py-3 text-base text-ink placeholder:text-ink-4 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors ${errors.email ? 'border-danger' : 'border-border'}`} />
        {errors.email && <p className="text-xs text-danger mt-1">{errors.email}</p>}
      </div>
      <div>
        <label className="block text-sm font-semibold text-ink-2 mb-1.5">Password</label>
        <PwInput id="signin-pw" value={password} onChange={e => { setPassword(e.target.value); setErrors(p => ({...p, password: ''})) }}
          placeholder="Your password" autoComplete="current-password" />
        {errors.password && <p className="text-xs text-danger mt-1">{errors.password}</p>}
      </div>
      <div className="flex justify-end -mt-1">
        <button type="button" onClick={onForgot} className="text-sm text-brand font-semibold hover:underline">Forgot password?</button>
      </div>
      <button onClick={handle} disabled={loading} className="btn-primary w-full py-3.5 mt-1">
        {loading ? <Spinner size="sm" color="white" /> : 'Sign In'}
      </button>
    </div>
  )
}

// Sign up form ──────────────────────────────────────────
const SignUpForm = ({ defaultReferral, defaultMode }) => {
  const { goView, VIEWS } = useApp()
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', state: '', password: '', confirmPassword: '', referralCode: defaultReferral || '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState(defaultMode === 'artisan' ? 'artisan' : 'homeowner')
  const [confirmSentTo, setConfirmSentTo] = useState('')
  const set = (k, v) => { setForm(p => ({...p, [k]: v})); setErrors(p => ({...p, [k]: ''})) }

  const handle = async () => {
    const errs = validateSignUpForm(form)
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const client = requireSupabase()
      const email = form.email.trim().toLowerCase()
      const { data, error } = await client.auth.signUp({
        email,
        password: form.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: sanitizeName(form.fullName),
            phone: sanitizePhone(form.phone),
            state: form.state,
            preferred_mode: mode,
            referred_by_code: form.referralCode.trim().toUpperCase() || null,
          },
        },
      })
      if (error) throw error
      // With email confirmation on, Supabase returns no session yet.
      // The profile row is still created by the database trigger.
      if (!data.session) {
        setConfirmSentTo(email)
        return
      }
      toast.success('Account created! Welcome to Fix9ja.')
      goView(mode === 'artisan' ? VIEWS.ARTISAN_ONBOARDING : VIEWS.HOME)
    } catch (err) {
      const message = getAuthErrorMessage(err, 'Sign up failed. Please try again.')
      if (message.includes('already exists')) {
        setErrors((p) => ({ ...p, email: 'An account with this email already exists' }))
      }
      toast.error(message)
    } finally { setLoading(false) }
  }

  if (confirmSentTo) {
    return (
      <div className="text-center py-2">
        <div className="w-14 h-14 bg-green-lt rounded-full flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2A5A27" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h3 className="text-lg font-bold text-ink mb-2">Confirm your email</h3>
        <p className="text-sm text-ink-3 mb-3">
          We sent a confirmation link to {confirmSentTo}. Open your inbox. Tap the link. Then come back here to sign in.
        </p>
        <p className="text-sm text-ink-3 mb-6">
          Check your spam folder too if you do not see it in a few minutes.
        </p>
        <button onClick={() => goView(VIEWS.AUTH, { tab: 'signin' })} className="btn-primary w-full">
          Go to Sign In
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {[
          { label: 'Full name', key: 'fullName', type: 'text', placeholder: 'e.g. Emeka Johnson', auto: 'name' },
          { label: 'Phone number', key: 'phone', type: 'tel', placeholder: 'e.g. 08012345678', auto: 'tel' },
          { label: 'Email address', key: 'email', type: 'email', placeholder: 'your@email.com', auto: 'email' },
        ].map(({ label, key, type, placeholder, auto }) => (
          <div key={key}>
            <label className="block text-sm font-semibold text-ink-2 mb-1.5">{label}</label>
            <input type={type} value={form[key]} onChange={e => set(key, e.target.value)}
              placeholder={placeholder} autoComplete={auto}
              className={`w-full border rounded-sm px-4 py-3 text-base text-ink placeholder:text-ink-4 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors ${errors[key] ? 'border-danger' : 'border-border'}`} />
            {errors[key] && <p className="text-xs text-danger mt-1">{errors[key]}</p>}
          </div>
        ))}

        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">State of residence</label>
          <select value={form.state} onChange={e => set('state', e.target.value)}
            className={`w-full border rounded-sm px-4 py-3 text-base text-ink bg-white focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors ${errors.state ? 'border-danger' : 'border-border'} ${!form.state ? 'text-ink-4' : 'text-ink'}`}>
            <option value="" disabled>Select your state</option>
            {NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors.state && <p className="text-xs text-danger mt-1">{errors.state}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">Password</label>
          <PwInput id="signup-pw" value={form.password} onChange={e => set('password', e.target.value)} placeholder="Min. 8 characters" autoComplete="new-password" />
          {errors.password && <p className="text-xs text-danger mt-1">{errors.password}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">Confirm password</label>
          <PwInput id="confirm-pw" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} placeholder="Repeat your password" autoComplete="new-password" />
          {errors.confirmPassword && <p className="text-xs text-danger mt-1">{errors.confirmPassword}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">How will you mainly use Fix9ja?</label>
          <div className="flex flex-col gap-3">
            <button type="button" onClick={() => setMode('homeowner')} aria-pressed={mode === 'homeowner'}
              className={`w-full flex items-center gap-4 p-4 min-h-[76px] rounded-md border-2 text-left transition-all active:scale-[0.99] ${mode === 'homeowner' ? 'border-brand bg-green-lt shadow-card' : 'border-border bg-white hover:border-brand/40'}`}>
              <div className="w-12 h-12 rounded-md bg-white flex items-center justify-center flex-shrink-0 text-brand border border-brand/20"><IconHome2 /></div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-ink">I need home services</p>
                <p className="text-sm text-ink-3">Find artisans near you</p>
                {mode === 'homeowner' && <p className="text-xs font-bold text-brand mt-1">Selected</p>}
              </div>
              <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${mode === 'homeowner' ? 'bg-brand border-brand text-white' : 'border-border text-transparent'}`}>
                <IconCheck2 />
              </span>
            </button>
            <button type="button" onClick={() => setMode('artisan')} aria-pressed={mode === 'artisan'}
              className={`w-full flex items-center gap-4 p-4 min-h-[76px] rounded-md border-2 text-left transition-all active:scale-[0.99] ${mode === 'artisan' ? 'border-amber bg-amber/5 shadow-card' : 'border-border bg-white hover:border-amber/60'}`}>
              <div className="w-12 h-12 rounded-md bg-white flex items-center justify-center flex-shrink-0 text-gold border border-amber/20"><IconHammer2 /></div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-ink">I am a skilled worker</p>
                <p className="text-sm text-ink-3">Set up an artisan profile after sign up</p>
                {mode === 'artisan' && <p className="text-xs font-bold text-gold-dark mt-1">Selected</p>}
              </div>
              <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${mode === 'artisan' ? 'bg-amber border-amber text-white' : 'border-border text-transparent'}`}>
                <IconCheck2 />
              </span>
            </button>
          </div>
          <p className="text-xs text-ink-4 mt-2">One account holds both sides. You can switch mode any time.</p>
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">Referral code (optional)</label>
          <input type="text" value={form.referralCode} onChange={e => set('referralCode', e.target.value.toUpperCase())}
            placeholder="e.g. FIX-AB12CD"
            className="w-full border border-border rounded-sm px-4 py-3 text-base text-ink placeholder:text-ink-4 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors" />
        </div>
        <p className="text-xs text-ink-4 leading-relaxed">
          By creating an account you agree to our{' '}
          <button type="button" onClick={() => goView(VIEWS.TERMS)} className="underline text-ink-3 hover:text-ink-2">Terms of Service</button>{' '}and{' '}
          <button type="button" onClick={() => goView(VIEWS.PRIVACY)} className="underline text-ink-3 hover:text-ink-2">Privacy Policy</button>.
        </p>
        <button onClick={handle} disabled={loading} className="btn-primary w-full py-3.5">
          {loading ? <Spinner size="sm" color="white" /> : 'Create My Account'}
        </button>
      </div>
    </>
  )
}

// Main auth page ────────────────────────────────────────
const Auth = () => {
  const { goView, VIEWS, viewParams } = useApp()
  const { currentUser, userProfile, providerProfile, profileLoading, configError } = useAuth()
  const [tab, setTab] = useState(viewParams?.tab || 'signin')
  const [showForgot, setShowForgot] = useState(false)

  useEffect(() => {
    if (viewParams?.tab) setTab(viewParams.tab)
  }, [viewParams?.tab])

  useEffect(() => {
    if (!currentUser || !userProfile || profileLoading) return
    if (userProfile.preferredMode === 'artisan' || userProfile.activeMode === 'artisan') {
      goView(providerProfile ? VIEWS.ARTISAN_HOME : VIEWS.ARTISAN_ONBOARDING)
    } else {
      goView(VIEWS.HOME)
    }
  }, [currentUser, userProfile, providerProfile, profileLoading])

  return (
    <div className="min-h-screen bg-surface flex flex-col">

      {/* Top nav bar */}
      <div className="bg-white border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button onClick={() => goView(VIEWS.LANDING)} className="flex items-center gap-2 text-ink-3 hover:text-ink-2 transition-colors min-h-[44px] pr-2">
            <IconBack />
            <span className="text-sm font-semibold hidden sm:block">Back</span>
          </button>
          <div className="flex items-baseline gap-[1px] select-none">
            <span className="font-serif text-[1.6rem] leading-none text-navy" style={{ fontStyle: 'italic' }}>Fix</span>
            <span className="font-serif text-[1.6rem] leading-none" style={{ color: '#F5A623', fontStyle: 'italic' }}>9</span>
            <span className="font-serif text-[1.6rem] leading-none text-navy" style={{ fontStyle: 'italic' }}>ja</span>
          </div>
          <div className="w-16" />
        </div>
      </div>

      {/* Main content - centered card */}
      <div className="flex-1 flex items-start sm:items-center justify-center py-8 px-4">
        <div className="w-full max-w-md">

          {/* Card */}
          <div className="bg-white rounded-lg border border-border shadow-card p-6 sm:p-8">
            {configError && (
              <div className="rounded-sm p-3 mb-5" style={{ background: '#FEF2F2', border: '1px solid #fecaca' }}>
                <p className="text-sm font-bold text-ink">Setup is not complete</p>
                <p className="text-sm text-ink-3 mt-0.5">{configError}</p>
              </div>
            )}

            {viewParams?.reason && (
              <div className="rounded-sm p-3 mb-5 flex items-start gap-2" style={{ background: '#FEF9EE', border: '1px solid #fde68a' }}>
                <span className="w-5 h-5 rounded-full bg-amber/20 text-gold-dark flex items-center justify-center flex-shrink-0 mt-0.5">
                  <IconCheck2 />
                </span>
                <p className="text-sm font-semibold text-ink-2 leading-relaxed">{viewParams.reason}</p>
              </div>
            )}

            {/* Tab switcher */}
            <div className="flex bg-surface rounded-full p-1 mb-6 border border-border">
              <button onClick={() => setTab('signin')}
                className={`flex-1 py-2.5 rounded-full text-sm font-bold transition-all ${tab === 'signin' ? 'bg-navy text-white shadow-sm' : 'text-ink-3 hover:text-ink-2'}`}>
                Sign In
              </button>
              <button onClick={() => setTab('signup')}
                className={`flex-1 py-2.5 rounded-full text-sm font-bold transition-all ${tab === 'signup' ? 'bg-navy text-white shadow-sm' : 'text-ink-3 hover:text-ink-2'}`}>
                Sign Up
              </button>
            </div>

            {tab === 'signin' ? (
              <>
                <div className="mb-6">
                  <h2 className="text-xl font-bold text-ink mb-1">Welcome back</h2>
                  <p className="text-sm text-ink-3">Sign in to your Fix9ja account</p>
                </div>
                <SignInForm onForgot={() => setShowForgot(true)} />
                <div className="rounded-md bg-surface border border-border p-4 mt-6">
                  <p className="text-sm font-bold text-ink mb-3">One account for all of Fix9ja</p>
                  <ul className="flex flex-col gap-2.5">
                    {[
                      'Browse approved artisans any time',
                      'Home services plus artisan work in one account',
                      `Support ${SUPPORT_HOURS}`,
                    ].map((point) => (
                      <li key={point} className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-green-lt text-brand flex items-center justify-center flex-shrink-0">
                          <IconCheck2 />
                        </span>
                        <span className="text-sm text-ink-2">{point}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => goView(VIEWS.SERVICES)}
                    className="text-sm font-bold text-brand hover:underline min-h-[44px] mt-2"
                  >
                    Browse artisans without signing in
                  </button>
                </div>
                <p className="text-sm text-ink-3 text-center mt-5">
                  No account yet?{' '}
                  <button onClick={() => setTab('signup')} className="text-brand font-bold hover:underline">Create one free</button>
                </p>
              </>
            ) : (
              <>
                <div className="mb-6">
                  <h2 className="text-xl font-bold text-ink mb-1">Create your account</h2>
                  <p className="text-sm text-ink-3">Create one account for home services plus artisan work</p>
                </div>
                <SignUpForm key={`${viewParams?.mode || 'homeowner'}-${viewParams?.referral || ''}`} defaultReferral={viewParams?.referral || ''} defaultMode={viewParams?.mode} />
                <p className="text-sm text-ink-3 text-center mt-5">
                  Already have an account?{' '}
                  <button onClick={() => setTab('signin')} className="text-brand font-bold hover:underline">Sign in</button>
                </p>
              </>
            )}
          </div>

        </div>
      </div>

      {showForgot && <ForgotModal onClose={() => setShowForgot(false)} />}
    </div>
  )
}

export default Auth
