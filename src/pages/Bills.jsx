import React, { useState } from 'react'
import { Smartphone, Wifi, Lightbulb, Tv, Dice5, Clock } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import { useApp } from '../context/AppContext'

// Bills come with the wallet in a later step.
// This screen shows what will be offered. Nothing here can be bought yet.
const SERVICES = [
  { key: 'airtime', label: 'Airtime', note: 'Top up any network', Icon: Smartphone, bg: '#F0FDF4', color: '#2A5A27' },
  { key: 'data', label: 'Data', note: 'Data plans for every network', Icon: Wifi, bg: '#EFF6FF', color: '#1D4ED8' },
  { key: 'electricity', label: 'Electricity', note: 'Prepaid meter tokens', Icon: Lightbulb, bg: '#FEF9EE', color: '#C89B3C' },
  { key: 'cable', label: 'Cable TV', note: 'DSTV, GOtv and Startimes', Icon: Tv, bg: '#FFF1F2', color: '#BE123C' },
  { key: 'betting', label: 'Betting', note: 'Fund a betting account', Icon: Dice5, bg: '#F5F3FF', color: '#6D28D9' },
]

const Bills = () => {
  const { goView, VIEWS, viewParams } = useApp()
  const startKey = SERVICES.some((s) => s.key === viewParams?.tab) ? viewParams.tab : 'airtime'
  const [selected, setSelected] = useState(startKey)
  const current = SERVICES.find((s) => s.key === selected) || SERVICES[0]

  return (
    <AppShell>
      <PageHeader title="Pay Bills" />

      <div className="px-content pt-5 pb-8 flex flex-col gap-5">
        <div className="card p-5 text-center">
          <span className="w-12 h-12 rounded-full bg-surface flex items-center justify-center mx-auto mb-3 text-ink-3">
            <Clock size={24} strokeWidth={1.6} />
          </span>
          <h2 className="text-base font-bold text-ink mb-1">Bills come in the next step</h2>
          <p className="text-sm text-ink-3 leading-relaxed">
            Bill payment opens with the Fix9ja wallet. You cannot buy {current.label.toLowerCase()} here yet.
          </p>
        </div>

        <section>
          <h3 className="section-title">What will be offered</h3>
          <div className="card overflow-hidden divide-y divide-border">
            {SERVICES.map((service) => (
              <button
                key={service.key}
                type="button"
                onClick={() => setSelected(service.key)}
                className={'flex items-center gap-3 w-full p-4 text-left transition-colors ' + (selected === service.key ? 'bg-surface' : 'bg-white')}
              >
                <span className="w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0" style={{ background: service.bg, color: service.color }}>
                  <service.Icon size={20} strokeWidth={1.8} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold text-ink">{service.label}</span>
                  <span className="block text-xs text-ink-3 mt-0.5">{service.note}</span>
                </span>
                <span className="text-2xs font-bold px-2 py-1 rounded-full flex-shrink-0" style={{ background: '#FEF9EE', color: '#C89B3C' }}>
                  Coming later
                </span>
              </button>
            ))}
          </div>
        </section>

        <button onClick={() => goView(VIEWS.SERVICES)} className="btn-primary w-full py-3.5">
          Find an Artisan
        </button>
      </div>
    </AppShell>
  )
}

export default Bills
