import React, { useState } from 'react'
import { MessageCircle, Mail, MapPin, Building2, Clock, CheckCircle2 } from 'lucide-react'
import LegalLayout from './LegalLayout'
import Spinner from '../../components/ui/Spinner'
import { createContactMessage } from '../../firebase/db'
import { SUPPORT_WHATSAPP } from '../../utils/constants'
import toast from 'react-hot-toast'

const SUPPORT_EMAIL_ADDR = 'support@fix9ja.com'

/** Lightweight, presentational contact-method card. */
const ContactCard = ({ icon: Icon, label, value, href, color = '#2A5A27', bg = '#F0FDF4' }) => {
  const inner = (
    <div className="card p-4 flex items-center gap-3 w-full text-left active:scale-[0.98] transition-transform">
      <span
        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ background: bg, color }}
      >
        <Icon size={20} strokeWidth={1.8} />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-ink-3">{label}</p>
        <p className="text-sm font-bold text-ink truncate">{value}</p>
      </div>
    </div>
  )
  return href
    ? <a href={href} target="_blank" rel="noreferrer" className="block">{inner}</a>
    : inner
}

/**
 * Validate a single field. Returns a message string on error, '' if valid.
 * Kept inline (instead of zod) to avoid pulling a new dependency for one form.
 */
const validate = ({ fullName, email, subject, message }) => {
  const errs = {}
  const name = (fullName || '').trim()
  if (!name)                          errs.fullName = 'Please enter your full name'
  else if (name.length > 100)         errs.fullName = 'Name must be 100 characters or less'

  const mail = (email || '').trim()
  // Simple RFC-5322 lite check — good enough for contact submissions.
  if (!mail)                                       errs.email = 'Please enter your email'
  else if (mail.length > 255)                      errs.email = 'Email is too long'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) errs.email = 'Please enter a valid email address'

  const subj = (subject || '').trim()
  if (!subj)                          errs.subject = 'Please enter a subject'
  else if (subj.length > 150)         errs.subject = 'Subject must be 150 characters or less'

  const msg = (message || '').trim()
  if (!msg)                           errs.message = 'Please enter your message'
  else if (msg.length < 10)           errs.message = 'Message is too short — add a bit more detail'
  else if (msg.length > 1500)         errs.message = 'Message must be 1500 characters or less'

  return errs
}

const Contact = () => {
  const [form,    setForm]    = useState({ fullName:'', email:'', subject:'', message:'' })
  const [errors,  setErrors]  = useState({})
  const [loading, setLoading] = useState(false)
  const [sent,    setSent]    = useState(false)

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate(form)
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setLoading(true)
    try {
      await createContactMessage({
        fullName: form.fullName.trim(),
        email:    form.email.trim(),
        subject:  form.subject.trim(),
        message:  form.message.trim(),
      })
      setSent(true)
      setForm({ fullName:'', email:'', subject:'', message:'' })
      toast.success('Message sent — we will reply within 24 hours.')
    } catch (err) {
      console.error('[Contact] submit failed', err)
      toast.error('Could not send your message. Please try again or use WhatsApp.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <LegalLayout title="Contact Us">
      {/* Intro */}
      <p>Need help, have a question, or want to learn more about Fix9ja? Our team is ready to assist you.</p>

      {/* Quick contact cards */}
      <div className="flex flex-col gap-3 mt-2">
        <ContactCard
          icon={MessageCircle}
          label="WhatsApp"
          value={'+' + SUPPORT_WHATSAPP}
          href={'https://wa.me/' + SUPPORT_WHATSAPP}
          color="#16A34A" bg="#F0FDF4"
        />
        <ContactCard
          icon={Mail}
          label="Email"
          value={SUPPORT_EMAIL_ADDR}
          href={'mailto:' + SUPPORT_EMAIL_ADDR}
          color="#1D4ED8" bg="#EFF6FF"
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

      {/* Response time */}
      <div className="flex items-center gap-2 rounded-sm p-3 mt-1" style={{ background: '#FEF9EE' }}>
        <Clock size={16} className="text-amber flex-shrink-0" />
        <p className="text-xs text-ink-2">We typically respond within 24 hours.</p>
      </div>

      {/* Contact form */}
      <div className="card p-5 mt-3">
        <h2 className="text-base font-bold text-ink mb-1">Send us a message</h2>
        <p className="text-xs text-ink-3 mb-4">Fill out the form and we'll get back to you by email.</p>

        {sent ? (
          <div className="flex flex-col items-center text-center py-6 gap-3">
            <div className="w-14 h-14 rounded-full bg-green-lt flex items-center justify-center text-brand">
              <CheckCircle2 size={28} />
            </div>
            <div>
              <p className="text-sm font-bold text-ink">Message received</p>
              <p className="text-xs text-ink-3 mt-1">Thanks for reaching out — we'll reply within 24 hours.</p>
            </div>
            <button onClick={() => setSent(false)} className="btn-ghost text-sm mt-2">Send another message</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
            <div>
              <label className="text-xs font-semibold text-ink-2 block mb-1">Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={set('fullName')}
                maxLength={100}
                className={'input-field ' + (errors.fullName ? 'error' : '')}
                placeholder="Jane Doe"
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

            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 mt-1">
              {loading ? <Spinner size="sm" color="white" /> : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </LegalLayout>
  )
}

export default Contact