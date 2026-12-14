import React from 'react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'

const Icon = ({ d, filled }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? '0' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
)

const IconHome = ({ filled }) => <Icon filled={filled} d={<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22" fill="none" stroke="currentColor" strokeWidth="1.8"/></>} />
const IconSearch = ({ filled }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" fill={filled ? 'currentColor' : 'none'} stroke={filled ? 'none' : 'currentColor'}/>
    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
)
const IconZap = ({ filled }) => <Icon filled={filled} d={<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>} />
const IconChat = ({ filled }) => <Icon filled={filled} d={<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>} />
const IconUser = ({ filled }) => <Icon filled={filled} d={<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>} />
const IconBell = ({ filled }) => <Icon filled={filled} d={<><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0" fill="none" stroke="currentColor" strokeWidth="1.8"/></>} />
const IconBriefcase = ({ filled }) => <Icon filled={filled} d={<><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" fill="none" stroke="currentColor" strokeWidth="1.8"/></>} />

const SideNav = () => {
  const { currentView, goView, currentMode, VIEWS, MODES, switchMode } = useApp()
  const { providerProfile, userProfile } = useAuth()
  const { unreadChatCount, unreadCount } = useNotifications()

  const isHomeowner = currentMode === MODES.HOMEOWNER

  const homeownerTabs = [
    { label: 'Home',     view: VIEWS.HOME,     icon: IconHome },
    { label: 'Services', view: VIEWS.SERVICES, icon: IconSearch },
    { label: 'Bills',    view: VIEWS.BILLS,    icon: IconZap },
    { label: 'Chats',    view: VIEWS.CHAT,     icon: IconChat, badge: unreadChatCount > 0 ? unreadChatCount : null },
    { label: 'Wallet',   view: VIEWS.WALLET,   icon: IconZap },
    { label: 'Bookings', view: VIEWS.BOOKINGS, icon: IconBriefcase },
    { label: 'Notifications', view: VIEWS.NOTIFICATIONS, icon: IconBell, badge: unreadCount > 0 ? unreadCount : null },
    { label: 'Account',  view: VIEWS.ACCOUNT,  icon: IconUser },
  ]

  const artisanTabs = [
    { label: 'Home',    view: VIEWS.ARTISAN_HOME, icon: IconHome },
    { label: 'Jobs',    view: VIEWS.ARTISAN_JOBS, icon: IconBriefcase },
    { label: 'Chats',   view: VIEWS.CHAT,         icon: IconChat, badge: unreadChatCount > 0 ? unreadChatCount : null },
    { label: 'Wallet',  view: VIEWS.WALLET,       icon: IconZap },
    { label: 'Notifications', view: VIEWS.NOTIFICATIONS, icon: IconBell, badge: unreadCount > 0 ? unreadCount : null },
    { label: 'Account', view: VIEWS.ACCOUNT,      icon: IconUser },
  ]

  const tabs = isHomeowner ? homeownerTabs : artisanTabs

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-white border-r border-border sticky top-0 h-screen">
      {/* Brand */}
      <div className="px-5 h-16 flex items-center border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold" style={{ background: '#2A5A27' }}>F</div>
          <div>
            <p className="font-bold text-ink leading-tight">Fix9ja</p>
            <p className="text-2xs text-ink-3 leading-tight">{isHomeowner ? 'Homeowner' : 'Artisan'}</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
        {tabs.map((tab) => {
          const active = currentView === tab.view
          const IconCmp = tab.icon
          return (
            <button
              key={tab.label}
              onClick={() => goView(tab.view)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors relative ${
                active ? 'bg-green-lt text-brand' : 'text-ink-2 hover:bg-surface'
              }`}
            >
              <IconCmp filled={active} />
              <span className="flex-1 text-left">{tab.label}</span>
              {tab.badge && (
                <span className="min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full text-white text-2xs font-bold" style={{ background: '#EF4444' }}>
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Mode switcher */}
      {userProfile && (
        <div className="p-3 border-t border-border">
          <button
            onClick={() => switchMode(isHomeowner ? MODES.ARTISAN : MODES.HOMEOWNER)}
            className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-surface text-ink-2 hover:bg-border transition-colors"
          >
            {isHomeowner
              ? providerProfile ? 'Switch to Artisan mode' : 'Set up artisan profile'
              : 'Switch to Homeowner mode'}
          </button>
        </div>
      )}

      {/* User */}
      {userProfile && (
        <div className="p-3 border-t border-border flex items-center gap-2">
          {userProfile.photoURL ? (
            <img src={userProfile.photoURL} alt="" className="w-9 h-9 rounded-full object-cover" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-surface flex items-center justify-center text-sm font-bold text-ink-2">
              {(userProfile.fullName || userProfile.email || '?').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-ink truncate">{userProfile.fullName || 'User'}</p>
            <p className="text-2xs text-ink-3 truncate">{userProfile.email}</p>
          </div>
        </div>
      )}
    </aside>
  )
}

export default SideNav