import React, { useState } from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import AvatarUpload from '../components/features/AvatarUpload'
import Modal from '../components/ui/Modal'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { formatDate } from '../utils/format'
import toast from 'react-hot-toast'
import { ChevronRight, BadgeCheck, Wallet, Gift, Bell, Wrench, Home as HomeIcon, FileText, Lock, LogOut, Info, BookOpen, Mail } from 'lucide-react'

const IconChevron = () => <ChevronRight size={16} />

const MenuItem = ({ icon: Icon, label, sublabel, onClick, danger=false }) => (
  <button onClick={onClick} className={'flex items-center gap-3 w-full px-content py-4 text-left hover:bg-surface transition-colors border-b border-border last:border-0 '+(danger?'text-danger':'')}>
    <span className={'w-9 h-9 rounded-full bg-surface flex items-center justify-center flex-shrink-0 '+(danger?'text-danger':'text-ink-2')}>
      <Icon size={18} strokeWidth={1.8} />
    </span>
    <div className="flex-1">
      <p className={'text-sm font-semibold '+(danger?'text-danger':'text-ink')}>{label}</p>
      {sublabel && <p className="text-xs text-ink-3 mt-0.5">{sublabel}</p>}
    </div>
    {!danger && <span className="text-ink-4"><IconChevron /></span>}
  </button>
)

const Account = () => {
  const { userProfile, providerProfile, isKycVerified, signOut } = useAuth()
  const { goView, VIEWS, switchMode, currentMode, MODES } = useApp()
  const [showLogout, setShowLogout] = useState(false)
  const [logging,    setLogging]    = useState(false)

  const handleLogout = async () => {
    setLogging(true)
    try { await signOut(); goView(VIEWS.LANDING) }
    catch { toast.error('Could not sign out. Try again.') }
    finally { setLogging(false) }
  }

  const isHomeowner = currentMode === MODES.HOMEOWNER

  return (
    <AppShell>
      <PageHeader title="Account" />

      <div className="pb-6">
        {/* Profile header */}
        <div className="flex flex-col items-center text-center py-6 px-content border-b border-border">
          {/* Tap the camera badge to change profile photo */}
          <div className="mb-3">
            <AvatarUpload size="xl" />
          </div>
          <h2 className="text-lg font-bold text-ink">{userProfile?.fullName || 'User'}</h2>
          <p className="text-sm text-ink-3 mt-0.5">{userProfile?.email}</p>
          <p className="text-xs text-ink-4 mt-1">{userProfile?.phone} {userProfile?.state ? '· '+userProfile.state : ''}</p>
          {isKycVerified && (
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand bg-green-lt px-3 py-1 rounded-full border border-green-200">
              Verified
            </span>
          )}
        </div>

        {/* Menu items */}
        <div className="mt-2">
          <MenuItem icon={BadgeCheck} label="Identity Verification (KYC)" sublabel={isKycVerified ? 'Verified' : 'Comes with the wallet in a later step'} onClick={() => goView(VIEWS.KYC)} />
          <MenuItem icon={Wallet} label="Wallet" sublabel="Comes in a later step" onClick={() => goView(VIEWS.WALLET)} />
          <MenuItem icon={Gift} label="Referral Program" sublabel="Your referral code is ready. Payouts come later." onClick={() => goView(VIEWS.REFERRAL)} />
          <MenuItem icon={Bell} label="Notifications" onClick={() => goView(VIEWS.NOTIFICATIONS)} />
          <MenuItem
            icon={Wrench}
            label={providerProfile ? 'Artisan Profile' : 'Set Up Artisan Profile'}
            sublabel={
              providerProfile?.status === 'approved'
                ? 'Approved. Shown in the services list.'
                : providerProfile?.status === 'pending'
                  ? 'Waiting for approval'
                  : providerProfile?.status === 'rejected'
                    ? 'Not approved yet. Tap to fix your details.'
                    : 'Add your skill to work as an artisan'
            }
            onClick={() => goView(VIEWS.ARTISAN_ONBOARDING)}
          />
          {isHomeowner
            ? <MenuItem icon={Wrench} label="Switch to Artisan Mode" sublabel={providerProfile ? 'Open your artisan dashboard' : 'Set up your artisan profile first'} onClick={() => switchMode(MODES.ARTISAN)} />
            : <MenuItem icon={HomeIcon} label="Switch to Homeowner Mode" sublabel="Open your homeowner dashboard" onClick={() => switchMode(MODES.HOMEOWNER)} />
          }
          <MenuItem icon={BookOpen} label="How Fix9ja Works"  onClick={() => goView(VIEWS.HOW_IT_WORKS)} />
          <MenuItem icon={Info}     label="About Fix9ja"      onClick={() => goView(VIEWS.ABOUT)} />
          <MenuItem icon={Mail}     label="Contact Us"        onClick={() => goView(VIEWS.CONTACT)} />
          <MenuItem icon={FileText} label="Terms of Service"  onClick={() => goView(VIEWS.TERMS)} />
          <MenuItem icon={Lock}     label="Privacy Policy"    onClick={() => goView(VIEWS.PRIVACY)} />
          <MenuItem icon={LogOut} label="Sign Out" onClick={() => setShowLogout(true)} danger />
        </div>

        <p className="text-center text-xs text-ink-4 mt-6">Fix9ja v1.0.0 · Fix9ja Technologies Ltd</p>
      </div>

      <Modal open={showLogout} onClose={() => setShowLogout(false)} title="Sign Out?" showHandle>
        <p className="text-sm text-ink-2 mb-5">Are you sure you want to sign out of Fix9ja?</p>
        <div className="flex flex-col gap-3">
          <button onClick={handleLogout} disabled={logging} className="btn-danger w-full py-4">
            {logging ? 'Signing out...' : 'Yes, Sign Out'}
          </button>
          <button onClick={() => setShowLogout(false)} className="btn-outline w-full">Cancel</button>
        </div>
      </Modal>
    </AppShell>
  )
}
export default Account
