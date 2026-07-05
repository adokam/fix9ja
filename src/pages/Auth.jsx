import React, { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { loginUser, registerUser, resetPassword, updateDisplayName } from '../firebase/auth'
import { createUser, findUserByReferralCode, createReferral } from '../firebase/db'
import { generateReferralCode, sanitizeName, sanitizePhone } from '../utils/security'
import { validateSignUpForm, isValidEmail } from '../utils/validators'
import { NIGERIAN_STATES, USER_ROLES } from '../utils/constants'
import Spinner from '../components/ui/Spinner'
import toast from 'react-hot-toast'

const getAuthErrorMessage = (err, fallback) => {
  if (err?.code === 'app/missing-firebase-config') return 'App setup is incomplete. Firebase environment variables are missing on this deployment.'
  if (err?.code === 'auth/invalid-api-key') return 'App setup is using an invalid Firebase API key.'
  if (err?.code === 'auth/network-request-failed') return 'Network request failed. Please check the deployment connection settings.'
  if (err?.code === 'auth/operation-not-allowed') return 'Email and password sign-in is not enabled for this Firebase project.'
  if (err?.code === 'auth/user-disabled') return 'This account has been disabled.'
  if (err?.code === 'permission-denied') return 'Your account was created, but the profile could not be saved. Please deploy the updated Firestore rules.'
  return fallback
}

// ── Icons ──────────────────────────────────────────────────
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
const IconHammer2 = () => (
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M15 12l-8.5 8.5c-.83.83-2.17.83-3 0a2.12 2.12 0 0 1 0-3L12 9"/><path d="M17.64 15L22 10.64"/><path d="M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.408 5.408 0 0 0-7.43 0L6.5 7.5l3 3"/></svg>
)

// ── Password field ────────────────────────────────────────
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

// ── Role modal ────────────────────────────────────────────
const RoleModal = ({ onSelect, userName }) => {
  const first = userName?.trim().split(' ')[0] || 'there'
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-6 pb-10 sm:pb-8 mx-0 sm:mx-4" style={{ boxShadow: '0 -10px 40px rgba(0,0,0,0.15)' }}>
        <div className="w-10 h-1 bg-border rounded-full mx-auto mb-5 sm:hidden" />
        <h2 className="text-xl font-bold text-ink text-center mb-1">Welcome, {first}!</h2>
        <p className="text-sm text-ink-3 text-center mb-6">How will you mainly use Fix9ja?</p>
        <div className="flex flex-col gap-3">
          <button onClick={() => onSelect('homeowner')}
            className="w-full flex items-center gap-4 p-4 rounded-md border-2 border-brand/20 bg-green-lt hover:border-brand transition-colors text-left">
            <div className="w-14 h-14 rounded-md bg-white flex items-center justify-center flex-shrink-0 text-brand border border-brand/20"><IconHome2 /></div>
            <div>
              <p className="text-base font-bold text-ink">I need home services</p>
              <p className="text-sm text-ink-3">Book verified artisans and pay bills</p>
            </div>
          </button>
          <button onClick={() => onSelect('artisan')}
            className="w-full flex items-center gap-4 p-4 rounded-md border-2 border-amber/20 bg-amber/5 hover:border-amber transition-colors text-left">
            <div className="w-14 h-14 rounded-md bg-white flex items-center justify-center flex-shrink-0 text-gold border border-amber/20"><IconHammer2 /></div>
            <div>
              <p className="text-base font-bold text-ink">I am a skilled worker</p>
              <p className="text-sm text-ink-3">Receive job requests and earn daily</p>
            </div>
          </button>
        </div>
        <p className="text-xs text-ink-4 text-center mt-4">You can switch roles anytime in your account settings.</p>
      </div>
    </div>
  )
}

// ── Forgot password modal ─────────────────────────────────
const ForgotModal = ({ onClose }) => {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const handle = async () => {
    if (!isValidEmail(email)) { toast.error('Enter a valid email address'); return }
    setLoading(true)
    try { await resetPassword(email.trim().toLowerCase()); setSent(true) }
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

// ── Sign In form ──────────────────────────────────────────
const SignInForm = ({ onForgot }) => {
  const { goView, VIEWS } = useApp()
  const { currentUser, userProfile } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (currentUser && userProfile) {
      goView(userProfile.preferredMode === 'artisan' ? VIEWS.ARTISAN_HOME : VIEWS.HOME)
    }
  }, [currentUser, userProfile])

  const handle = async () => {
    const errs = {}
    if (!isValidEmail(email)) errs.email = 'Enter a valid email address'
    if (!password) errs.password = 'Enter your password'
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      await loginUser(email.trim().toLowerCase(), password)
    } catch (err) {
      if (['auth/user-not-found', 'auth/wrong-password', 'auth/invalid-credential'].includes(err.code))
        toast.error('Incorrect email or password.')
      else if (err.code === 'auth/too-many-requests')
        toast.error('Too many attempts. Please wait a few minutes.')
      else toast.error(getAuthErrorMessage(err, 'Sign in failed. Please try again.'))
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

// ── Sign Up form ──────────────────────────────────────────
const SignUpForm = ({ defaultReferral }) => {
  const { goView, VIEWS } = useApp()
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', state: '', password: '', confirmPassword: '', referralCode: defaultReferral || '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [showRole, setShowRole] = useState(false)
  const [newUid, setNewUid] = useState(null)
  const [newName, setNewName] = useState('')
  const set = (k, v) => { setForm(p => ({...p, [k]: v})); setErrors(p => ({...p, [k]: ''})) }

  const handle = async () => {
    const errs = validateSignUpForm(form)
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const cred = await registerUser(form.email.trim().toLowerCase(), form.password)
      const uid = cred.user.uid
      await updateDisplayName(cred.user, sanitizeName(form.fullName))
      const myCode = generateReferralCode(sanitizeName(form.fullName))
      let referredBy = null
      if (form.referralCode.trim()) {
        try {
          const ref = await findUserByReferralCode(form.referralCode.trim())
          if (ref) referredBy = ref.id
        } catch (err) {
          console.warn('[signup] referral lookup failed', err)
        }
      }
      await createUser(uid, {
        fullName: sanitizeName(form.fullName), phone: sanitizePhone(form.phone),
        email: form.email.trim().toLowerCase(), state: form.state,
        role: USER_ROLES.USER, kycStatus: 'none', referralCode: myCode,
        referredBy, preferredMode: 'homeowner', fcmToken: null, suspended: false,
      })
      if (referredBy) await createReferral({ referrerId: referredBy, referredId: uid, referredName: sanitizeName(form.fullName), code: form.referralCode.trim().toUpperCase() })
      setNewUid(uid); setNewName(sanitizeName(form.fullName)); setShowRole(true)
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') { setErrors(p => ({...p, email: 'An account with this email already exists'})); toast.error('Email already in use.') }
      else toast.error(getAuthErrorMessage(err, 'Sign up failed. Please try again.'))
    } finally { setLoading(false) }
  }

  const handleRole = async (mode) => {
    if (!newUid) return
    try {
      const { updateUser } = await import('../firebase/db')
      await updateUser(newUid, { preferredMode: mode, role: mode === 'artisan' ? USER_ROLES.PROVIDER_PENDING : USER_ROLES.USER })
      setShowRole(false)
      toast.success('Account created! Welcome to Fix9ja.')
      goView(mode === 'artisan' ? VIEWS.ARTISAN_HOME : VIEWS.HOME)
    } catch { toast.error('Could not save preference. Please try again.') }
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
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">Referral code <span className="font-normal text-ink-4">(optional)</span></label>
          <input type="text" value={form.referralCode} onChange={e => set('referralCode', e.target.value.toUpperCase())}
            placeholder="e.g. FIX-AB1C2D"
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
      {showRole && <RoleModal onSelect={handleRole} userName={newName} />}
    </>
  )
}

// ── Main Auth page ────────────────────────────────────────
const Auth = () => {
  const { goView, VIEWS, viewParams } = useApp()
  const { currentUser } = useAuth()
  const [tab, setTab] = useState(viewParams?.tab || 'signin')
  const [showForgot, setShowForgot] = useState(false)

  useEffect(() => { if (currentUser) goView(VIEWS.HOME) }, [currentUser])

  return (
    <div className="min-h-screen bg-surface flex flex-col">

      {/* Top nav bar */}
      <div className="bg-white border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button onClick={() => goView(VIEWS.LANDING)} className="flex items-center gap-2 text-ink-3 hover:text-ink-2 transition-colors">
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
                <p className="text-sm text-ink-3 text-center mt-5">
                  No account yet?{' '}
                  <button onClick={() => setTab('signup')} className="text-brand font-bold hover:underline">Create one free</button>
                </p>
              </>
            ) : (
              <>
                <div className="mb-6">
                  <h2 className="text-xl font-bold text-ink mb-1">Create your account</h2>
                  <p className="text-sm text-ink-3">Join thousands of Nigerians on Fix9ja</p>
                </div>
                <SignUpForm defaultReferral={viewParams?.referral || ''} />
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
