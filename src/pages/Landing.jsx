import React, { useEffect, useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useProviders } from '../hooks/useProviders'
import ProviderCard from '../components/features/ProviderCard'
import ServiceSearch from '../components/features/ServiceSearch'
import { SERVICE_CATEGORIES_GROUPED } from '../utils/serviceCatalog'
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP, SUPPORT_HOURS, REFERRAL_BONUS, NIGERIAN_STATES } from '../utils/constants'
import { filterProvidersByState, sortProvidersByLocation } from '../utils/location'
import BookingModal from '../components/features/BookingModal'
import { fetchMyBlockedIds } from '../supabase/safety'
import toast from 'react-hot-toast'

// Format the WhatsApp number from constants for display.
// Example: 2349161366544 becomes +234 916 136 6544.
const formatPhone = (digits) => {
  const clean = String(digits || '').replace(/\D/g, '')
  if (clean.length === 13) {
    return `+${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6, 9)} ${clean.slice(9)}`
  }
  return clean ? `+${clean}` : ''
}

// Icons
const IconCheck = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
)
const IconWrench = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
)
const IconUsers = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
)
const IconZap = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
)
const IconShield = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
)
const IconArrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
)
const IconMenu = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
)
const IconClose = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>
)

const Logo = ({ light = false, size = '1.8rem' }) => (
  <span className="flex items-baseline gap-[1px] select-none">
    <span className={`font-serif leading-none ${light ? 'text-white' : 'text-navy'}`} style={{ fontSize: size, fontStyle: 'italic' }}>Fix</span>
    <span className="font-serif leading-none" style={{ fontSize: size, color: '#F5A623', fontStyle: 'italic' }}>9</span>
    <span className={`font-serif leading-none ${light ? 'text-white' : 'text-navy'}`} style={{ fontSize: size, fontStyle: 'italic' }}>ja</span>
  </span>
)

const POPULAR_SEARCHES = ['Electrician', 'Plumber', 'House Cleaner', 'AC Technician']

const Landing = () => {
  const { goView, VIEWS } = useApp()
  const { currentUser, userProfile } = useAuth()
  const { providers, loading: providersLoading, loadError: providersError } = useProviders(null, null)
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [bookingProvider, setBookingProvider] = useState(null)
  const [scope, setScope] = useState('all')
  const [selectedState, setSelectedState] = useState('')
  const [locationTouched, setLocationTouched] = useState(false)
  const [blockedIds, setBlockedIds] = useState([])

  // Blocked artisans stay out of my discovery list.
  // Guests see the normal list. A failed check keeps the list as is.
  useEffect(() => {
    if (!currentUser?.id) { setBlockedIds([]); return undefined }
    let alive = true
    fetchMyBlockedIds(currentUser.id)
      .then((ids) => { if (alive) setBlockedIds(ids) })
      .catch((err) => console.error('[Landing] blocked list failed', err))
    return () => { alive = false }
  }, [currentUser?.id])

  useEffect(() => {
    if (locationTouched) return
    if (userProfile?.state) {
      setSelectedState(userProfile.state)
      setScope('near')
    }
  }, [userProfile?.state, locationTouched])

  const visibleProviders = useMemo(() => {
    const unblocked = providers.filter((p) => !blockedIds.includes(p.id))
    const scoped = scope === 'near' && selectedState
      ? filterProvidersByState(unblocked, selectedState)
      : unblocked
    return sortProvidersByLocation(scoped, { state: selectedState || null })
  }, [providers, blockedIds, scope, selectedState])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const go = (view, params) => {
    setMenuOpen(false)
    goView(view, params)
  }

  const handleBook = (provider) => {
    if (!currentUser || !userProfile) {
      go(VIEWS.AUTH, {
        tab: 'signin',
        reason: 'Sign in to book an artisan.',
      })
      return
    }
    if (provider.id === currentUser.id) {
      toast.error('You cannot book yourself. Pick another artisan.')
      return
    }
    setBookingProvider(provider)
  }

  const navLinks = [
    { label: 'Services',      onClick: () => go(VIEWS.SERVICES) },
    { label: 'How it Works',  onClick: () => go(VIEWS.HOW_IT_WORKS) },
    { label: 'About',         onClick: () => go(VIEWS.ABOUT) },
    { label: 'Contact',       onClick: () => go(VIEWS.CONTACT) },
  ]

  const featureCards = [
    {
      icon: <IconWrench />,
      title: 'Find Skilled Help',
      desc: 'Browse approved electricians, plumbers, carpenters, cleaners plus more. No account needed to look around.',
      action: 'Browse artisans',
      color: '#EEF6EE',
      stroke: '#2A5A27',
      onClick: () => go(VIEWS.SERVICES),
    },
    {
      icon: <IconUsers />,
      title: 'Register as Artisan',
      desc: 'Set up your artisan profile now so customers near you can find you and book you.',
      action: 'Create artisan profile',
      color: '#FEF9EE',
      stroke: '#C89B3C',
      onClick: () => go(VIEWS.AUTH, { tab: 'signup', mode: 'artisan' }),
    },
    {
      icon: <IconZap />,
      title: 'Pay Bills',
      desc: 'Airtime, data, electricity, cable TV plus betting top-ups are coming in a later step.',
      action: 'Sign in for bills',
      color: '#EFF6FF',
      stroke: '#3B82F6',
      onClick: () => go(VIEWS.AUTH, { tab: 'signin', reason: 'Sign in to pay bills. Bill payment opens in a later step.' }),
    },
    {
      icon: <IconShield />,
      title: 'Safer Payment',
      desc: 'After you accept a quote, payment goes into escrow inside Fix9ja before work starts.',
      action: 'How it works',
      color: '#F5F3FF',
      stroke: '#8B5CF6',
      onClick: () => go(VIEWS.HOW_IT_WORKS),
    },
  ]

  const steps = [
    { num: '01', title: 'Browse Artisans', desc: 'Search services or browse approved artisans. No account needed.', onClick: () => go(VIEWS.SERVICES) },
    { num: '02', title: 'Create Free Account', desc: 'Sign up free with your email. Confirm your email to finish.', onClick: () => go(VIEWS.AUTH, { tab: 'signup' }) },
    { num: '03', title: 'Set Up Your Profile', desc: 'Homeowners keep one account. Artisans add a skill profile.', onClick: () => go(VIEWS.AUTH, { tab: 'signup', mode: 'artisan' }) },
    { num: '04', title: 'Book and Chat', desc: 'Send photos plus details. Get a quote. Negotiate in chat.', onClick: () => go(VIEWS.SERVICES) },
  ]

  const categories = Object.entries(SERVICE_CATEGORIES_GROUPED)

  return (
    <div className="min-h-screen bg-white font-sans overflow-x-clip">

      {/* Top contact bar, desktop only */}
      <div className="hidden md:block bg-navy text-white/70 text-xs">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <a href={`mailto:${SUPPORT_EMAIL}`} className="flex items-center min-h-[36px] px-2 hover:text-white transition-colors">
              {SUPPORT_EMAIL}
            </a>
            <a href={`tel:+${SUPPORT_WHATSAPP}`} className="flex items-center min-h-[36px] px-2 hover:text-white transition-colors">
              {formatPhone(SUPPORT_WHATSAPP)}
            </a>
            <span className="px-2">Support: {SUPPORT_HOURS}</span>
          </div>
          <span>Now open for early users in Nigeria</span>
        </div>
      </div>

      {/* Sticky header */}
      <header className={`sticky top-0 z-50 bg-white transition-shadow duration-200 ${scrolled || menuOpen ? 'shadow-md' : 'border-b border-border'}`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => { setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
            className="flex-shrink-0 min-h-[44px] flex items-center"
            aria-label="Fix9ja home"
          >
            <Logo />
          </button>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main">
            {navLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={link.onClick}
                className="text-sm font-semibold text-ink-2 hover:text-brand transition-colors px-3 min-h-[44px]"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => go(VIEWS.AUTH, { tab: 'signin' })}
              className="hidden md:block text-sm font-bold text-ink-2 hover:text-brand transition-colors px-3 min-h-[44px]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => go(VIEWS.AUTH, { tab: 'signup' })}
              className="btn-primary text-sm px-4 sm:px-5 min-h-[44px]"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="md:hidden w-11 h-11 flex items-center justify-center text-ink-2"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <IconClose /> : <IconMenu />}
            </button>
          </div>
        </div>

        {/* Phone menu */}
        {menuOpen && (
          <nav className="md:hidden border-t border-border bg-white px-4 py-2" aria-label="Phone menu">
            {navLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={link.onClick}
                className="w-full text-left text-base font-semibold text-ink-2 min-h-[48px] flex items-center border-b border-border/60 last:border-0"
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => go(VIEWS.AUTH, { tab: 'signin' })}
              className="w-full text-left text-base font-semibold text-ink-2 min-h-[48px] flex items-center border-b border-border/60"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => go(VIEWS.AUTH, { tab: 'signup' })}
              className="btn-primary w-full min-h-[48px] my-3"
            >
              Get Started
            </button>
          </nav>
        )}
      </header>

      {/* Hero */}
      <section style={{ background: 'linear-gradient(135deg, #0A192F 0%, #0d2137 60%, #112d1e 100%)' }} className="py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-10 items-center">

            <div className="text-center md:text-left">
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 mb-6">
                <span className="w-2 h-2 rounded-full bg-brand-light inline-block animate-pulse" />
                <span className="text-xs font-semibold text-white/80">Now open for early users</span>
              </div>

              <h1 className="font-serif text-hero text-white mb-4 leading-[1.1]">
                Your Home,{' '}
                <span style={{ color: '#F5A623', fontStyle: 'italic' }}>Completely</span>{' '}
                Sorted
              </h1>

              <p className="text-base text-white/70 mb-6 max-w-md mx-auto md:mx-0 leading-relaxed">
                Find approved artisans for work around your home. Browse free first.
                Create an account when you are ready.
              </p>

              {/* Guest service search */}
              <div className="max-w-md mx-auto md:mx-0 text-left">
                <ServiceSearch
                  placeholder="Search services"
                  showSubmitButton
                  onSelect={(skill) => go(VIEWS.SERVICES, { skill })}
                  onSearchSubmit={(text) => go(VIEWS.SERVICES, { search: text })}
                />
                <div className="flex flex-wrap gap-2 mt-3 justify-center md:justify-start">
                  {POPULAR_SEARCHES.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => go(VIEWS.SERVICES, { skill })}
                      className="text-xs font-semibold text-white/85 border border-white/25 rounded-full px-3 min-h-[36px] hover:border-white/60 transition-colors"
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>

              <ul className="flex flex-col gap-2 mt-7 mb-7 text-left max-w-xs mx-auto md:mx-0">
                {[
                  'Approved artisan profiles only',
                  'Browse without an account',
                  'Free to create an account',
                  `Support ${SUPPORT_HOURS}`,
                ].map((pt) => (
                  <li key={pt} className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-brand/20 flex items-center justify-center flex-shrink-0">
                      <IconCheck />
                    </span>
                    <span className="text-sm text-white/80">{pt}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => go(VIEWS.AUTH, { tab: 'signup' })}
                className="btn-primary px-8 py-3.5 min-h-[48px] text-base inline-flex items-center gap-2 justify-center"
              >
                Get Started Free <IconArrow />
              </button>
            </div>

            {/* What works today. Honest early stage panel in place of stats. */}
            <div className="bg-white/10 border border-white/15 rounded-lg p-5 sm:p-6 backdrop-blur-sm">
              <p className="text-sm font-bold text-white uppercase tracking-widest mb-4">What you can do today</p>
              <div className="flex flex-col gap-2">
                {[
                  { label: 'Browse approved artisans', note: 'No account needed', onClick: () => go(VIEWS.SERVICES) },
                  { label: 'Create a free account', note: 'For homeowners plus artisans', onClick: () => go(VIEWS.AUTH, { tab: 'signup' }) },
                  { label: 'Set up an artisan profile', note: 'Get listed for customers', onClick: () => go(VIEWS.AUTH, { tab: 'signup', mode: 'artisan' }) },
                  { label: 'Read how Fix9ja works', note: 'Booking plus payment come next', onClick: () => go(VIEWS.HOW_IT_WORKS) },
                ].map((row) => (
                  <button
                    key={row.label}
                    type="button"
                    onClick={row.onClick}
                    className="w-full flex items-center justify-between gap-3 text-left bg-white/5 hover:bg-white/10 border border-white/10 rounded-md px-4 min-h-[56px] py-2 transition-colors"
                  >
                    <span>
                      <span className="block text-sm font-bold text-white">{row.label}</span>
                      <span className="block text-xs text-white/60">{row.note}</span>
                    </span>
                    <span className="text-white/70 flex-shrink-0"><IconArrow /></span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-white/60 leading-relaxed mt-4">
                Fix9ja is growing step by step. Booking, chat, wallet plus bill payment open in later steps.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Category tiles from the real service catalog */}
      <section className="py-14 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <p className="text-sm font-bold text-brand uppercase tracking-widest mb-2">Services</p>
            <h2 className="text-2xl md:text-3xl font-bold text-ink">What do you need done?</h2>
            <p className="text-sm text-ink-3 mt-2">Tap a category to see approved artisans in that group.</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {categories.map(([category, items]) => (
              <button
                key={category}
                type="button"
                onClick={() => go(VIEWS.SERVICES, { category })}
                className="text-left bg-surface border border-border rounded-md p-4 min-h-[96px] hover:border-brand/50 hover:shadow-md active:scale-[0.98] transition-all"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="text-base font-bold text-ink">{category}</span>
                  <span className="text-brand flex-shrink-0"><IconArrow /></span>
                </span>
                <span className="block text-xs text-ink-3 mt-1 leading-relaxed">
                  {items.slice(0, 2).map((s) => s.label).join(', ')}
                  {items.length > 2 ? ` plus ${items.length - 2} more` : ''}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => go(VIEWS.SERVICES)}
              className="text-left bg-navy border border-navy rounded-md p-4 min-h-[96px] hover:shadow-md active:scale-[0.98] transition-all"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="text-base font-bold text-white">See All Services</span>
                <span className="text-gold flex-shrink-0"><IconArrow /></span>
              </span>
              <span className="block text-xs text-white/70 mt-1 leading-relaxed">
                Browse every approved artisan on Fix9ja.
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Approved artisans. Real profiles only. */}
      <section className="py-14 bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-8">
            <div>
              <p className="text-sm font-bold text-brand uppercase tracking-widest mb-2">Approved Artisans</p>
              <h2 className="text-2xl md:text-3xl font-bold text-ink">Meet artisans on Fix9ja</h2>
            </div>
            <button
              type="button"
              onClick={() => go(VIEWS.SERVICES)}
              className="text-sm font-bold text-brand min-h-[44px] px-2 inline-flex items-center gap-1 hover:underline"
            >
              See all artisans <IconArrow />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 mb-6">
            <div className="flex bg-white border border-border rounded-full p-1 flex-1" role="tablist" aria-label="Artisan location">
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'near'}
                disabled={!selectedState}
                onClick={() => { setLocationTouched(true); setScope('near') }}
                className={`flex-1 min-h-[44px] rounded-full text-sm font-bold transition-all disabled:opacity-40 ${scope === 'near' ? 'bg-navy text-white' : 'text-ink-3'}`}
              >
                Near me{selectedState ? ` (${selectedState})` : ''}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'all'}
                onClick={() => { setLocationTouched(true); setScope('all') }}
                className={`flex-1 min-h-[44px] rounded-full text-sm font-bold transition-all ${scope === 'all' ? 'bg-navy text-white' : 'text-ink-3'}`}
              >
                All Nigeria
              </button>
            </div>
            <select
              className="input-field sm:w-56 min-h-[44px]"
              value={selectedState}
              onChange={(e) => {
                setLocationTouched(true)
                setSelectedState(e.target.value)
                if (e.target.value) setScope('near')
              }}
              aria-label="Your state"
            >
              <option value="">Select your state</option>
              {NIGERIAN_STATES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>

          {providersLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Loading artisans">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white border border-border rounded-md p-4 animate-pulse">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-14 h-14 rounded-full bg-surface" />
                    <div className="flex-1">
                      <div className="h-4 bg-surface rounded w-2/3 mb-2" />
                      <div className="h-3 bg-surface rounded w-1/2" />
                    </div>
                  </div>
                  <div className="h-11 bg-surface rounded-full" />
                </div>
              ))}
            </div>
          ) : providersError ? (
            <div className="bg-white border border-border rounded-md p-6 text-center">
              <p className="text-base font-bold text-ink mb-1">Artisans could not load</p>
              <p className="text-sm text-ink-3 mb-4">{providersError}</p>
              <button type="button" onClick={() => go(VIEWS.SERVICES)} className="btn-primary px-6 min-h-[44px]">
                Browse Services
              </button>
            </div>
          ) : visibleProviders.length === 0 ? (
            <div className="bg-white border border-border rounded-md p-6 sm:p-8 text-center">
              <p className="text-lg font-bold text-ink mb-2">
                {scope === 'near' && selectedState
                  ? `No approved artisans in ${selectedState} yet`
                  : 'No approved artisans yet'}
              </p>
              <p className="text-sm text-ink-3 leading-relaxed max-w-md mx-auto mb-5">
                {scope === 'near' && selectedState
                  ? 'You can look across All Nigeria or set up your own artisan profile.'
                  : 'Fix9ja is still early. Approved artisan profiles will show here as skilled workers join.'}
              </p>
              {scope === 'near' && selectedState && (
                <button
                  type="button"
                  onClick={() => { setLocationTouched(true); setScope('all') }}
                  className="btn-primary px-8 min-h-[48px] mb-4"
                >
                  See All Nigeria
                </button>
              )}
              <div className="flex flex-wrap gap-2 justify-center mb-6">
                {categories.slice(0, 6).map(([category]) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => go(VIEWS.SERVICES, { category })}
                    className="text-sm font-semibold text-ink-2 border border-border rounded-full px-4 min-h-[44px] hover:border-brand/50 transition-colors"
                  >
                    {category}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(VIEWS.AUTH, { tab: 'signup', mode: 'artisan' })}
                className="btn-primary px-8 min-h-[48px]"
              >
                Become an Artisan
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleProviders.slice(0, 6).map((provider) => (
                <ProviderCard
                  key={provider.id}
                  provider={provider}
                  onViewProfile={() => go(VIEWS.ARTISAN_PROFILE, { provider })}
                  onBook={() => handleBook(provider)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Feature cards. Every card goes somewhere clear. */}
      <section className="py-14 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-sm font-bold text-brand uppercase tracking-widest mb-2">What We Offer</p>
            <h2 className="text-2xl md:text-3xl font-bold text-ink">Everything your home needs</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featureCards.map((svc) => (
              <button
                key={svc.title}
                type="button"
                onClick={svc.onClick}
                className="text-left bg-white rounded-md border border-border p-6 hover:shadow-md hover:border-brand/40 active:scale-[0.99] transition-all group"
              >
                <span
                  className="w-14 h-14 rounded-md flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                  style={{ background: svc.color, color: svc.stroke }}
                >
                  {svc.icon}
                </span>
                <span className="block text-base font-bold text-ink mb-2">{svc.title}</span>
                <span className="block text-sm text-ink-3 leading-relaxed mb-4">{svc.desc}</span>
                <span className="flex items-center gap-1 text-sm font-bold text-brand">
                  {svc.action} <IconArrow />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-14 bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-sm font-bold text-brand uppercase tracking-widest mb-2">Simple Process</p>
            <h2 className="text-2xl md:text-3xl font-bold text-ink">How Fix9ja works</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step) => (
              <button
                key={step.num}
                type="button"
                onClick={step.onClick}
                className="text-center bg-white border border-border rounded-md p-6 hover:shadow-md hover:border-brand/40 active:scale-[0.99] transition-all"
              >
                <span className="w-14 h-14 rounded-full bg-navy text-white font-bold text-base flex items-center justify-center mx-auto mb-4">
                  {step.num}
                </span>
                <span className="block text-base font-bold text-ink mb-2">{step.title}</span>
                <span className="block text-sm text-ink-3 leading-relaxed">{step.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Referral banner */}
      <section className="py-12 bg-brand">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
            <div>
              <h3 className="text-xl md:text-2xl font-bold text-white mb-1">
                Refer a friend, earn{' '}
                <span style={{ color: '#F5A623' }}>₦{REFERRAL_BONUS}</span> each!
              </h3>
              <p className="text-sm text-white/80">
                Share your code after sign up. You plus your friend each get ₦{REFERRAL_BONUS} when they join with your code.
              </p>
            </div>
            <button
              type="button"
              onClick={() => go(VIEWS.AUTH, { tab: 'signup' })}
              className="flex-shrink-0 bg-white text-brand font-bold px-8 min-h-[48px] rounded-full hover:bg-white/90 transition-colors whitespace-nowrap"
            >
              Create Free Account
            </button>
          </div>
        </div>
      </section>

      {/* Early stage honesty in place of reviews */}
      <section className="py-14 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <p className="text-sm font-bold text-brand uppercase tracking-widest mb-2">Early Days</p>
              <h2 className="text-2xl md:text-3xl font-bold text-ink mb-3">Built for Nigeria. Growing step by step.</h2>
              <p className="text-sm text-ink-3 leading-relaxed mb-4">
                Fix9ja is new. Accounts, artisan profiles, booking plus chat work today.
                Escrow payment, wallet plus bill payment come in later steps.
                We would rather tell you plainly than promise what is not ready.
              </p>
              <p className="text-sm text-ink-3 leading-relaxed">
                Join early as a homeowner or as a skilled worker.
                Book an artisan near you or get found by customers near you.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {[
                { title: 'For homeowners', desc: 'Browse approved artisans now. Create a free account and book an artisan near you.', onClick: () => go(VIEWS.SERVICES), action: 'Browse artisans' },
                { title: 'For artisans', desc: 'Add your skill profile now so customers can find you here.', onClick: () => go(VIEWS.AUTH, { tab: 'signup', mode: 'artisan' }), action: 'Register as artisan' },
                { title: 'Questions first?', desc: `Talk to support ${SUPPORT_HOURS}.`, onClick: () => go(VIEWS.CONTACT), action: 'Contact us' },
              ].map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.onClick}
                  className="text-left bg-surface border border-border rounded-md p-5 hover:border-brand/40 hover:shadow-md active:scale-[0.99] transition-all"
                >
                  <span className="block text-base font-bold text-ink mb-1">{card.title}</span>
                  <span className="block text-sm text-ink-3 leading-relaxed mb-3">{card.desc}</span>
                  <span className="flex items-center gap-1 text-sm font-bold text-brand">
                    {card.action} <IconArrow />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="py-14 bg-navy">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">Ready to get started?</h2>
          <p className="text-base text-white/70 mb-8 max-w-md mx-auto">
            Browse artisans free or create your account in a few minutes.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => go(VIEWS.SERVICES)}
              className="btn-primary px-8 min-h-[48px] text-base"
            >
              Find an Artisan
            </button>
            <button
              type="button"
              onClick={() => go(VIEWS.AUTH, { tab: 'signup', mode: 'artisan' })}
              className="px-8 min-h-[48px] text-base font-bold text-white border-2 border-white/30 rounded-full hover:border-white/60 transition-colors"
            >
              Register as Artisan
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy border-t border-white/10 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div className="sm:col-span-2 md:col-span-1">
              <div className="mb-3">
                <Logo light size="1.5rem" />
              </div>
              <p className="text-xs text-white/50 leading-relaxed">
                A Nigerian home services platform in its early stage.
                Browse approved artisans or list your own skill.
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-white/70 uppercase tracking-widest mb-2">Platform</p>
              {[
                { label: 'Find an Artisan',     onClick: () => go(VIEWS.SERVICES) },
                { label: 'Register as Artisan', onClick: () => go(VIEWS.AUTH, { tab: 'signup', mode: 'artisan' }) },
                { label: 'Pay Bills',           onClick: () => go(VIEWS.AUTH, { tab: 'signin', reason: 'Sign in to pay bills. Bill payment opens in a later step.' }) },
                { label: 'How it Works',        onClick: () => go(VIEWS.HOW_IT_WORKS) },
              ].map((l) => (
                <button key={l.label} type="button" onClick={l.onClick} className="flex items-center text-left text-sm text-white/60 min-h-[44px] py-1 hover:text-white transition-colors">
                  {l.label}
                </button>
              ))}
            </div>
            <div>
              <p className="text-xs font-bold text-white/70 uppercase tracking-widest mb-2">Company</p>
              {[
                { label: 'About Us',         onClick: () => go(VIEWS.ABOUT) },
                { label: 'Contact',          onClick: () => go(VIEWS.CONTACT) },
                { label: 'Privacy Policy',   onClick: () => go(VIEWS.PRIVACY) },
                { label: 'Terms of Service', onClick: () => go(VIEWS.TERMS) },
              ].map((l) => (
                <button key={l.label} type="button" onClick={l.onClick} className="flex items-center text-left text-sm text-white/60 min-h-[44px] py-1 hover:text-white transition-colors">
                  {l.label}
                </button>
              ))}
            </div>
            <div>
              <p className="text-xs font-bold text-white/70 uppercase tracking-widest mb-2">Support</p>
              <a href={`mailto:${SUPPORT_EMAIL}`} className="flex items-center text-sm text-white/60 min-h-[44px] py-1 hover:text-white transition-colors break-all">
                {SUPPORT_EMAIL}
              </a>
              <a href={`tel:+${SUPPORT_WHATSAPP}`} className="flex items-center text-sm text-white/60 min-h-[44px] py-1 hover:text-white transition-colors">
                {formatPhone(SUPPORT_WHATSAPP)}
              </a>
              <a
                href={`https://wa.me/${SUPPORT_WHATSAPP}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center text-sm text-white/60 min-h-[44px] py-1 hover:text-white transition-colors"
              >
                Chat on WhatsApp
              </a>
              <p className="text-xs text-white/40 mt-2">{SUPPORT_HOURS}</p>
            </div>
          </div>
          <div className="border-t border-white/10 pt-6 text-center">
            <p className="text-xs text-white/30">2026 Fix9ja Technologies Ltd. All rights reserved.</p>
          </div>
        </div>
      </footer>

      <BookingModal
        open={Boolean(bookingProvider)}
        onClose={() => setBookingProvider(null)}
        provider={bookingProvider}
      />
    </div>
  )
}

export default Landing
