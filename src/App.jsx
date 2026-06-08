import React from 'react'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { AppProvider, useApp, VIEWS } from './context/AppContext'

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
  }
  return views[currentView] || <Splash />
}

const App = () => (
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

export default App
