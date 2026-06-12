import React from 'react'
import LegalLayout from './LegalLayout'

const About = () => (
  <LegalLayout title="About Fix9ja">
    <p>Fix9ja is a technology-driven marketplace that connects homeowners and businesses with verified artisans and skilled service professionals.</p>

    <p>Finding a trusted artisan can be difficult. Many people struggle with unreliable service providers, poor workmanship, delayed projects, and payment disputes. Fix9ja was created to solve these challenges by providing a platform where customers can easily discover, communicate with, and hire verified professionals with confidence.</p>

    <p>Through Fix9ja, users can search for nearby service providers based on their location, compare available professionals, view profiles, chat directly, exchange images and voice notes, negotiate project details, and agree on pricing before work begins.</p>

    <p>To promote trust and accountability, artisans on the platform undergo identity verification, and payments for jobs are protected through our escrow system. When a homeowner approves a quotation, payment is held securely by Fix9ja until the agreed work is completed and confirmed. This helps protect both parties and reduces the risk of fraud and payment-related disputes.</p>

    <p>Our platform supports a wide range of services, including electrical repairs, plumbing, carpentry, painting, cleaning services, air conditioning repairs, welding, tiling, mechanics, vulcanizing, solar installations, CCTV installations, and many more skilled trades.</p>

    <p>Homeowners can communicate with artisans in real time using chat, image sharing, and voice notes, making it easier to explain job requirements and receive accurate quotations.</p>

    <div className="card p-5 mt-2">
      <p className="text-sm font-bold text-ink mb-2">Our Mission</p>
      <p className="text-sm text-ink-2 leading-relaxed">To make it simple, safe, and convenient for people to find trusted service professionals while creating more opportunities for skilled artisans to grow their businesses.</p>
    </div>

    <div className="card p-5">
      <p className="text-sm font-bold text-ink mb-2">Our Vision</p>
      <p className="text-sm text-ink-2 leading-relaxed">To become the most trusted platform for connecting customers with verified service providers across Nigeria and beyond.</p>
    </div>

    <p className="text-sm text-ink-3 italic mt-2">Fix9ja is owned and operated by Fix9ja Technologies Ltd, a company incorporated under the laws of the Federal Republic of Nigeria.</p>
  </LegalLayout>
)

export default About