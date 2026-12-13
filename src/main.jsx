import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  componentDidCatch(error) { this.setState({ error }) }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-surface flex items-center justify-center px-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-border shadow-card p-8 text-center">
            <p className="font-serif italic text-3xl text-navy">Fix<span className="text-orange">9</span>ja</p>
            <h1 className="text-xl font-bold text-ink mt-4 mb-2">Something went wrong</h1>
            <p className="text-sm text-ink-3 mb-6">Please reload the page. If it keeps happening, try again later.</p>
            <button onClick={() => window.location.reload()} className="btn-primary w-full">Reload Fix9ja</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
)

// PWA service worker. Auto update keeps the app shell fresh so users
// are not trapped on old code after a new deployment.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({ immediate: true })
  }).catch(() => {})
}
