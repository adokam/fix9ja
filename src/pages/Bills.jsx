import React, { useState, useEffect, useCallback } from 'react'
import { Smartphone, Wifi, Lightbulb, Tv, Dice5, CheckCircle2 } from 'lucide-react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Modal from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useWallet } from '../hooks/useWallet'
import { useBills } from '../hooks/useBills'
import { formatNaira } from '../utils/format'
import { isValidNigerianPhone } from '../utils/validators'
import {
  NETWORKS, ELECTRICITY_DISCOS, CABLE_PROVIDERS, BETTING_PLATFORMS,
} from '../utils/constants'
import ComingNext from '../components/ui/ComingNext'

// =============================================
// BILL CATEGORY TABS
// =============================================
const TABS = [
  { key: 'airtime',     label: 'Airtime',   Icon: Smartphone },
  { key: 'data',        label: 'Data',      Icon: Wifi },
  { key: 'electricity', label: 'NEPA',      Icon: Lightbulb },
  { key: 'cable',       label: 'Cable TV',  Icon: Tv },
  { key: 'betting',     label: 'Betting',   Icon: Dice5 },
]

// =============================================
// SHARED: SUCCESS MODAL
// =============================================
const SuccessModal = ({ open, onClose, title, message, token }) => (
  <Modal open={open} onClose={onClose} showHandle>
    <div className="flex flex-col items-center text-center gap-4 py-4">
      <div className="w-16 h-16 rounded-full bg-green-lt flex items-center justify-center text-brand"><CheckCircle2 size={32} /></div>
      <div>
        <h3 className="text-lg font-bold text-ink mb-1">{title}</h3>
        <p className="text-sm text-ink-2">{message}</p>
        {token && (
          <div className="mt-3 p-3 bg-surface rounded-sm border border-border">
            <p className="text-xs text-ink-3 mb-1">Your Token</p>
            <p className="text-base font-bold text-ink tracking-widest">{token}</p>
          </div>
        )}
      </div>
      <button onClick={onClose} className="btn-primary w-full">Done</button>
    </div>
  </Modal>
)

// =============================================
// SHARED: CONFIRM MODAL
// =============================================
const ConfirmModal = ({ open, onClose, onConfirm, loading, title, rows }) => (
  <Modal open={open} onClose={onClose} title={title} showHandle showClose>
    <div className="flex flex-col gap-3 pb-2">
      <div className="rounded-md border border-border bg-surface p-4 flex flex-col gap-2.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between">
            <p className="text-sm text-ink-3">{r.label}</p>
            <p className="text-sm font-bold text-ink">{r.value}</p>
          </div>
        ))}
      </div>
      <button onClick={onConfirm} disabled={loading} className="btn-primary w-full py-4">
        {loading ? <Spinner size="sm" color="white" /> : 'Confirm Payment'}
      </button>
      <button onClick={onClose} className="btn-ghost w-full">Cancel</button>
    </div>
  </Modal>
)

// =============================================
// AIRTIME TAB
// =============================================
const AirtimeTab = ({ balance, onSuccess }) => {
  const { buyAirtime, loading } = useBills()
  const { userProfile }         = useAuth()

  const [network,  setNetwork]  = useState('')
  const [phone,    setPhone]    = useState(userProfile?.phone || '')
  const [amount,   setAmount]   = useState('')
  const [confirm,  setConfirm]  = useState(false)
  const [errors,   setErrors]   = useState({})

  const QUICK = [100, 200, 500, 1000, 2000, 5000]

  const validate = () => {
    const errs = {}
    if (!network)                      errs.network = 'Select a network'
    if (!isValidNigerianPhone(phone))  errs.phone   = 'Enter a valid phone number'
    const amt = parseFloat(amount)
    if (!amount || amt < 50)           errs.amount  = 'Minimum airtime is N50'
    if (amt > balance)                 errs.amount  = 'Insufficient wallet balance'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handlePay = async () => {
    const ok = await buyAirtime(network, phone, parseFloat(amount))
    setConfirm(false)
    if (ok) onSuccess('Airtime Purchased', `N${amount} airtime sent to ${phone}`)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Network */}
      <div>
        <p className="text-sm font-semibold text-ink-2 mb-2">Network</p>
        <div className="grid grid-cols-4 gap-2">
          {NETWORKS.map((n) => (
            <button
              key={n.value}
              onClick={() => { setNetwork(n.value); setErrors((p) => ({ ...p, network: '' })) }}
              className={`py-3 rounded-sm border text-sm font-bold transition-all active:scale-95 ${
                network === n.value
                  ? 'bg-brand text-white border-brand'
                  : 'bg-white text-ink-2 border-border'
              }`}
            >
              {n.label}
            </button>
          ))}
        </div>
        {errors.network && <p className="text-xs text-danger mt-1">{errors.network}</p>}
      </div>

      {/* Phone */}
      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">Phone Number</label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 11)); setErrors((p) => ({ ...p, phone: '' })) }}
          placeholder="08012345678"
          inputMode="numeric"
          className={`input-field ${errors.phone ? 'error' : ''}`}
        />
        {errors.phone && <p className="text-xs text-danger mt-1">{errors.phone}</p>}
      </div>

      {/* Quick amounts */}
      <div>
        <p className="text-sm font-semibold text-ink-2 mb-2">Amount</p>
        <div className="grid grid-cols-3 gap-2 mb-2">
          {QUICK.map((q) => (
            <button
              key={q}
              onClick={() => { setAmount(String(q)); setErrors((p) => ({ ...p, amount: '' })) }}
              className={`py-2.5 rounded-sm border text-sm font-bold transition-all active:scale-95 ${
                amount === String(q)
                  ? 'bg-brand text-white border-brand'
                  : 'bg-white text-ink-2 border-border'
              }`}
            >
              {formatNaira(q)}
            </button>
          ))}
        </div>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-3 font-bold text-sm">N</span>
          <input
            type="number"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setErrors((p) => ({ ...p, amount: '' })) }}
            placeholder="Custom amount"
            inputMode="numeric"
            className={`input-field pl-8 ${errors.amount ? 'error' : ''}`}
          />
        </div>
        {errors.amount && <p className="text-xs text-danger mt-1">{errors.amount}</p>}
      </div>

      <button
        onClick={() => { if (validate()) setConfirm(true) }}
        className="btn-primary w-full py-4"
      >
        Buy Airtime
      </button>

      <ConfirmModal
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={handlePay}
        loading={loading}
        title="Confirm Airtime Purchase"
        rows={[
          { label: 'Network', value: network.toUpperCase() },
          { label: 'Phone',   value: phone },
          { label: 'Amount',  value: formatNaira(parseFloat(amount)) },
        ]}
      />
    </div>
  )
}

// =============================================
// DATA TAB
// =============================================
const DataTab = ({ balance, onSuccess }) => {
  const { getDataPlans, buyData, loading } = useBills()
  const { userProfile }                    = useAuth()

  const [network,  setNetwork]  = useState('')
  const [phone,    setPhone]    = useState(userProfile?.phone || '')
  const [plans,    setPlans]    = useState([])
  const [selected, setSelected] = useState(null)
  const [confirm,  setConfirm]  = useState(false)
  const [errors,   setErrors]   = useState({})
  const [planLoad, setPlanLoad] = useState(false)

  const DATA_SERVICE_IDS = { mtn: 'mtn-data', airtel: 'airtel-data', glo: 'glo-data', '9mobile': 'etisalat-data' }

  useEffect(() => {
    if (!network) return
    setPlanLoad(true)
    getDataPlans(DATA_SERVICE_IDS[network] || `${network}-data`)
      .then((r) => setPlans(r.plans || []))
      .finally(() => setPlanLoad(false))
  }, [network])

  const validate = () => {
    const errs = {}
    if (!network)                     errs.network  = 'Select a network'
    if (!isValidNigerianPhone(phone)) errs.phone    = 'Enter a valid phone number'
    if (!selected)                    errs.plan     = 'Select a data plan'
    if (selected && parseFloat(selected.variation_amount) > balance) errs.plan = 'Insufficient wallet balance'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handlePay = async () => {
    const serviceID = DATA_SERVICE_IDS[network] || `${network}-data`
    const ok = await buyData(serviceID, selected.variation_code, phone, parseFloat(selected.variation_amount))
    setConfirm(false)
    if (ok) onSuccess('Data Purchased', `${selected.name} sent to ${phone}`)
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-semibold text-ink-2 mb-2">Network</p>
        <div className="grid grid-cols-4 gap-2">
          {NETWORKS.map((n) => (
            <button key={n.value} onClick={() => { setNetwork(n.value); setSelected(null); setErrors({}) }}
              className={`py-3 rounded-sm border text-sm font-bold transition-all active:scale-95 ${network === n.value ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border'}`}>
              {n.label}
            </button>
          ))}
        </div>
        {errors.network && <p className="text-xs text-danger mt-1">{errors.network}</p>}
      </div>

      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">Phone Number</label>
        <input type="tel" value={phone}
          onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 11)); setErrors((p) => ({ ...p, phone: '' })) }}
          placeholder="08012345678" inputMode="numeric"
          className={`input-field ${errors.phone ? 'error' : ''}`}
        />
        {errors.phone && <p className="text-xs text-danger mt-1">{errors.phone}</p>}
      </div>

      {network && (
        <div>
          <p className="text-sm font-semibold text-ink-2 mb-2">Select Plan</p>
          {planLoad ? (
            <div className="flex items-center gap-2 py-4">
              <Spinner size="sm" />
              <p className="text-sm text-ink-3">Loading plans...</p>
            </div>
          ) : plans.length === 0 ? (
            <p className="text-sm text-ink-3 py-4">No plans available</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 max-h-[240px] overflow-y-auto">
              {plans.map((plan) => (
                <button key={plan.variation_code}
                  onClick={() => { setSelected(plan); setErrors((p) => ({ ...p, plan: '' })) }}
                  className={`p-3 rounded-sm border text-left transition-all active:scale-95 ${selected?.variation_code === plan.variation_code ? 'border-brand bg-green-lt' : 'border-border bg-white'}`}>
                  <p className="text-xs font-bold text-ink truncate">{plan.name}</p>
                  <p className="text-sm font-bold text-brand">{formatNaira(plan.variation_amount)}</p>
                </button>
              ))}
            </div>
          )}
          {errors.plan && <p className="text-xs text-danger mt-1">{errors.plan}</p>}
        </div>
      )}

      <button onClick={() => { if (validate()) setConfirm(true) }} className="btn-primary w-full py-4">
        Buy Data
      </button>

      <ConfirmModal
        open={confirm} onClose={() => setConfirm(false)}
        onConfirm={handlePay} loading={loading} title="Confirm Data Purchase"
        rows={[
          { label: 'Network', value: network.toUpperCase() },
          { label: 'Phone',   value: phone },
          { label: 'Plan',    value: selected?.name || '' },
          { label: 'Amount',  value: formatNaira(parseFloat(selected?.variation_amount || 0)) },
        ]}
      />
    </div>
  )
}

// =============================================
// ELECTRICITY TAB
// =============================================
const ElectricityTab = ({ balance, onSuccess }) => {
  const { verifyMeter, payElectricity, loading } = useBills()
  const { userProfile }                           = useAuth()

  const [disco,        setDisco]        = useState('')
  const [meterType,    setMeterType]    = useState('prepaid')
  const [meterNumber,  setMeterNumber]  = useState('')
  const [customerName, setCustomerName] = useState('')
  const [phone,        setPhone]        = useState(userProfile?.phone || '')
  const [amount,       setAmount]       = useState('')
  const [verifying,    setVerifying]    = useState(false)
  const [confirm,      setConfirm]      = useState(false)
  const [errors,       setErrors]       = useState({})

  const QUICK = [1000, 2000, 5000, 10000]

  const handleVerify = async () => {
    if (!disco || !meterNumber || meterNumber.length < 11) return
    setVerifying(true)
    try {
      const result = await verifyMeter(disco, meterNumber, meterType)
      setCustomerName(result.customerName || 'Verified')
      setErrors((p) => ({ ...p, meter: '' }))
    } catch {
      setErrors((p) => ({ ...p, meter: 'Meter number could not be verified. Check and try again.' }))
      setCustomerName('')
    } finally {
      setVerifying(false)
    }
  }

  useEffect(() => {
    if (meterNumber.length >= 11 && disco) handleVerify()
    else setCustomerName('')
  }, [meterNumber, disco, meterType])

  const validate = () => {
    const errs = {}
    if (!disco)                             errs.disco   = 'Select your DISCO'
    if (meterNumber.length < 11)            errs.meter   = 'Enter a valid meter number'
    if (!customerName)                      errs.meter   = 'Meter not verified yet'
    if (!isValidNigerianPhone(phone))       errs.phone   = 'Enter a valid phone number'
    const amt = parseFloat(amount)
    if (!amount || amt < 1000)              errs.amount  = 'Minimum electricity payment is N1,000'
    if (amt > balance)                      errs.amount  = 'Insufficient wallet balance'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handlePay = async () => {
    const result = await payElectricity({ serviceID: disco, meterNumber, meterType, amount: parseFloat(amount), phone, customerName })
    setConfirm(false)
    if (result.success) onSuccess('Electricity Payment Successful', `Payment for ${customerName}`, result.token)
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">Electricity Provider (DISCO)</label>
        <select value={disco} onChange={(e) => { setDisco(e.target.value); setErrors((p) => ({ ...p, disco: '' })) }}
          className={`input-field ${errors.disco ? 'error' : ''}`}>
          <option value="">Select your DISCO</option>
          {ELECTRICITY_DISCOS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
        {errors.disco && <p className="text-xs text-danger mt-1">{errors.disco}</p>}
      </div>

      <div>
        <p className="text-sm font-semibold text-ink-2 mb-2">Meter Type</p>
        <div className="flex gap-2">
          {['prepaid', 'postpaid'].map((t) => (
            <button key={t} onClick={() => setMeterType(t)}
              className={`flex-1 py-2.5 rounded-sm border text-sm font-bold capitalize transition-all ${meterType === t ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">Meter Number</label>
        <input type="text" value={meterNumber}
          onChange={(e) => { setMeterNumber(e.target.value.replace(/\D/g, '').slice(0, 13)); setErrors((p) => ({ ...p, meter: '' })) }}
          placeholder="11-13 digit meter number" inputMode="numeric"
          className={`input-field ${errors.meter ? 'error' : ''}`}
        />
        {errors.meter && <p className="text-xs text-danger mt-1">{errors.meter}</p>}
        {verifying && <div className="flex items-center gap-2 mt-1"><Spinner size="sm" /><p className="text-xs text-ink-3">Verifying meter...</p></div>}
        {customerName && !verifying && (
          <div className="flex items-center gap-1.5 mt-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2A5A27" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            <p className="text-xs font-bold text-brand">{customerName}</p>
          </div>
        )}
      </div>

      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">Phone Number</label>
        <input type="tel" value={phone}
          onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 11)); setErrors((p) => ({ ...p, phone: '' })) }}
          placeholder="08012345678" inputMode="numeric"
          className={`input-field ${errors.phone ? 'error' : ''}`}
        />
        {errors.phone && <p className="text-xs text-danger mt-1">{errors.phone}</p>}
      </div>

      <div>
        <p className="text-sm font-semibold text-ink-2 mb-2">Amount</p>
        <div className="grid grid-cols-4 gap-2 mb-2">
          {QUICK.map((q) => (
            <button key={q} onClick={() => { setAmount(String(q)); setErrors((p) => ({ ...p, amount: '' })) }}
              className={`py-2.5 rounded-sm border text-sm font-bold transition-all active:scale-95 ${amount === String(q) ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border'}`}>
              {formatNaira(q)}
            </button>
          ))}
        </div>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-3 font-bold text-sm">N</span>
          <input type="number" value={amount}
            onChange={(e) => { setAmount(e.target.value); setErrors((p) => ({ ...p, amount: '' })) }}
            placeholder="Custom amount (min N1,000)" inputMode="numeric"
            className={`input-field pl-8 ${errors.amount ? 'error' : ''}`}
          />
        </div>
        {errors.amount && <p className="text-xs text-danger mt-1">{errors.amount}</p>}
      </div>

      <button onClick={() => { if (validate()) setConfirm(true) }} className="btn-primary w-full py-4">Pay Electricity</button>

      <ConfirmModal
        open={confirm} onClose={() => setConfirm(false)}
        onConfirm={handlePay} loading={loading} title="Confirm Electricity Payment"
        rows={[
          { label: 'Customer',     value: customerName },
          { label: 'Meter',        value: meterNumber },
          { label: 'Meter Type',   value: meterType },
          { label: 'Amount',       value: formatNaira(parseFloat(amount || 0)) },
        ]}
      />
    </div>
  )
}

// =============================================
// CABLE TV TAB
// =============================================
const CableTab = ({ balance, onSuccess }) => {
  const { verifySmartCard, getCablePlans, payCable, loading } = useBills()
  const { userProfile }                                        = useAuth()

  const [provider,     setProvider]     = useState('')
  const [smartCard,    setSmartCard]    = useState('')
  const [customerName, setCustomerName] = useState('')
  const [plans,        setPlans]        = useState([])
  const [selected,     setSelected]     = useState(null)
  const [phone,        setPhone]        = useState(userProfile?.phone || '')
  const [verifying,    setVerifying]    = useState(false)
  const [planLoad,     setPlanLoad]     = useState(false)
  const [confirm,      setConfirm]      = useState(false)
  const [errors,       setErrors]       = useState({})

  useEffect(() => {
    if (!provider) return
    setPlanLoad(true)
    getCablePlans(provider)
      .then((r) => setPlans(r.plans || []))
      .finally(() => setPlanLoad(false))
  }, [provider])

  useEffect(() => {
    if (smartCard.length >= 10 && provider) {
      setVerifying(true)
      verifySmartCard(provider, smartCard)
        .then((r) => { setCustomerName(r.customerName || 'Verified'); setErrors((p) => ({ ...p, card: '' })) })
        .catch(() => { setErrors((p) => ({ ...p, card: 'Could not verify smart card.' })); setCustomerName('') })
        .finally(() => setVerifying(false))
    } else {
      setCustomerName('')
    }
  }, [smartCard, provider])

  const validate = () => {
    const errs = {}
    if (!provider)                    errs.provider = 'Select a provider'
    if (!smartCard)                   errs.card     = 'Enter your smart card number'
    if (!customerName)                errs.card     = 'Smart card not verified'
    if (!selected)                    errs.plan     = 'Select a plan'
    if (!isValidNigerianPhone(phone)) errs.phone    = 'Enter a valid phone number'
    if (selected && parseFloat(selected.variation_amount) > balance) errs.plan = 'Insufficient balance'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handlePay = async () => {
    const ok = await payCable({ serviceID: provider, variationCode: selected.variation_code, smartCard, phone, amount: parseFloat(selected.variation_amount), customerName })
    setConfirm(false)
    if (ok) onSuccess('Cable TV Renewed', `${provider.toUpperCase()} subscription renewed for ${customerName}`)
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-semibold text-ink-2 mb-2">Provider</p>
        <div className="grid grid-cols-3 gap-2">
          {CABLE_PROVIDERS.map((p) => (
            <button key={p.value} onClick={() => { setProvider(p.value); setSelected(null); setErrors({}) }}
              className={`py-3 rounded-sm border text-sm font-bold transition-all active:scale-95 ${provider === p.value ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border'}`}>
              {p.label}
            </button>
          ))}
        </div>
        {errors.provider && <p className="text-xs text-danger mt-1">{errors.provider}</p>}
      </div>

      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">Smart Card / IUC Number</label>
        <input type="text" value={smartCard}
          onChange={(e) => { setSmartCard(e.target.value.replace(/\D/g, '')); setErrors((p) => ({ ...p, card: '' })) }}
          placeholder="Enter your smart card number" inputMode="numeric"
          className={`input-field ${errors.card ? 'error' : ''}`}
        />
        {errors.card && <p className="text-xs text-danger mt-1">{errors.card}</p>}
        {verifying && <div className="flex items-center gap-2 mt-1"><Spinner size="sm" /><p className="text-xs text-ink-3">Verifying...</p></div>}
        {customerName && !verifying && (
          <div className="flex items-center gap-1.5 mt-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2A5A27" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            <p className="text-xs font-bold text-brand">{customerName}</p>
          </div>
        )}
      </div>

      {provider && (
        <div>
          <p className="text-sm font-semibold text-ink-2 mb-2">Select Plan</p>
          {planLoad ? (
            <div className="flex items-center gap-2 py-4"><Spinner size="sm" /><p className="text-sm text-ink-3">Loading plans...</p></div>
          ) : (
            <div className="flex flex-col gap-2 max-h-[200px] overflow-y-auto">
              {plans.map((plan) => (
                <button key={plan.variation_code}
                  onClick={() => { setSelected(plan); setErrors((p) => ({ ...p, plan: '' })) }}
                  className={`p-3 rounded-sm border text-left transition-all ${selected?.variation_code === plan.variation_code ? 'border-brand bg-green-lt' : 'border-border bg-white'}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink">{plan.name}</p>
                    <p className="text-sm font-bold text-brand">{formatNaira(plan.variation_amount)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {errors.plan && <p className="text-xs text-danger mt-1">{errors.plan}</p>}
        </div>
      )}

      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">Phone Number</label>
        <input type="tel" value={phone}
          onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 11)); setErrors((p) => ({ ...p, phone: '' })) }}
          placeholder="08012345678" inputMode="numeric"
          className={`input-field ${errors.phone ? 'error' : ''}`}
        />
        {errors.phone && <p className="text-xs text-danger mt-1">{errors.phone}</p>}
      </div>

      <button onClick={() => { if (validate()) setConfirm(true) }} className="btn-primary w-full py-4">Pay Cable TV</button>

      <ConfirmModal
        open={confirm} onClose={() => setConfirm(false)}
        onConfirm={handlePay} loading={loading} title="Confirm Cable TV Payment"
        rows={[
          { label: 'Provider',  value: provider.toUpperCase() },
          { label: 'Customer',  value: customerName },
          { label: 'Plan',      value: selected?.name || '' },
          { label: 'Amount',    value: formatNaira(parseFloat(selected?.variation_amount || 0)) },
        ]}
      />
    </div>
  )
}

// =============================================
// BETTING TAB
// =============================================
const BettingTab = ({ balance, onSuccess }) => {
  const { fundBetting, loading } = useBills()
  const { userProfile }          = useAuth()

  const [platform,    setPlatform]    = useState('')
  const [customerId,  setCustomerId]  = useState('')
  const [amount,      setAmount]      = useState('')
  const [phone,       setPhone]       = useState(userProfile?.phone || '')
  const [confirm,     setConfirm]     = useState(false)
  const [errors,      setErrors]      = useState({})

  const QUICK = [500, 1000, 2000, 5000]

  const validate = () => {
    const errs = {}
    if (!platform)                    errs.platform   = 'Select a platform'
    if (!customerId.trim())           errs.customerId = 'Enter your betting account ID'
    if (!isValidNigerianPhone(phone)) errs.phone      = 'Enter a valid phone number'
    const amt = parseFloat(amount)
    if (!amount || amt < 100)         errs.amount     = 'Minimum betting fund is N100'
    if (amt > balance)                errs.amount     = 'Insufficient wallet balance'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handlePay = async () => {
    const ok = await fundBetting(platform, customerId, parseFloat(amount), phone)
    setConfirm(false)
    if (ok) onSuccess('Betting Account Funded', `${platform} account ${customerId} funded with ${formatNaira(parseFloat(amount))}`)
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-semibold text-ink-2 mb-2">Platform</p>
        <div className="grid grid-cols-2 gap-2">
          {BETTING_PLATFORMS.map((p) => (
            <button key={p.value} onClick={() => { setPlatform(p.value); setErrors((p) => ({ ...p, platform: '' })) }}
              className={`py-3 rounded-sm border text-sm font-bold transition-all active:scale-95 ${platform === p.value ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border'}`}>
              {p.label}
            </button>
          ))}
        </div>
        {errors.platform && <p className="text-xs text-danger mt-1">{errors.platform}</p>}
      </div>

      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">Betting Account ID</label>
        <input type="text" value={customerId}
          onChange={(e) => { setCustomerId(e.target.value); setErrors((p) => ({ ...p, customerId: '' })) }}
          placeholder="Your betting username or ID"
          className={`input-field ${errors.customerId ? 'error' : ''}`}
        />
        {errors.customerId && <p className="text-xs text-danger mt-1">{errors.customerId}</p>}
      </div>

      <div>
        <label className="text-sm font-semibold text-ink-2 block mb-1.5">Phone Number</label>
        <input type="tel" value={phone}
          onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 11)); setErrors((p) => ({ ...p, phone: '' })) }}
          placeholder="08012345678" inputMode="numeric"
          className={`input-field ${errors.phone ? 'error' : ''}`}
        />
        {errors.phone && <p className="text-xs text-danger mt-1">{errors.phone}</p>}
      </div>

      <div>
        <p className="text-sm font-semibold text-ink-2 mb-2">Amount</p>
        <div className="grid grid-cols-4 gap-2 mb-2">
          {QUICK.map((q) => (
            <button key={q} onClick={() => { setAmount(String(q)); setErrors((p) => ({ ...p, amount: '' })) }}
              className={`py-2.5 rounded-sm border text-sm font-bold transition-all active:scale-95 ${amount === String(q) ? 'bg-brand text-white border-brand' : 'bg-white text-ink-2 border-border'}`}>
              {formatNaira(q)}
            </button>
          ))}
        </div>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-3 font-bold text-sm">N</span>
          <input type="number" value={amount}
            onChange={(e) => { setAmount(e.target.value); setErrors((p) => ({ ...p, amount: '' })) }}
            placeholder="Custom amount" inputMode="numeric"
            className={`input-field pl-8 ${errors.amount ? 'error' : ''}`}
          />
        </div>
        {errors.amount && <p className="text-xs text-danger mt-1">{errors.amount}</p>}
      </div>

      <button onClick={() => { if (validate()) setConfirm(true) }} className="btn-primary w-full py-4">Fund Betting Account</button>

      <ConfirmModal
        open={confirm} onClose={() => setConfirm(false)}
        onConfirm={handlePay} loading={loading} title="Confirm Betting Fund"
        rows={[
          { label: 'Platform',   value: platform },
          { label: 'Account ID', value: customerId },
          { label: 'Amount',     value: formatNaira(parseFloat(amount || 0)) },
        ]}
      />
    </div>
  )
}

// =============================================
// BILLS PAGE
// =============================================
const Bills = () => {
  const { viewParams } = useApp()
  const { balance }    = useWallet()

  const getInitialTab = () => {
    const tab = viewParams?.tab
    if (tab === 'nepa' || tab === 'electricity') return 'electricity'
    if (tab === 'cable tv' || tab === 'cable')   return 'cable'
    if (TABS.find((t) => t.key === tab))          return tab
    return 'airtime'
  }

  const [activeTab, setActiveTab] = useState(getInitialTab())
  const [success,   setSuccess]   = useState(null) // { title, message, token }

  const onSuccess = (title, message, token = null) => {
    setSuccess({ title, message, token })
  }

  return (
    <AppShell>
      <PageHeader title="Pay Bills" />
      <ComingNext title="Bills come in the next step" />

      {/* Balance strip */}
      <div className="px-content py-3 border-b border-border bg-white flex items-center justify-between">
        <p className="text-sm text-ink-3">Wallet Balance</p>
        <p className="text-base font-bold text-ink">{formatNaira(balance)}</p>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 px-content py-3 overflow-x-auto scroll-smooth-x border-b border-border bg-white">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold border transition-all ${
              activeTab === tab.key
                ? 'bg-brand text-white border-brand'
                : 'bg-white text-ink-2 border-border'
            }`}
          >
            <tab.Icon size={14} strokeWidth={2} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="px-content py-5 pb-8">
        {activeTab === 'airtime'     && <AirtimeTab     balance={balance} onSuccess={onSuccess} />}
        {activeTab === 'data'        && <DataTab        balance={balance} onSuccess={onSuccess} />}
        {activeTab === 'electricity' && <ElectricityTab balance={balance} onSuccess={onSuccess} />}
        {activeTab === 'cable'       && <CableTab       balance={balance} onSuccess={onSuccess} />}
        {activeTab === 'betting'     && <BettingTab     balance={balance} onSuccess={onSuccess} />}
      </div>

      <SuccessModal
        open={!!success}
        onClose={() => setSuccess(null)}
        title={success?.title}
        message={success?.message}
        token={success?.token}
      />
    </AppShell>
  )
}

export default Bills
