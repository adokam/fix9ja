import React from 'react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'

// =============================================
// ICONS
// =============================================
const IconHome = ({ filled }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? '0' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
    <polyline points="9 22 9 12 15 12 15 22" fill="none" stroke="currentColor" strokeWidth="1.8"/>
  </svg>
)

const IconSearch = ({ filled }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" fill={filled ? 'currentColor' : 'none'} stroke={filled ? 'none' : 'currentColor'}/>
    {filled
      ? <line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" strokeWidth="1.8"/>
      : <line x1="21" y1="21" x2="16.65" y2="16.65"/>
    }
  </svg>
)

const IconZap = ({ filled }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? '0' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
)

const IconChat = ({ filled }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? '0' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
)

const IconUser = ({ filled }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? '0' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
)

const IconBriefcase = ({ filled }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? '0' : '1.8'} strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" fill="none" stroke="currentColor" strokeWidth="1.8"/>
  </svg>
)

// =============================================
// BOTTOM NAV
// =============================================
const BottomNav = () => {
  const { currentView, goView, currentMode, VIEWS, MODES } = useApp()
  const { isArtisan }    = useAuth()
  const { unreadChatCount } = useNotifications()

  const isHomeowner = currentMode === MODES.HOMEOWNER

  // Homeowner tabs
  const homeownerTabs = [
    {
      label:  'Home',
      view:   VIEWS.HOME,
      icon:   (active) => <IconHome filled={active} />,
    },
    {
      label:  'Services',
      view:   VIEWS.SERVICES,
      icon:   (active) => <IconSearch filled={active} />,
    },
    {
      label:  'Bills',
      view:   VIEWS.BILLS,
      icon:   (active) => <IconZap filled={active} />,
    },
    {
      label:  'Chats',
      view:   VIEWS.CHAT,
      icon:   (active) => <IconChat filled={active} />,
      badge:  unreadChatCount > 0 ? unreadChatCount : null,
    },
    {
      label:  'Account',
      view:   VIEWS.ACCOUNT,
      icon:   (active) => <IconUser filled={active} />,
    },
  ]

  // Artisan tabs
  const artisanTabs = [
    {
      label:  'Home',
      view:   VIEWS.ARTISAN_HOME,
      icon:   (active) => <IconHome filled={active} />,
    },
    {
      label:  'Jobs',
      view:   VIEWS.ARTISAN_JOBS,
      icon:   (active) => <IconBriefcase filled={active} />,
    },
    {
      label:  'Chats',
      view:   VIEWS.CHAT,
      icon:   (active) => <IconChat filled={active} />,
      badge:  unreadChatCount > 0 ? unreadChatCount : null,
    },
    {
      label:  'Wallet',
      view:   VIEWS.WALLET,
      icon:   (active) => <IconZap filled={active} />,
    },
    {
      label:  'Account',
      view:   VIEWS.ACCOUNT,
      icon:   (active) => <IconUser filled={active} />,
    },
  ]

  const tabs = isHomeowner ? homeownerTabs : artisanTabs

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 bg-navy lg:hidden"
      style={{
        height:           'calc(64px + env(safe-area-inset-bottom))',
        paddingBottom:    'env(safe-area-inset-bottom)',
        boxShadow:        '0 -4px 12px rgba(0,0,0,0.18)',
      }}
    >
      <div className="flex items-stretch h-full max-w-[480px] mx-auto">
        {tabs.map((tab) => {
          const active = currentView === tab.view
          return (
            <button
              key={tab.label}
              onClick={() => goView(tab.view)}
              aria-label={tab.label}
              aria-current={active ? 'page' : undefined}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 relative transition-colors"
              style={{ color: active ? '#FFFFFF' : 'rgba(255,255,255,0.55)' }}
            >
              {/* Icon */}
              <div className="relative">
                {tab.icon(active)}

                {/* Badge */}
                {tab.badge && (
                  <span
                    className="absolute -top-1 -right-1.5 min-w-[16px] h-4 flex items-center justify-center rounded-full text-white font-bold"
                    style={{ fontSize: '0.6rem', background: '#EF4444', padding: '0 4px' }}
                  >
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </div>

              {/* Label */}
              <span
                className="font-semibold"
                style={{ fontSize: '0.62rem', letterSpacing: '0.01em' }}
              >
                {tab.label}
              </span>

              {/* Active dot indicator */}
              {active && (
                <span
                  className="absolute top-0 left-1/2 -translate-x-1/2 rounded-full"
                  style={{ width: 20, height: 2, background: '#4CAF50' }}
                />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export default BottomNav
