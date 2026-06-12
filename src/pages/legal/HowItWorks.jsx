import React from 'react'
import LegalLayout, { LegalH2 } from './LegalLayout'

const STEPS = [
  { num: '1', title: 'Create an Account',
    body: 'Sign up on Fix9ja as a homeowner or service provider. Users complete identity verification to help create a safer and more trusted marketplace.' },
  { num: '2', title: 'Find a Service Provider',
    body: 'Enter your location and browse available artisans and service professionals near you. You can find professionals across various categories including electricians, plumbers, carpenters, painters, cleaners, mechanics, welders, solar technicians, CCTV installers, vulcanizers, air conditioning technicians, and many more.' },
  { num: '3', title: 'Start a Conversation',
    body: "Open the artisan's profile and start a chat. Discuss your project requirements, ask questions, send photos, and use voice notes when necessary to explain the work you need done." },
  { num: '4', title: 'Receive a Quotation',
    body: 'The artisan reviews your requirements and sends a quotation through the platform. The quotation contains the agreed service details and cost of the project.' },
  { num: '5', title: 'Secure Your Payment',
    body: "If you accept the quotation, payment is made through Fix9ja's secure escrow system. Your money is safely held by Fix9ja and is not immediately released to the artisan. The artisan receives confirmation that payment has been secured and can begin work." },
  { num: '6', title: 'Job Execution',
    body: 'The artisan carries out the agreed work according to the project requirements. Both parties can continue communicating through the platform throughout the project.' },
  { num: '7', title: 'Confirm Completion',
    body: 'Once the work is completed, the homeowner reviews the job. If satisfied, the homeowner confirms completion through the platform.' },
  { num: '8', title: 'Payment Release',
    body: "After confirmation, Fix9ja releases the payment to the artisan's wallet. The artisan can then withdraw funds to their bank account." },
  { num: '9', title: 'Rate Your Experience',
    body: 'Homeowners can leave ratings and reviews based on their experience. These ratings help other users identify trusted and reliable professionals.' },
]

const HowItWorks = () => (
  <LegalLayout title="How Fix9ja Works">
    <p>Fix9ja makes it easy for homeowners and businesses to find, communicate with, and hire verified artisans while ensuring payments remain secure.</p>

    <div className="flex flex-col gap-3 mt-2">
      {STEPS.map((s) => (
        <div key={s.num} className="card p-4 flex gap-3">
          <span
            className="w-9 h-9 rounded-full bg-navy text-white font-bold text-sm flex items-center justify-center flex-shrink-0"
          >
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
    <p>If there is a disagreement regarding the quality or completion of a job, either party may raise a dispute.</p>
    <p>Fix9ja will review the available information and manually investigate the matter before making a final decision regarding the escrowed funds.</p>
    <p>Our goal is to ensure fairness, transparency, and trust for both homeowners and artisans.</p>
  </LegalLayout>
)

export default HowItWorks