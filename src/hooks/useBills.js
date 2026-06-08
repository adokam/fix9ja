import { useState, useCallback } from 'react'
import { getIdToken } from '../firebase/auth'
import { BACKEND_URL } from '../utils/constants'
import toast from 'react-hot-toast'

export const useBills = () => {
  const [loading, setLoading] = useState(false)

  const callApi = useCallback(async (path, method='POST', body=null) => {
    const token = await getIdToken()
    const res   = await fetch(BACKEND_URL+path, { method, headers:{'Content-Type':'application/json','Authorization':'Bearer '+token}, body: body?JSON.stringify(body):undefined })
    const data  = await res.json()
    if(!res.ok) throw new Error(data.message||'Request failed')
    return data
  }, [])

  const getDataPlans   = useCallback(async (sid) => { try { return await callApi('/bills/data-plans/'+sid,'GET') } catch { return {plans:[]} } }, [callApi])
  const getCablePlans  = useCallback(async (sid) => { try { return await callApi('/bills/cable-plans/'+sid,'GET') } catch { return {plans:[]} } }, [callApi])
  const verifyMeter    = useCallback(async (sid,meter,type) => callApi('/bills/verify-meter','POST',{serviceID:sid,meterNumber:meter,meterType:type}), [callApi])
  const verifySmartCard= useCallback(async (sid,card) => callApi('/bills/verify-smartcard','POST',{serviceID:sid,smartCard:card}), [callApi])

  const buyAirtime = useCallback(async (network,phone,amount) => {
    setLoading(true); try { const r=await callApi('/bills/buy-airtime','POST',{network,phone,amount}); toast.success(r.message||'Airtime purchased!'); return true } catch(e) { toast.error(e.message); return false } finally { setLoading(false) }
  }, [callApi])

  const buyData = useCallback(async (serviceID,variationCode,phone,amount) => {
    setLoading(true); try { const r=await callApi('/bills/buy-data','POST',{serviceID,variationCode,phone,amount}); toast.success(r.message||'Data purchased!'); return true } catch(e) { toast.error(e.message); return false } finally { setLoading(false) }
  }, [callApi])

  const payElectricity = useCallback(async (payload) => {
    setLoading(true); try { const r=await callApi('/bills/pay-electricity','POST',payload); toast.success(r.token?'Payment successful! Token: '+r.token:'Electricity payment successful'); return {success:true,token:r.token} } catch(e) { toast.error(e.message); return {success:false} } finally { setLoading(false) }
  }, [callApi])

  const payCable = useCallback(async (payload) => {
    setLoading(true); try { const r=await callApi('/bills/pay-cable','POST',payload); toast.success(r.message||'Cable TV renewed!'); return true } catch(e) { toast.error(e.message); return false } finally { setLoading(false) }
  }, [callApi])

  const fundBetting = useCallback(async (serviceID,customerId,amount,phone) => {
    setLoading(true); try { const r=await callApi('/bills/fund-betting','POST',{serviceID,customerId,amount,phone}); toast.success(r.message||'Account funded!'); return true } catch(e) { toast.error(e.message); return false } finally { setLoading(false) }
  }, [callApi])

  return { loading, getDataPlans, getCablePlans, verifyMeter, verifySmartCard, buyAirtime, buyData, payElectricity, payCable, fundBetting }
}
