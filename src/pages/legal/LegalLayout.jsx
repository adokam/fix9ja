import React from 'react'
import AppShell from '../../components/layout/AppShell'
import PageHeader from '../../components/layout/PageHeader'

/**
 * LegalLayout — shared chrome for every legal / info page (Terms, Privacy,
 * How It Works, About, Contact). Accessible to both signed-in users (from
 * the Account menu) and unauthenticated visitors (from the landing footer)
 * because AppShell does not require auth.
 *
 * Props:
 *   title     — header bar title
 *   updated   — optional "Last Updated" string
 *   children  — page body
 */
const LegalLayout = ({ title, updated, children }) => (
  <AppShell hideNav>
    <PageHeader title={title} onBack={() => window.history.back()} />
    <article className="px-content py-6 max-w-2xl mx-auto lg:max-w-3xl">
      {updated && (
        <p className="text-xs text-ink-4 mb-6 italic">Last Updated: {updated}</p>
      )}
      <div className="legal-body flex flex-col gap-4 text-[0.95rem] leading-relaxed text-ink-2">
        {children}
      </div>
    </article>
  </AppShell>
)

/** Section heading used inside every legal page. */
export const LegalH2 = ({ children }) => (
  <h2 className="text-lg font-bold text-ink mt-4 mb-1">{children}</h2>
)

/** Bulleted list helper. */
export const LegalList = ({ items }) => (
  <ul className="list-disc pl-5 flex flex-col gap-1.5 text-ink-2">
    {items.map((it, i) => <li key={i}>{it}</li>)}
  </ul>
)

export default LegalLayout