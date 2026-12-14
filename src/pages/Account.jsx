import React, { useEffect, useState } from 'react'
import { ChevronRight, BadgeCheck, Wallet, Gift, Bell, Wrench, Home as HomeIcon, FileText, Lock, LogOut, Info, BookOpen, Mail, Pencil, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import AvatarUpload from '../components/features/AvatarUpload'
import Modal from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { updateOwnProfile } from '../supabase/profiles'
import { fetchLockedBonusTotal } from '../supabase/referrals'
import { listMyBlocks, unblockUser } from '../supabase/safety'
import Avatar from '../components/ui/Avatar'
import { formatDate, formatNaira } from '../utils/format'
import { NIGERIAN_STATES } from '../utils/constants'

const MenuItem = ({ icon: Icon, label, sublabel, onClick, danger = false }) => (
  <button
    type="button"
    onClick={onClick}
    className={'flex items-center gap-3 w-full p-4 text-left hover:bg-surface transition-colors border-b border-border last:border-0 ' + (danger ? 'text-danger' : '')}
  >
    <span className={'w-9 h-9 rounded-full bg-surface flex items-center justify-center flex-shrink-0 ' + (danger ? 'text-danger' : 'text-ink-2')}>
      <Icon size={18} strokeWidth={1.8} />
    </span>
    <span className="flex-1 min-w-0">
      <span className={'block text-sm font-semibold ' + (danger ? 'text-danger' : 'text-ink')}>{label}</span>
      {sublabel && <span className="block text-xs text-ink-3 mt-0.5">{sublabel}</span>}
    </span>
    {!danger && <span className="text-ink-4 flex-shrink-0"><ChevronRight size={16} /></span>}
  </button>
)

const Section = ({ title, children }) => (
  <section>
    <h3 className="section-title">{title}</h3>
    <div className="card overflow-hidden">{children}</div>
  </section>
)

const inputClass = 'w-full border border-border rounded-sm px-4 py-3 text-base text-ink placeholder:text-ink-4 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors bg-white'

const Account = () => {
  const { currentUser, userProfile, providerProfile, isKycVerified, isAdmin, signOut, refreshProfile } = useAuth()
  const { goView, VIEWS, switchMode, currentMode, MODES } = useApp()
  const [showLogout, setShowLogout] = useState(false)
  const [logging, setLogging] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ fullName: '', phone: '', state: '' })
  const [formError, setFormError] = useState('')
  const [lockedBonus, setLockedBonus] = useState(null)
  const [blocks, setBlocks] = useState(null)
  const [blocksError, setBlocksError] = useState('')
  const [unblockingId, setUnblockingId] = useState(null)

  useEffect(() => {
    if (!currentUser) return
    let alive = true
    fetchLockedBonusTotal(currentUser.id)
      .then((total) => { if (alive) setLockedBonus(total) })
      .catch(() => { if (alive) setLockedBonus(null) })
    return () => { alive = false }
  }, [currentUser])

  useEffect(() => {
    if (!currentUser) return undefined
    let alive = true
    listMyBlocks()
      .then((rows) => { if (alive) { setBlocks(rows); setBlocksError('') } })
      .catch((err) => {
        console.error('[Account] blocked list failed', err)
        if (alive) { setBlocks([]); setBlocksError(err.message || 'Blocked people could not load.') }
      })
    return () => { alive = false }
  }, [currentUser])

  const handleUnblock = async (block) => {
    if (!currentUser?.id || unblockingId) return
    setUnblockingId(block.blockedId)
    try {
      await unblockUser(currentUser.id, block.blockedId)
      setBlocks((prev) => (prev || []).filter((row) => row.blockedId !== block.blockedId))
      toast.success(`${String(block.fullName || 'This person').split(' ')[0]} is unblocked.`)
    } catch (err) {
      toast.error(err.message || 'Unblock could not save. Please try again.')
    } finally {
      setUnblockingId(null)
    }
  }

  useEffect(() => {
    if (showEdit) {
      setForm({
        fullName: userProfile?.fullName || '',
        phone: userProfile?.phone || '',
        state: userProfile?.state || '',
      })
      setFormError('')
    }
  }, [showEdit, userProfile])

  const handleLogout = async () => {
    setLogging(true)
    try {
      await signOut()
      goView(VIEWS.LANDING)
    } catch {
      toast.error('Could not sign out. Try again.')
    } finally {
      setLogging(false)
    }
  }

  const handleSaveProfile = async () => {
    const fullName = form.fullName.trim()
    const phone = form.phone.trim()
    if (fullName.length < 2) { setFormError('Write your full name.'); return }
    if (phone && phone.replace(/\D/g, '').length < 10) { setFormError('Write a correct phone number.'); return }
    if (!currentUser?.id) { setFormError('Please sign in first.'); return }
    setSaving(true)
    try {
      await updateOwnProfile(currentUser.id, { fullName, phone, state: form.state })
      await refreshProfile()
      setShowEdit(false)
      toast.success('Profile saved')
    } catch (err) {
      console.error('[Account] profile save failed', err)
      setFormError('Could not save your profile. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const isHomeowner = currentMode === MODES.HOMEOWNER
  const providerStatusLabel =
    providerProfile?.status === 'approved' ? 'Approved. Shown in the services list.'
    : providerProfile?.status === 'pending' ? 'Waiting for approval'
    : providerProfile?.status === 'rejected' ? 'Not approved yet. Tap to fix your details.'
    : 'Add your skill to work as an artisan'

  return (
    <AppShell>
      <PageHeader title="Account" />

      <div className="px-content pt-2 pb-8 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center pt-4">
          <div className="mb-3">
            <AvatarUpload size="xl" />
          </div>
          <h2 className="text-lg font-bold text-ink">{userProfile?.fullName || 'User'}</h2>
          <p className="text-sm text-ink-3 mt-0.5">{userProfile?.email}</p>
          {(userProfile?.phone || userProfile?.state) && (
            <p className="text-xs text-ink-4 mt-1">
              {userProfile?.phone}{userProfile?.phone && userProfile?.state ? ' · ' : ''}{userProfile?.state || ''}
            </p>
          )}
          <div className="flex items-center gap-2 mt-3 flex-wrap justify-center">
            <span className="text-xs font-bold px-3 py-1 rounded-full border border-border bg-white text-ink-2">
              {isHomeowner ? 'Homeowner mode' : 'Artisan mode'}
            </span>
            {isKycVerified && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-brand bg-green-lt px-3 py-1 rounded-full border border-green-200">
                <BadgeCheck size={13} /> Verified
              </span>
            )}
            {isAdmin && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-white bg-navy px-3 py-1 rounded-full">
                <ShieldCheck size={13} /> Admin
              </span>
            )}
          </div>
        </div>

        {isAdmin && (
          <Section title="Admin">
            <MenuItem
              icon={ShieldCheck}
              label="Admin Panel"
              sublabel="Approve artisans. Manage users."
              onClick={() => goView(VIEWS.ADMIN)}
            />
          </Section>
        )}

        <Section title="My Account">
          <MenuItem icon={Pencil} label="Edit Profile" sublabel="Name, phone number and state" onClick={() => setShowEdit(true)} />
          <MenuItem icon={Bell} label="Notifications" sublabel="Job plus account updates" onClick={() => goView(VIEWS.NOTIFICATIONS)} />
          <MenuItem icon={Gift} label="Referral Program" sublabel={lockedBonus > 0 ? formatNaira(lockedBonus) + ' locked bonus saved' : 'Invite friends. Bonus unlocks after a first job.'} onClick={() => goView(VIEWS.REFERRAL)} />
          <MenuItem icon={Wallet} label="Wallet" sublabel="Comes in a later step" onClick={() => goView(VIEWS.WALLET)} />
          <MenuItem
            icon={BadgeCheck}
            label="Identity Verification (KYC)"
            sublabel={isKycVerified ? 'Verified' : 'Comes with the wallet in a later step'}
            onClick={() => goView(VIEWS.KYC)}
          />
        </Section>

        <Section title="Blocked People">
          {blocks === null ? (
            <div className="p-4 flex items-center gap-3">
              <Spinner size="sm" />
              <p className="text-sm text-ink-3">Loading blocked people...</p>
            </div>
          ) : blocksError ? (
            <p className="p-4 text-sm text-ink-3 leading-relaxed">{blocksError}</p>
          ) : blocks.length === 0 ? (
            <p className="p-4 text-sm text-ink-3 leading-relaxed">
              You have not blocked anyone. Blocked people will show here so you can unblock them.
            </p>
          ) : (
            blocks.map((block) => (
              <div
                key={block.blockedId}
                className="flex items-center gap-3 p-4 border-b border-border last:border-0"
              >
                <Avatar name={block.fullName} src={block.photoURL} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">{block.fullName}</p>
                  <p className="text-xs text-ink-3 mt-0.5">
                    Blocked {block.createdAt ? formatDate(block.createdAt) : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnblock(block)}
                  disabled={unblockingId === block.blockedId}
                  className="btn-outline px-4 py-2 text-sm flex-shrink-0"
                >
                  {unblockingId === block.blockedId ? <Spinner size="sm" /> : 'Unblock'}
                </button>
              </div>
            ))
          )}
        </Section>

        <Section title="Work as an Artisan">
          {providerProfile ? (
            <>
              <MenuItem icon={Wrench} label="Artisan Profile" sublabel={providerStatusLabel} onClick={() => goView(VIEWS.ARTISAN_ONBOARDING)} />
              {isHomeowner ? (
                <MenuItem icon={Wrench} label="Switch to Artisan Mode" sublabel="Open your artisan dashboard" onClick={() => switchMode(MODES.ARTISAN)} />
              ) : (
                <MenuItem icon={HomeIcon} label="Switch to Homeowner Mode" sublabel="Open your homeowner dashboard" onClick={() => switchMode(MODES.HOMEOWNER)} />
              )}
            </>
          ) : (
            <MenuItem icon={Wrench} label="Set Up Artisan Profile" sublabel="Add your skill to work as an artisan" onClick={() => goView(VIEWS.ARTISAN_ONBOARDING)} />
          )}
        </Section>

        <Section title="Help">
          <MenuItem icon={BookOpen} label="How Fix9ja Works" onClick={() => goView(VIEWS.HOW_IT_WORKS)} />
          <MenuItem icon={Info} label="About Fix9ja" onClick={() => goView(VIEWS.ABOUT)} />
          <MenuItem icon={Mail} label="Contact Us" onClick={() => goView(VIEWS.CONTACT)} />
        </Section>

        <Section title="Legal">
          <MenuItem icon={FileText} label="Terms of Service" onClick={() => goView(VIEWS.TERMS)} />
          <MenuItem icon={Lock} label="Privacy Policy" onClick={() => goView(VIEWS.PRIVACY)} />
        </Section>

        <div className="card overflow-hidden">
          <MenuItem icon={LogOut} label="Sign Out" onClick={() => setShowLogout(true)} danger />
        </div>

        <p className="text-center text-xs text-ink-4">Fix9ja v1.0.0 · Fix9ja Technologies Ltd</p>
      </div>

      <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Edit Profile" showHandle showClose>
        <div className="flex flex-col gap-4 pb-2">
          <div>
            <label className="block text-sm font-semibold text-ink-2 mb-1.5">Full name</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              className={inputClass}
              placeholder="Your full name"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-2 mb-1.5">Phone number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className={inputClass}
              placeholder="0800 000 0000"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-2 mb-1.5">State</label>
            <select
              value={form.state}
              onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
              className={inputClass + (form.state ? '' : ' text-ink-4')}
            >
              <option value="">Select your state</option>
              {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {formError && <p className="text-xs text-danger">{formError}</p>}
          <button onClick={handleSaveProfile} disabled={saving} className="btn-primary w-full py-3.5">
            {saving ? <Spinner size="sm" color="white" /> : 'Save Profile'}
          </button>
          <button onClick={() => setShowEdit(false)} className="btn-outline w-full py-3">Cancel</button>
        </div>
      </Modal>

      <Modal open={showLogout} onClose={() => setShowLogout(false)} title="Sign Out?" showHandle>
        <p className="text-sm text-ink-2 mb-5">Are you sure you want to sign out of Fix9ja?</p>
        <div className="flex flex-col gap-3">
          <button onClick={handleLogout} disabled={logging} className="btn-danger w-full py-3.5">
            {logging ? 'Signing out...' : 'Yes, Sign Out'}
          </button>
          <button onClick={() => setShowLogout(false)} className="btn-outline w-full py-3">Cancel</button>
        </div>
      </Modal>
    </AppShell>
  )
}

export default Account
