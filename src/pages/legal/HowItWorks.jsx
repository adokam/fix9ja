import React from 'react'
import LegalLayout, { LegalH2, LegalCard } from './LegalLayout'
import { useApp } from '../../context/AppContext'

const STEPS = [
  { num: '1', title: 'Create an Account',
    body: 'Sign up on Fix9ja as a homeowner or service provider. Users complete identity verification to help create a safer plus more trusted marketplace.' },
  { num: '2', title: 'Find a Service Provider',
    body: 'Enter your location plus browse available artisans plus service professionals near you. You can find professionals across various categories including electricians, plumbers, carpenters, painters, cleaners, mechanics, welders, solar technicians, CCTV installers, vulcanizers, air conditioning technicians plus many more.' },
  { num: '3', title: 'Start a Conversation',
    body: "Open the artisan's profile plus start a chat. Discuss your project requirements, ask questions, send photos plus use voice notes when necessary to explain the work you need done." },
  { num: '4', title: 'Receive a Quotation',
    body: 'The artisan reviews your requirements plus sends a quotation through the platform. The quotation contains the agreed service details plus cost of the project.' },
  { num: '5', title: 'Secure Your Payment',
    body: "If you accept the quotation, payment is made through Fix9ja's secure escrow system. Your money is safely held by Fix9ja plus is not immediately released to the artisan. The artisan receives confirmation that payment has been secured plus can begin work." },
  { num: '6', title: 'Job Execution',
    body: 'The artisan carries out the agreed work according to the project requirements. Both parties can continue communicating through the platform throughout the project.' },
  { num: '7', title: 'Confirm Completion',
    body: 'Once the work is completed, the homeowner reviews the job. If satisfied, the homeowner confirms completion through the platform.' },
  { num: '8', title: 'Payment Release',
    body: "After confirmation, Fix9ja releases the payment to the artisan's wallet. The artisan can then withdraw funds to their bank account." },
  { num: '9', title: 'Rate Your Experience',
    body: 'Homeowners can leave ratings plus reviews based on their experience. These ratings help other users identify trusted plus reliable professionals.' },
]

const HowItWorks = () => {
  const { goView, VIEWS } = useApp()

  return (
    <LegalLayout
      title="How Fix9ja Works"
      subtitle="Find approved artisans today. Booking plus protected payment open in later steps."
    >
      <p>Fix9ja makes it easy for homeowners plus businesses to find, communicate with plus hire verified artisans while ensuring payments remain secure.</p>

      <LegalCard title="Where Fix9ja is today">
        <p>Accounts plus artisan profiles work today. You can browse approved artisans without an account.</p>
        <p>Chat, quotation, booking plus protected payment open in later steps. The steps below describe the full flow as it is being built.</p>
      </LegalCard>

      <LegalH2>The steps</LegalH2>
      <div className="flex flex-col gap-3">
        {STEPS.map((s) => (
          <div key={s.num} className="rounded-md border border-border bg-surface p-4 flex gap-3">
            <span className="w-9 h-9 rounded-full bg-navy text-white font-bold text-sm flex items-center justify-center flex-shrink-0">
              {s.num}
            </span>
            <div>
              <p className="text-sm font-bold text-ink mb-1">Step {s.num}: {s.title}</p>
              <p className="text-sm text-ink-2 leading-relaxed">{s.body}</p>
            </div>
          </div>
        ))}
      </div>

      <LegalH2>Dispute Resolution</LegalH2>
      <LegalCard>
        <p>If there is a disagreement regarding the quality or completion of a job, either party may raise a dispute.</p>
        <p>Fix9ja will review the available information plus manually investigate the matter before making a final decision regarding the escrowed funds.</p>
        <p>Our goal is to ensure fairness, transparency plus trust for both homeowners plus artisans.</p>
      </LegalCard>

      <div className="flex flex-col sm:flex-row gap-3 mt-2">
        <button
          type="button"
          onClick={() => goView(VIEWS.SERVICES)}
          className="flex-1 btn-primary min-h-[48px] text-sm"
        >
          Find an Artisan
        </button>
        <button
          type="button"
          onClick={() => goView(VIEWS.AUTH, { tab: 'signup', mode: 'artisan' })}
          className="flex-1 border border-border bg-white rounded-full min-h-[48px] text-sm font-bold text-ink-2 hover:bg-surface active:scale-95 transition-all"
        >
          Register as Artisan
        </button>
      </div>
    </LegalLayout>
  )
}

export default HowItWorks
