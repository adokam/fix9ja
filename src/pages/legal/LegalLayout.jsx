import React from 'react'
import AppShell from '../../components/layout/AppShell'
import PageHeader from '../../components/layout/PageHeader'
import { useApp } from '../../context/AppContext'

/**
 * LegalLayout. Shared chrome for every legal or info page.
 * Pages are Terms, Privacy, How It Works, About plus Contact.
 * Signed in users reach them from the account screen.
 * Guests reach them from the landing footer or header.
 * AppShell does not require auth, so both groups can read them.
 *
 * Props:
 *   title    - header bar title
 *   subtitle - optional short line under the title in the hero band
 *   updated  - optional "Last Updated" string
 *   children - page body
 */
const LegalLayout = ({ title, subtitle, updated, children }) => {
  const { goView, VIEWS } = useApp()

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back()
    } else {
      goView(VIEWS.LANDING)
    }
  }

  return (
    <AppShell hideNav>
      <PageHeader title={title} onBack={goBack} />
      <article className="px-content py-5 max-w-2xl mx-auto lg:max-w-3xl pb-10">

        {/* Hero band in the same navy style as the landing page */}
        <div
          className="rounded-lg p-5 sm:p-7 mb-5"
          style={{ background: 'linear-gradient(135deg, #0A192F 0%, #0d2137 60%, #112d1e 100%)' }}
        >
          <button
            type="button"
            onClick={goBack}
            className="text-sm font-bold text-white/80 hover:text-white min-h-[44px] inline-flex items-center gap-1 mb-2"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back
          </button>
          <h1 className="font-serif text-2xl sm:text-3xl text-white leading-tight">{title}</h1>
          {subtitle && (
            <p className="text-sm text-white/70 leading-relaxed mt-2 max-w-lg">{subtitle}</p>
          )}
          {updated && (
            <p className="text-xs text-white/50 mt-3">Last Updated: {updated}</p>
          )}
        </div>

        {/* Body card */}
        <div className="card p-5 sm:p-7">
          <div className="legal-body flex flex-col gap-4 text-[0.95rem] leading-relaxed text-ink-2">
            {children}
          </div>
        </div>

        {/* Bottom actions */}
        <div className="flex flex-col sm:flex-row gap-3 mt-5">
          <button
            type="button"
            onClick={goBack}
            className="flex-1 border border-border bg-white rounded-full min-h-[48px] text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => goView(VIEWS.SERVICES)}
            className="flex-1 btn-primary min-h-[48px] text-sm"
          >
            Find an Artisan
          </button>
        </div>
      </article>
    </AppShell>
  )
}

/** Section heading used inside every legal page. */
export const LegalH2 = ({ children }) => (
  <h2 className="text-lg font-bold text-ink mt-5 mb-1 flex items-center gap-2.5 first:mt-0">
    <span className="w-1.5 h-6 rounded-full bg-brand flex-shrink-0" aria-hidden="true" />
    <span>{children}</span>
  </h2>
)

/** Sub heading used inside a legal section. */
export const LegalH3 = ({ children }) => (
  <h3 className="font-bold text-ink mt-2">{children}</h3>
)

/** Bulleted list helper with clear markers. */
export const LegalList = ({ items }) => (
  <ul className="flex flex-col gap-2">
    {items.map((it, i) => (
      <li key={i} className="flex items-start gap-2.5">
        <span className="w-5 h-5 rounded-full bg-green-lt text-brand flex items-center justify-center flex-shrink-0 mt-0.5">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
        <span>{it}</span>
      </li>
    ))}
  </ul>
)

/** Highlight card used for key points inside legal pages. */
export const LegalCard = ({ title, children }) => (
  <div className="rounded-md border border-border bg-surface p-5">
    {title && <p className="text-sm font-bold text-ink mb-2">{title}</p>}
    <div className="text-sm text-ink-2 leading-relaxed flex flex-col gap-2">{children}</div>
  </div>
)

export default LegalLayout
