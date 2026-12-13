import React, { useState } from 'react'
import { MessageCircle, Mail, Phone, MapPin, Building2, Clock, ChevronRight } from 'lucide-react'
import LegalLayout, { LegalH2 } from './LegalLayout'
import { COMING_NEXT_MESSAGE } from '../../lib/comingNext'
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP, SUPPORT_HOURS } from '../../utils/constants'
import toast from 'react-hot-toast'

// Format the support number from constants for display.
// Example: 2349161366544 becomes +234 916 136 6544.
const formatPhone = (digits) => {
  const clean = String(digits || '').replace(/\D/g, '')
  if (clean.length === 13) {
    return `+${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6, 9)} ${clean.slice(9)}`
  }
  return clean ? `+${clean}` : ''
}

/** Contact method card. Tappable when an href is given. */
const ContactCard = ({ icon: Icon, label, value, href, external = false, color = '#2A5A27', bg = '#F0FDF4' }) => {
  const inner = (
    <div className={`rounded-md border border-border bg-surface p-4 flex items-center gap-3 w-full text-left min-h-[72px] ${href ? 'active:scale-[0.98] transition-transform hover:border-brand/40' : ''}`}>
      <span
        className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ background: bg, color }}
      >
        <Icon size={20} strokeWidth={1.8} />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-ink-3">{label}</p>
        <p className="text-sm font-bold text-ink break-words">{value}</p>
      </div>
      {href && <ChevronRight size={18} className="text-ink-4 flex-shrink-0" />}
    </div>
  )
  if (!href) return inner
  return external
    ? <a href={href} target="_blank" rel="noreferrer" className="block">{inner}</a>
    : <a href={href} className="block">{inner}</a>
}

/**
 * Validate a single field. Returns a message string on error or '' if valid.
 * Kept inline to avoid pulling a new dependency for one form.
 */
const validate = ({ fullName, email, subject, message }) => {
  const errs = {}
  const name = (fullName || '').trim()
  if (!name) errs.fullName = 'Please enter your full name'
  else if (name.length > 100) errs.fullName = 'Name must be 100 characters or less'

  const mail = (email || '').trim()
  if (!mail) errs.email = 'Please enter your email'
  else if (mail.length > 255) errs.email = 'Email is too long'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) errs.email = 'Please enter a valid email address'

  const subj = (subject || '').trim()
  if (!subj) errs.subject = 'Please enter a subject'
  else if (subj.length > 150) errs.subject = 'Subject must be 150 characters or less'

  const msg = (message || '').trim()
  if (!msg) errs.message = 'Please enter your message'
  else if (msg.length < 10) errs.message = 'Message is too short. Add a bit more detail.'
  else if (msg.length > 1500) errs.message = 'Message must be 1500 characters or less'

  return errs
}

const Contact = () => {
  const [form, setForm] = useState({ fullName: '', email: '', subject: '', message: '' })
  const [errors, setErrors] = useState({})

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = validate(form)
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    // No contact inbox in this step. The form does not send yet.
    toast.error(COMING_NEXT_MESSAGE + ' Please use WhatsApp, phone or email above for now.')
  }

  return (
    <LegalLayout
      title="Contact Us"
      subtitle={`Support hours: ${SUPPORT_HOURS}.`}
    >
      <p>Need help with Fix9ja? Reach us on WhatsApp, by phone or by email. Tap any card below.</p>

      <div className="flex flex-col gap-3">
        <ContactCard
          icon={MessageCircle}
          label="WhatsApp"
          value={formatPhone(SUPPORT_WHATSAPP)}
          href={'https://wa.me/' + SUPPORT_WHATSAPP}
          external
          color="#16A34A" bg="#F0FDF4"
        />
        <ContactCard
          icon={Phone}
          label="Phone"
          value={formatPhone(SUPPORT_WHATSAPP)}
          href={'tel:+' + SUPPORT_WHATSAPP}
          color="#2A5A27" bg="#EEF6EE"
        />
        <ContactCard
          icon={Mail}
          label="Email"
          value={SUPPORT_EMAIL}
          href={'mailto:' + SUPPORT_EMAIL}
          color="#1D4ED8" bg="#EFF6FF"
        />
        <ContactCard
          icon={Clock}
          label="Support Hours"
          value={SUPPORT_HOURS}
          color="#C89B3C" bg="#FEF9EE"
        />
        <ContactCard
          icon={MapPin}
          label="Location"
          value="Abuja, Federal Capital Territory, Nigeria"
          color="#BE123C" bg="#FFF1F2"
        />
        <ContactCard
          icon={Building2}
          label="Registered Company"
          value="Fix9ja Technologies Ltd"
          color="#6D28D9" bg="#F5F3FF"
        />
      </div>

      <LegalH2>Send us a message</LegalH2>

      <div className="rounded-md p-4" style={{ background: '#FEF9EE', border: '1px solid #fde68a' }}>
        <p className="text-sm font-bold text-ink mb-1">This form does not send yet</p>
        <p className="text-sm text-ink-2 leading-relaxed">
          The contact form opens in a later step. For now please use WhatsApp, phone or email above.
          Support hours are {SUPPORT_HOURS}.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <div>
          <label className="text-xs font-semibold text-ink-2 block mb-1">Full Name</label>
          <input
            type="text"
            value={form.fullName}
            onChange={set('fullName')}
            maxLength={100}
            className={'input-field ' + (errors.fullName ? 'error' : '')}
            placeholder="Your full name"
          />
          {errors.fullName && <p className="text-xs text-danger mt-1">{errors.fullName}</p>}
        </div>

        <div>
          <label className="text-xs font-semibold text-ink-2 block mb-1">Email Address</label>
          <input
            type="email"
            value={form.email}
            onChange={set('email')}
            maxLength={255}
            className={'input-field ' + (errors.email ? 'error' : '')}
            placeholder="you@example.com"
          />
          {errors.email && <p className="text-xs text-danger mt-1">{errors.email}</p>}
        </div>

        <div>
          <label className="text-xs font-semibold text-ink-2 block mb-1">Subject</label>
          <input
            type="text"
            value={form.subject}
            onChange={set('subject')}
            maxLength={150}
            className={'input-field ' + (errors.subject ? 'error' : '')}
            placeholder="How can we help?"
          />
          {errors.subject && <p className="text-xs text-danger mt-1">{errors.subject}</p>}
        </div>

        <div>
          <label className="text-xs font-semibold text-ink-2 block mb-1">Message</label>
          <textarea
            value={form.message}
            onChange={set('message')}
            rows={5}
            maxLength={1500}
            className={'input-field resize-none ' + (errors.message ? 'error' : '')}
            placeholder="Tell us a bit more..."
          />
          <div className="flex items-center justify-between mt-1">
            {errors.message
              ? <p className="text-xs text-danger">{errors.message}</p>
              : <span />}
            <p className="text-xs text-ink-4">{form.message.length}/1500</p>
          </div>
        </div>

        <button type="submit" className="btn-primary w-full min-h-[48px] mt-1">
          Send Message
        </button>
        <p className="text-xs text-ink-4 text-center">
          Sending from this form is not open yet. WhatsApp, phone or email will reach us faster.
        </p>
      </form>
    </LegalLayout>
  )
}

export default Contact
