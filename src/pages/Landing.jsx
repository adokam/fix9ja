import React, { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'

// ── Icons ──────────────────────────────────────────────────
const IconMenu = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
  </svg>
)
const IconClose = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
)
const IconCheck = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2A5A27" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
)
const IconStar = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="#F5A623" stroke="#F5A623" strokeWidth="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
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

// ── Data ────────────────────────────────────────────────────
const NAV_LINKS = ['Home', 'Services', 'How It Works', 'Pricing', 'Contact']

const SERVICES = [
  { icon: <IconWrench />, title: 'Find Skilled Help', desc: 'Verified electricians, plumbers, carpenters, cleaners and more near you.', color: '#EEF6EE', stroke: '#2A5A27' },
  { icon: <IconUsers />, title: 'Register as Artisan', desc: 'Join thousands of skilled workers earning daily on Fix9ja.', color: '#FEF9EE', stroke: '#C89B3C' },
  { icon: <IconZap />, title: 'Pay Bills Instantly', desc: 'Airtime, data, NEPA, cable TV and betting top-ups in seconds.', color: '#EFF6FF', stroke: '#3B82F6' },
  { icon: <IconShield />, title: 'Escrow Protection', desc: 'Your money is held safely until you confirm the job is done.', color: '#F5F3FF', stroke: '#8B5CF6' },
]

const STEPS = [
  { num: '01', title: 'Create Account', desc: 'Sign up free in under 2 minutes.' },
  { num: '02', title: 'Find an Artisan', desc: 'Browse verified professionals near you.' },
  { num: '03', title: 'Chat and Book', desc: 'Agree on price through the app.' },
  { num: '04', title: 'Pay and Confirm', desc: 'Pay securely, confirm when done.' },
]

const TESTIMONIALS = [
  { name: 'Amaka O.', city: 'Abuja', text: 'Fixed my faulty wiring in 2 hours. The escrow payment made me feel totally safe. Will definitely use Fix9ja again.', rating: 5 },
  { name: 'Tunde B.', city: 'Lagos', text: 'I got three plumbers to quote within minutes. The best part is I paid through the app and only released money when satisfied.', rating: 5 },
  { name: 'Ngozi E.', city: 'Port Harcourt', text: 'As a house cleaner, Fix9ja has given me steady work. I now earn more than I ever did on my own.', rating: 5 },
]

// ── Component ───────────────────────────────────────────────
const Landing = () => {
  const { goView, VIEWS } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-white font-sans overflow-x-hidden">

      {/* ══════════════════════════════════════
          TOP CONTACT BAR (desktop only)
      ══════════════════════════════════════ */}
      <div className="hidden md:block bg-navy text-white/70 text-xs py-2 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span>info@fix9ja.com</span>
            <span>+234 916 136 6544</span>
          </div>
          <span>Nigeria's #1 Home Services Platform</span>
        </div>
      </div>

      {/* ══════════════════════════════════════
          NAVBAR
      ══════════════════════════════════════ */}
      <nav className={`sticky top-0 z-50 bg-white transition-shadow duration-200 ${scrolled ? 'shadow-md' : 'border-b border-border'}`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">

          {/* Logo */}
          <button onClick={() => setMenuOpen(false)} className="flex items-baseline gap-[1px] select-none flex-shrink-0">
            <span className="font-serif text-[1.8rem] leading-none text-navy" style={{ fontStyle: 'italic' }}>Fix</span>
            <span className="font-serif text-[1.8rem] leading-none" style={{ color: '#F5A623', fontStyle: 'italic' }}>9</span>
            <span className="font-serif text-[1.8rem] leading-none text-navy" style={{ fontStyle: 'italic' }}>ja</span>
          </button>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <button key={link} className="text-sm font-semibold text-ink-2 hover:text-brand transition-colors">
                {link}
              </button>
            ))}
          </div>

          {/* Desktop CTA buttons */}
          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={() => goView(VIEWS.AUTH, { tab: 'signin' })}
              className="text-sm font-bold text-ink-2 hover:text-brand transition-colors px-4 py-2"
            >
              Sign In
            </button>
            <button
              onClick={() => goView(VIEWS.AUTH, { tab: 'signup' })}
              className="btn-primary text-sm px-5 py-2 min-h-[38px]"
            >
              Get Started Free
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="md:hidden w-10 h-10 flex items-center justify-center text-ink rounded-sm hover:bg-surface transition-colors"
          >
            {menuOpen ? <IconClose /> : <IconMenu />}
          </button>
        </div>

        {/* Mobile menu dropdown */}
        {menuOpen && (
          <div className="md:hidden bg-white border-t border-border px-4 pb-4 shadow-lg">
            <div className="flex flex-col gap-1 pt-2">
              {NAV_LINKS.map((link) => (
                <button
                  key={link}
                  onClick={() => setMenuOpen(false)}
                  className="text-base font-semibold text-ink-2 hover:text-brand text-left py-3 border-b border-border/50 transition-colors"
                >
                  {link}
                </button>
              ))}
              <div className="flex flex-col gap-2 pt-3">
                <button
                  onClick={() => { setMenuOpen(false); goView(VIEWS.AUTH, { tab: 'signin' }) }}
                  className="btn-outline w-full py-3"
                >
                  Sign In
                </button>
                <button
                  onClick={() => { setMenuOpen(false); goView(VIEWS.AUTH, { tab: 'signup' }) }}
                  className="btn-primary w-full py-3"
                >
                  Get Started Free
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* ══════════════════════════════════════
          HERO SECTION
      ══════════════════════════════════════ */}
      <section style={{ background: 'linear-gradient(135deg, #0A192F 0%, #0d2137 60%, #112d1e 100%)' }} className="py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-10 items-center">

            {/* Left: text */}
            <div className="text-center md:text-left">
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 mb-6">
                <span className="w-2 h-2 rounded-full bg-brand-light inline-block animate-pulse" />
                <span className="text-xs font-semibold text-white/80">Trusted by 10,000+ Nigerians</span>
              </div>

              <h1 className="font-serif text-hero text-white mb-4 leading-[1.1]">
                Your Home,{' '}
                <span style={{ color: '#F5A623', fontStyle: 'italic' }}>Completely</span>{' '}
                Sorted
              </h1>

              <p className="text-base text-white/70 mb-8 max-w-md mx-auto md:mx-0 leading-relaxed">
                Book verified electricians, plumbers, cleaners and more. Pay your bills. All in one place. Safe. Fast. Nigerian.
              </p>

              {/* Trust checklist */}
              <ul className="flex flex-col gap-2 mb-8 text-left max-w-xs mx-auto md:mx-0">
                {['Verified artisans only', 'Escrow payment protection', '10% commission, no hidden fees', 'Support 7 days a week'].map((pt) => (
                  <li key={pt} className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-brand/20 flex items-center justify-center flex-shrink-0">
                      <IconCheck />
                    </span>
                    <span className="text-sm text-white/80">{pt}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
                <button
                  onClick={() => goView(VIEWS.AUTH, { tab: 'signup' })}
                  className="btn-primary px-8 py-3.5 text-base flex items-center gap-2 justify-center"
                >
                  Get Started Free <IconArrow />
                </button>
                <button
                  onClick={() => goView(VIEWS.AUTH, { tab: 'signin' })}
                  className="px-8 py-3.5 text-base font-bold text-white border-2 border-white/30 rounded-full hover:border-white/60 transition-colors"
                >
                  Sign In
                </button>
              </div>
            </div>

            {/* Right: stats cards */}
            <div className="hidden md:grid grid-cols-2 gap-4">
              {[
                { label: 'Verified Artisans', value: '2,400+' },
                { label: 'Jobs Completed', value: '18,000+' },
                { label: 'Happy Customers', value: '10,000+' },
                { label: 'Cities Covered', value: '36 States' },
              ].map((stat) => (
                <div key={stat.label} className="bg-white/10 border border-white/15 rounded-md p-5 text-center backdrop-blur-sm">
                  <p className="text-2xl font-bold text-white mb-1">{stat.value}</p>
                  <p className="text-xs text-white/60 font-semibold uppercase tracking-wider">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          SERVICES SECTION
      ══════════════════════════════════════ */}
      <section className="py-16 bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-sm font-bold text-brand uppercase tracking-widest mb-2">What We Offer</p>
            <h2 className="text-2xl md:text-3xl font-bold text-ink">Everything your home needs</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SERVICES.map((svc) => (
              <div key={svc.title} className="bg-white rounded-md border border-border p-6 hover:shadow-md transition-shadow group">
                <div
                  className="w-14 h-14 rounded-md flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                  style={{ background: svc.color, color: svc.stroke }}
                >
                  {svc.icon}
                </div>
                <h3 className="text-base font-bold text-ink mb-2">{svc.title}</h3>
                <p className="text-sm text-ink-3 leading-relaxed">{svc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          HOW IT WORKS
      ══════════════════════════════════════ */}
      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-sm font-bold text-brand uppercase tracking-widest mb-2">Simple Process</p>
            <h2 className="text-2xl md:text-3xl font-bold text-ink">How Fix9ja works</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step, i) => (
              <div key={step.num} className="text-center relative">
                {/* Connector line (desktop) */}
                {i < STEPS.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-[60%] w-[80%] h-px bg-border z-0" />
                )}
                <div className="relative z-10 w-16 h-16 rounded-full bg-navy text-white font-bold text-lg flex items-center justify-center mx-auto mb-4">
                  {step.num}
                </div>
                <h3 className="text-base font-bold text-ink mb-2">{step.title}</h3>
                <p className="text-sm text-ink-3">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          REFERRAL BANNER
      ══════════════════════════════════════ */}
      <section className="py-12 bg-brand">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
            <div>
              <h3 className="text-xl md:text-2xl font-bold text-white mb-1">
                Refer a friend, earn{' '}
                <span style={{ color: '#F5A623' }}>N500</span> each!
              </h3>
              <p className="text-sm text-white/80">Both you and your friend get N500 credited instantly when they sign up with your code.</p>
            </div>
            <button
              onClick={() => goView(VIEWS.AUTH, { tab: 'signup' })}
              className="flex-shrink-0 bg-white text-brand font-bold px-8 py-3.5 rounded-full hover:bg-white/90 transition-colors whitespace-nowrap"
            >
              Create Free Account
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          TESTIMONIALS
      ══════════════════════════════════════ */}
      <section className="py-16 bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-sm font-bold text-brand uppercase tracking-widest mb-2">Reviews</p>
            <h2 className="text-2xl md:text-3xl font-bold text-ink">What Nigerians are saying</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-white rounded-md border border-border p-6">
                <div className="flex items-center gap-1 mb-3">
                  {Array.from({ length: t.rating }).map((_, i) => <IconStar key={i} />)}
                </div>
                <p className="text-sm text-ink-2 italic leading-relaxed mb-4">"{t.text}"</p>
                <div>
                  <p className="text-sm font-bold text-ink">{t.name}</p>
                  <p className="text-xs text-ink-4">{t.city}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          FINAL CTA
      ══════════════════════════════════════ */}
      <section className="py-16 bg-navy">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">Ready to get started?</h2>
          <p className="text-base text-white/70 mb-8 max-w-md mx-auto">Join thousands of Nigerians already using Fix9ja to get work done and earn money.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => goView(VIEWS.AUTH, { tab: 'signup' })}
              className="btn-primary px-8 py-3.5 text-base"
            >
              Create Free Account
            </button>
            <button
              onClick={() => goView(VIEWS.AUTH, { tab: 'signup' })}
              className="px-8 py-3.5 text-base font-bold text-white border-2 border-white/30 rounded-full hover:border-white/60 transition-colors"
            >
              Register as Artisan
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          FOOTER
      ══════════════════════════════════════ */}
      <footer className="bg-navy border-t border-white/10 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div className="sm:col-span-2 md:col-span-1">
              <div className="flex items-baseline gap-[1px] mb-3 select-none">
                <span className="font-serif text-[1.5rem] leading-none text-white" style={{ fontStyle: 'italic' }}>Fix</span>
                <span className="font-serif text-[1.5rem] leading-none" style={{ color: '#F5A623', fontStyle: 'italic' }}>9</span>
                <span className="font-serif text-[1.5rem] leading-none text-white" style={{ fontStyle: 'italic' }}>ja</span>
              </div>
              <p className="text-xs text-white/50 leading-relaxed">Nigeria's trusted home services and bill payment platform. CAC Registered.</p>
            </div>
            <div>
              <p className="text-xs font-bold text-white/70 uppercase tracking-widest mb-3">Platform</p>
              {['Find Artisan', 'Register as Artisan', 'Pay Bills', 'How it Works'].map((l) => (
                <p key={l} className="text-sm text-white/50 mb-2 hover:text-white/80 cursor-pointer transition-colors">{l}</p>
              ))}
            </div>
            <div>
              <p className="text-xs font-bold text-white/70 uppercase tracking-widest mb-3">Company</p>
              {['About Us', 'Contact', 'Privacy Policy', 'Terms of Service'].map((l) => (
                <p key={l} className="text-sm text-white/50 mb-2 hover:text-white/80 cursor-pointer transition-colors">{l}</p>
              ))}
            </div>
            <div>
              <p className="text-xs font-bold text-white/70 uppercase tracking-widest mb-3">Support</p>
              <p className="text-sm text-white/50 mb-2">info@fix9ja.com</p>
              <p className="text-sm text-white/50 mb-2">+234 916 136 6544</p>
              <p className="text-xs text-white/30 mt-4">Mon - Sat: 8am - 8pm</p>
            </div>
          </div>
          <div className="border-t border-white/10 pt-6 text-center">
            <p className="text-xs text-white/30">2026 Fix9ja Technologies Ltd. All rights reserved.</p>
          </div>
        </div>
      </footer>

    </div>
  )
}

export default Landing
