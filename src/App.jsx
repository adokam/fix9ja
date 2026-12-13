import React from 'react'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { AppProvider, useApp, VIEWS } from './context/AppContext'
import { isSupabaseConfigured, supabaseConfigMessage } from './supabase/client'

import Splash         from './pages/Splash'
import Landing        from './pages/Landing'
import Auth           from './pages/Auth'
import Home           from './pages/Home'
import ArtisanHome    from './pages/ArtisanHome'
import Services       from './pages/Services'
import ArtisanProfile from './pages/ArtisanProfile'
import Chat           from './pages/Chat'
import ChatActive     from './pages/ChatActive'
import Wallet         from './pages/Wallet'
import Bills          from './pages/Bills'
import Account        from './pages/Account'
import Notifications  from './pages/Notifications'
import Bookings       from './pages/Bookings'
import ArtisanJobs    from './pages/ArtisanJobs'
import Referral       from './pages/Referral'
import KYC            from './pages/KYC'
import ArtisanOnboarding from './pages/ArtisanOnboarding'

// Legal info pages. Reachable from the account screen plus landing footer.
import Terms        from './pages/legal/Terms'
import Privacy      from './pages/legal/Privacy'
import HowItWorks   from './pages/legal/HowItWorks'
import About        from './pages/legal/About'
import Contact      from './pages/legal/Contact'

const ViewRouter = () => {
  const { currentView, VIEWS: V } = useApp()
  const views = {
    [V.SPLASH]:          <Splash />,
    [V.LANDING]:         <Landing />,
    [V.AUTH]:            <Auth />,
    [V.HOME]:            <Home />,
    [V.ARTISAN_HOME]:    <ArtisanHome />,
    [V.SERVICES]:        <Services />,
    [V.ARTISAN_PROFILE]: <ArtisanProfile />,
    [V.CHAT]:            <Chat />,
    [V.CHAT_ACTIVE]:     <ChatActive />,
    [V.WALLET]:          <Wallet />,
    [V.BILLS]:           <Bills />,
    [V.ACCOUNT]:         <Account />,
    [V.NOTIFICATIONS]:   <Notifications />,
    [V.BOOKINGS]:        <Bookings />,
    [V.ARTISAN_JOBS]:    <ArtisanJobs />,
    [V.REFERRAL]:        <Referral />,
    [V.KYC]:             <KYC />,
    [V.ARTISAN_ONBOARDING]: <ArtisanOnboarding />,
    [V.TERMS]:           <Terms />,
    [V.PRIVACY]:         <Privacy />,
    [V.HOW_IT_WORKS]:    <HowItWorks />,
    [V.ABOUT]:           <About />,
    [V.CONTACT]:         <Contact />,
  }
  return views[currentView] || <Splash />
}

const SetupScreen = () => (
  <div className="min-h-screen bg-surface flex items-center justify-center px-4">
    <div className="w-full max-w-md bg-white rounded-lg border border-border shadow-card p-6 text-center">
      <h1 className="text-xl font-bold text-ink mb-2">Fix9ja setup is not complete</h1>
      <p className="text-sm text-ink-3">{supabaseConfigMessage}</p>
      <p className="text-sm text-ink-3 mt-3">
        Add VITE_SUPABASE_URL plus VITE_SUPABASE_ANON_KEY to this deployment. Then redeploy.
      </p>
    </div>
  </div>
)

const App = () => {
  if (!isSupabaseConfigured) return <SetupScreen />
  return (
    <AuthProvider>
      <AppProvider>
        <ViewRouter />
        <Toaster
          position="top-center"
          gutter={8}
          containerStyle={{ top: 16 }}
          toastOptions={{
            duration: 3500,
            style: { maxWidth: 'calc(100% - 2rem)', fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '0.9rem', fontWeight: '500', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', padding: '12px 16px' },
            success: { style: { background: '#F0FDF4', color: '#2A5A27', border: '1px solid #bbf7d0' }, iconTheme: { primary: '#2A5A27', secondary: '#F0FDF4' } },
            error:   { style: { background: '#FEF2F2', color: '#991b1b', border: '1px solid #fecaca' }, iconTheme: { primary: '#EF4444', secondary: '#FEF2F2' } },
          }}
        />
      </AppProvider>
    </AuthProvider>
  )
}

export default App
