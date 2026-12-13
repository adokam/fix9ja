import React from 'react'
import LegalLayout, { LegalH2, LegalCard } from './LegalLayout'
import { useApp } from '../../context/AppContext'

const About = () => {
  const { goView, VIEWS } = useApp()

  return (
    <LegalLayout
      title="About Fix9ja"
      subtitle="A Nigerian marketplace that connects homeowners plus businesses with approved artisans."
    >
      <p>Fix9ja is a technology-driven marketplace that connects homeowners plus businesses with verified artisans plus skilled service professionals.</p>

      <LegalH2>The problem we solve</LegalH2>
      <p>Finding a trusted artisan can be difficult. Many people struggle with unreliable service providers, poor workmanship, delayed projects plus payment disputes. Fix9ja was created to solve these challenges by providing a platform where customers can easily discover, communicate with plus hire verified professionals with confidence.</p>

      <LegalH2>How the platform helps</LegalH2>
      <p>Through Fix9ja, users can search for nearby service providers based on their location, compare available professionals, view profiles, chat directly, exchange images plus voice notes, negotiate project details plus agree on pricing before work begins.</p>
      <p>Homeowners can communicate with artisans in real time using chat, image sharing plus voice notes. This makes it easier to explain job requirements plus receive accurate quotations.</p>

      <LegalH2>Trust plus payment safety</LegalH2>
      <p>To promote trust plus accountability, artisans on the platform undergo identity verification. Payments for jobs are protected through our escrow system. When a homeowner approves a quotation, payment is held securely by Fix9ja until the agreed work is completed plus confirmed. This helps protect both parties plus reduces the risk of fraud plus payment-related disputes.</p>

      <LegalCard title="Where Fix9ja is today">
        <p>Fix9ja is in its early stage. Accounts plus artisan profiles work today. You can browse approved artisans without an account.</p>
        <p>Booking, chat plus protected payment open in later steps. The pages here describe the full service as it is being built.</p>
      </LegalCard>

      <LegalH2>Services on Fix9ja</LegalH2>
      <p>Our platform supports a wide range of services. They include electrical repairs, plumbing, carpentry, painting, cleaning services, air conditioning repairs, welding, tiling, mechanics, vulcanizing, solar installations, CCTV installations plus many more skilled trades.</p>
      <button
        type="button"
        onClick={() => goView(VIEWS.SERVICES)}
        className="self-start text-sm font-bold text-brand hover:underline min-h-[44px]"
      >
        Browse services plus artisans
      </button>

      <div className="grid sm:grid-cols-2 gap-3">
        <LegalCard title="Our Mission">
          <p>To make it simple, safe plus convenient for people to find trusted service professionals while creating more opportunities for skilled artisans to grow their businesses.</p>
        </LegalCard>
        <LegalCard title="Our Vision">
          <p>To become the most trusted platform for connecting customers with verified service providers across Nigeria plus beyond.</p>
        </LegalCard>
      </div>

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

      <p className="text-sm text-ink-3 italic mt-2">Fix9ja is owned plus operated by Fix9ja Technologies Ltd, a company incorporated under the laws of the Federal Republic of Nigeria.</p>
    </LegalLayout>
  )
}

export default About
