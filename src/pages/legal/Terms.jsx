import React from 'react'
import LegalLayout, { LegalH2, LegalList, LegalCard } from './LegalLayout'
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP, SUPPORT_HOURS } from '../../utils/constants'

const Terms = () => (
  <LegalLayout title="Terms of Service" subtitle="The rules for using Fix9ja as a homeowner or as an artisan." updated="June 2026">

    <LegalH2>Acceptance of Terms</LegalH2>
    <p>By creating an account, accessing, or using Fix9ja, you agree to be bound by these Terms of Service.</p>
    <p>If you do not agree with these Terms, you must not use the platform.</p>

    <LegalH2>About Fix9ja</LegalH2>
    <p>Fix9ja is a marketplace that connects homeowners, businesses and customers with verified artisans and service providers.</p>
    <p>Fix9ja facilitates communication, quotations, escrow payments, wallet services and dispute resolution between users.</p>

    <LegalH2>User Eligibility</LegalH2>
    <p>Users must be at least 18 years old and capable of entering legally binding agreements.</p>
    <p>Users agree to provide accurate, complete and up-to-date information.</p>

    <LegalH2>Account Verification</LegalH2>
    <p>Users may be required to complete identity verification using information such as BVN, NIN, photographs and other information requested by Fix9ja or its verification partners.</p>
    <p>Providing false information may result in account suspension or termination.</p>

    <LegalH2>Quotes and Agreements</LegalH2>
    <p>Artisans may provide quotations through the platform.</p>
    <p>A quotation becomes effective once accepted by the homeowner and payment has been successfully secured through Fix9ja's escrow system.</p>

    <LegalH2>Escrow Services</LegalH2>
    <p>When a homeowner accepts a quotation, payment is deposited into escrow and held by Fix9ja.</p>
    <p>The artisan will receive notification that funds have been secured.</p>
    <p>Escrow funds remain locked until:</p>
    <LegalList items={[
      'The homeowner confirms satisfactory completion of the work; or',
      'A dispute is resolved by Fix9ja.',
    ]} />

    <LegalH2>Service Fees</LegalH2>
    <p>Fix9ja may charge service fees on transactions completed through the platform.</p>
    <p>Current service fees may be displayed within the platform and are subject to change.</p>

    <LegalH2>Wallet Services</LegalH2>
    <p>Users may fund their wallets through approved payment methods.</p>
    <p>Artisans may withdraw eligible wallet balances to registered bank accounts.</p>
    <p>Fix9ja reserves the right to delay, review, reject, or reverse transactions where fraud, abuse, or regulatory concerns are suspected.</p>

    <LegalH2>User Responsibilities</LegalH2>
    <p>Users agree to:</p>
    <LegalList items={[
      'Provide accurate information',
      'Communicate respectfully',
      'Comply with applicable laws',
      'Use the platform honestly',
      'Complete agreed obligations',
    ]} />
    <p>Users must not engage in fraud, impersonation, harassment, money laundering, illegal activities, or attempts to bypass platform processes.</p>

    <LegalH2>Ratings and Reviews</LegalH2>
    <p>Homeowners may rate and review artisans based on genuine service experiences.</p>
    <p>Fix9ja reserves the right to remove reviews that are misleading, abusive, fraudulent, or violate platform policies.</p>

    <LegalH2>Dispute Resolution</LegalH2>
    <p>If a dispute arises, Fix9ja may review available evidence, including:</p>
    <LegalList items={[
      'Chat messages',
      'Voice notes',
      'Images',
      'Quotations',
      'Transaction records',
      'Other relevant information',
    ]} />
    <p>Fix9ja's decision regarding escrowed funds shall be final unless otherwise required by law.</p>

    <LegalH2>Limitation of Liability</LegalH2>
    <p>Fix9ja does not guarantee the quality, safety, legality, suitability, or availability of services provided by independent artisans.</p>
    <p>To the fullest extent permitted by law, Fix9ja shall not be liable for indirect, incidental, special, or consequential damages arising from platform use.</p>

    <LegalH2>Account Suspension</LegalH2>
    <p>Fix9ja may suspend, restrict, or terminate any account that violates these Terms or presents security, legal, or operational risks.</p>

    <LegalH2>Changes to Terms</LegalH2>
    <p>Fix9ja may update these Terms at any time.</p>
    <p>Continued use of the platform after updates constitutes acceptance of the revised Terms.</p>

    <LegalH2>Governing Law</LegalH2>
    <p>These Terms shall be governed by and interpreted in accordance with the laws of the Federal Republic of Nigeria.</p>

    <LegalH2>Contact</LegalH2>
    <LegalCard title="Fix9ja Technologies Ltd">
      <p>For questions regarding these Terms, contact us {SUPPORT_HOURS}.</p>
      <p>
        Email:{' '}
        <a href={'mailto:' + SUPPORT_EMAIL} className="text-brand underline font-semibold inline-flex items-center min-h-[44px]">{SUPPORT_EMAIL}</a>
      </p>
      <p>
        WhatsApp:{' '}
        <a href={'https://wa.me/' + SUPPORT_WHATSAPP} target="_blank" rel="noreferrer" className="text-brand underline font-semibold inline-flex items-center min-h-[44px]">{'+' + SUPPORT_WHATSAPP}</a>
      </p>
      <p>
        Phone:{' '}
        <a href={'tel:+' + SUPPORT_WHATSAPP} className="text-brand underline font-semibold inline-flex items-center min-h-[44px]">{'+' + SUPPORT_WHATSAPP}</a>
      </p>
    </LegalCard>
  </LegalLayout>
)

export default Terms