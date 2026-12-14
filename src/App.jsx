import React, { Suspense, lazy } from 'react'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { AppProvider, useApp } from './context/AppContext'
import { NotificationsProvider } from './context/NotificationsContext'
import { isSupabaseConfigured, supabaseConfigMessage } from './supabase/client'

const Splash = lazy(() => import('./pages/Splash'))
const Landing = lazy(() => import('./pages/Landing'))
const Auth = lazy(() => import('./pages/Auth'))
const Home = lazy(() => import('./pages/Home'))
const ArtisanHome = lazy(() => import('./pages/ArtisanHome'))
const Services = lazy(() => import('./pages/Services'))
const ArtisanProfile = lazy(() => import('./pages/ArtisanProfile'))
const Chat = lazy(() => import('./pages/Chat'))
const ChatActive = lazy(() => import('./pages/ChatActive'))
const Wallet = lazy(() => import('./pages/Wallet'))
const Bills = lazy(() => import('./pages/Bills'))
const Account = lazy(() => import('./pages/Account'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Bookings = lazy(() => import('./pages/Bookings'))
const ArtisanJobs = lazy(() => import('./pages/ArtisanJobs'))
const Referral = lazy(() => import('./pages/Referral'))
const KYC = lazy(() => import('./pages/KYC'))
const ArtisanOnboarding = lazy(() => import('./pages/ArtisanOnboarding'))
const Terms = lazy(() => import('./pages/legal/Terms'))
const Privacy = lazy(() => import('./pages/legal/Privacy'))
const HowItWorks = lazy(() => import('./pages/legal/HowItWorks'))
const About = lazy(() => import('./pages/legal/About'))
const Contact = lazy(() => import('./pages/legal/Contact'))
const Admin = lazy(() => import('./pages/Admin'))

const PageLoading = () => (
  <div className="min-h-screen bg-navy flex flex-col items-center justify-center px-6 text-center">
    <p className="font-serif italic text-4xl text-white">Fix<span className="text-orange">9</span>ja</p>
    <p className="text-xs font-semibold tracking-[0.25em] uppercase text-white/60 mt-3">Your Home, Completely Sorted</p>
  </div>
)

const NotFound = () => {
  const { goView, VIEWS } = useApp()
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-border shadow-card p-8 text-center">
        <p className="font-serif italic text-3xl text-navy">Fix<span className="text-orange">9</span>ja</p>
        <h1 className="text-xl font-bold text-ink mt-4 mb-2">This page does not exist</h1>
        <p className="text-sm text-ink-3 mb-6">The link may be old or typed wrong. Start from the home page or browse services.</p>
        <div className="flex flex-col gap-3">
          <button onClick={() => goView(VIEWS.LANDING)} className="btn-primary w-full">Go to home page</button>
          <button onClick={() => goView(VIEWS.SERVICES)} className="btn-outline w-full">Browse services</button>
        </div>
      </div>
    </div>
  )
}

const ViewRouter = () => {
  const { currentView, VIEWS: V, isUnknownRoute } = useApp()
  const views = {
    [V.SPLASH]: <Splash />,
    [V.LANDING]: <Landing />,
    [V.AUTH]: <Auth />,
    [V.HOME]: <Home />,
    [V.ARTISAN_HOME]: <ArtisanHome />,
    [V.SERVICES]: <Services />,
    [V.ARTISAN_PROFILE]: <ArtisanProfile />,
    [V.CHAT]: <Chat />,
    [V.CHAT_ACTIVE]: <ChatActive />,
    [V.WALLET]: <Wallet />,
    [V.BILLS]: <Bills />,
    [V.ACCOUNT]: <Account />,
    [V.NOTIFICATIONS]: <Notifications />,
    [V.BOOKINGS]: <Bookings />,
    [V.ARTISAN_JOBS]: <ArtisanJobs />,
    [V.REFERRAL]: <Referral />,
    [V.KYC]: <KYC />,
    [V.ARTISAN_ONBOARDING]: <ArtisanOnboarding />,
    [V.TERMS]: <Terms />,
    [V.PRIVACY]: <Privacy />,
    [V.HOW_IT_WORKS]: <HowItWorks />,
    [V.ABOUT]: <About />,
    [V.CONTACT]: <Contact />,
    [V.ADMIN]: <Admin />,
  }
  if (isUnknownRoute || !views[currentView]) return <NotFound />
  return <Suspense fallback={<PageLoading />}>{views[currentView]}</Suspense>
}

const SetupScreen = () => (
  <div className="min-h-screen bg-surface flex items-center justify-center px-4">
    <div className="w-full max-w-md bg-white rounded-2xl border border-border shadow-card p-6 text-center">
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
        <NotificationsProvider>
        <ViewRouter />
        <Toaster
          position="top-center"
          gutter={8}
          containerStyle={{ top: 16 }}
          toastOptions={{
            duration: 3500,
            style: { maxWidth: 'calc(100% - 2rem)', fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '0.9rem', fontWeight: '500', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', padding: '12px 16px' },
            success: { style: { background: '#F0FDF4', color: '#2A5A27', border: '1px solid #bbf7d0' }, iconTheme: { primary: '#2A5A27', secondary: '#F0FDF4' } },
            error: { style: { background: '#FEF2F2', color: '#991b1b', border: '1px solid #fecaca' }, iconTheme: { primary: '#EF4444', secondary: '#FEF2F2' } },
          }}
        />
        </NotificationsProvider>
      </AppProvider>
    </AuthProvider>
  )
}

export default App
