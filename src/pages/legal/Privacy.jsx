import React from 'react'
import LegalLayout, { LegalH2, LegalH3, LegalList, LegalCard } from './LegalLayout'
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP, SUPPORT_HOURS } from '../../utils/constants'

const Privacy = () => (
  <LegalLayout title="Privacy Policy" subtitle="How Fix9ja collects, uses and protects your information." updated="June 2026">
    <LegalH2>Introduction</LegalH2>
    <p>Fix9ja Technologies Ltd ("Fix9ja", "we", "our", or "us") is committed to protecting your privacy and safeguarding your personal information.</p>
    <p>This Privacy Policy explains how we collect, use, store, disclose and protect information obtained from users of the Fix9ja platform.</p>
    <p>By accessing or using Fix9ja, you consent to the practices described in this Privacy Policy.</p>

    <LegalH2>Information We Collect</LegalH2>
    <p>We may collect the following information:</p>

    <LegalH3>Personal Information</LegalH3>
    <LegalList items={[
      'Full name',
      'Phone number',
      'Email address',
      'Profile photograph',
      'Residential or service location',
      'Account credentials',
    ]} />

    <LegalH3>Identity Verification Information</LegalH3>
    <p>To promote trust and security on the platform, users may be required to complete identity verification. Verification information may include:</p>
    <LegalList items={[
      'BVN (Bank Verification Number)',
      'NIN (National Identification Number)',
      'Government-issued identification documents where applicable',
    ]} />
    <p>Identity verification may be conducted through authorized third-party verification providers.</p>

    <LegalH3>Financial Information</LegalH3>
    <p>We may collect information related to:</p>
    <LegalList items={[
      'Wallet transactions',
      'Virtual account details',
      'Payment records',
      'Withdrawal requests',
      'Escrow transactions',
    ]} />
    <p>Fix9ja does not store users' banking passwords, card PINs, or confidential banking credentials.</p>

    <LegalH3>Communications</LegalH3>
    <p>We may collect and store:</p>
    <LegalList items={[
      'Chat messages',
      'Images shared through chats',
      'Voice notes',
      'Customer support conversations',
    ]} />

    <LegalH3>Device and Usage Information</LegalH3>
    <p>We may automatically collect:</p>
    <LegalList items={[
      'IP address',
      'Device information',
      'Browser information',
      'App activity logs',
      'Location-related information',
    ]} />

    <LegalH2>How We Use Information</LegalH2>
    <p>We use collected information to:</p>
    <LegalList items={[
      'Create and manage user accounts',
      'Verify identities',
      'Connect homeowners with artisans',
      'Facilitate escrow transactions',
      'Process wallet funding and withdrawals',
      'Improve platform performance',
      'Prevent fraud and abuse',
      'Resolve disputes',
      'Provide customer support',
      'Comply with legal obligations',
    ]} />

    <LegalH2>Information Sharing</LegalH2>
    <p>We do not sell personal information.</p>
    <p>We may share information with:</p>
    <LegalList items={[
      'Identity verification providers',
      'Payment and financial service providers',
      'Regulatory authorities where legally required',
      'Law enforcement agencies when required by law',
      'Professional advisers and auditors',
    ]} />

    <LegalH2>Data Security</LegalH2>
    <p>We implement reasonable technical and organizational safeguards to protect user information from unauthorized access, misuse, disclosure, alteration, or destruction.</p>
    <p>However, no electronic system can be guaranteed to be completely secure.</p>

    <LegalH2>Data Retention</LegalH2>
    <p>We retain information only for as long as necessary to:</p>
    <LegalList items={[
      'Provide our services',
      'Meet legal obligations',
      'Resolve disputes',
      'Enforce our agreements',
    ]} />

    <LegalH2>User Rights</LegalH2>
    <p>Users may request:</p>
    <LegalList items={[
      'Access to personal information',
      'Correction of inaccurate information',
      'Deletion of eligible information',
      'Closure of their account',
    ]} />
    <p>Certain records may be retained where required by law or regulatory obligations.</p>

    <LegalH2>Location Services</LegalH2>
    <p>Fix9ja uses location information to help users discover nearby service providers and improve service matching.</p>
    <p>Users may choose to disable certain location permissions; however, some platform features may become unavailable.</p>

    <LegalH2>Children's Privacy</LegalH2>
    <p>Fix9ja is intended for users who are at least 18 years old.</p>
    <p>We do not knowingly collect personal information from children.</p>

    <LegalH2>Changes to this Privacy Policy</LegalH2>
    <p>We may update this Privacy Policy periodically.</p>
    <p>Continued use of the platform after updates constitutes acceptance of the revised Privacy Policy.</p>

    <LegalH2>Contact Us</LegalH2>
    <LegalCard title="Fix9ja Technologies Ltd">
      <p>For questions regarding this Privacy Policy, please contact us {SUPPORT_HOURS}.</p>
      <p>
        Email:{' '}
        <a href={'mailto:' + SUPPORT_EMAIL} className="text-brand underline font-semibold inline-flex items-center min-h-[44px]">{SUPPORT_EMAIL}</a>
      </p>
      <p>
        Phone:{' '}
        <a href={'tel:+' + SUPPORT_WHATSAPP} className="text-brand underline font-semibold inline-flex items-center min-h-[44px]">{'+' + SUPPORT_WHATSAPP}</a>
      </p>
    </LegalCard>
  </LegalLayout>
)

export default Privacy