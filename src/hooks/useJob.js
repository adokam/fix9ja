import { useState, useCallback } from 'react'
import { getIdToken } from '../firebase/auth'
import { BACKEND_URL } from '../utils/constants'
import toast from 'react-hot-toast'

export const useJob = () => {
  const [loading, setLoading] = useState(false)

  const callApi = useCallback(async (path, method='POST', body=null) => {
    setLoading(true)
    try {
      const token = await getIdToken()
      const res   = await fetch(BACKEND_URL+path, { method, headers: {'Content-Type':'application/json','Authorization':'Bearer '+token}, body: body ? JSON.stringify(body) : undefined })
      const data  = await res.json()
      if (!res.ok) throw new Error(data.message || 'Request failed')
      return data
    } finally { setLoading(false) }
  }, [])

  const submitQuote    = useCallback(async (jobId,amount,note='') => { try { await callApi('/jobs/'+jobId+'/quote','POST',{amount,note}); toast.success('Quote sent!'); return true } catch(e) { toast.error(e.message||'Could not send quote.'); return false } }, [callApi])
  const acceptQuote    = useCallback(async (jobId) => { try { await callApi('/jobs/'+jobId+'/accept-quote'); toast.success('Quote accepted!'); return true } catch(e) { toast.error(e.message); return false } }, [callApi])
  const payForJob      = useCallback(async (jobId) => { try { await callApi('/jobs/'+jobId+'/pay'); toast.success('Payment successful!'); return true } catch(e) { toast.error(e.message); return false } }, [callApi])
  const markJobDone    = useCallback(async (jobId) => { try { await callApi('/jobs/'+jobId+'/mark-done'); toast.success('Job marked as done!'); return true } catch(e) { toast.error(e.message); return false } }, [callApi])
  const confirmComplete= useCallback(async (jobId) => { try { await callApi('/jobs/'+jobId+'/confirm-complete'); toast.success('Job confirmed complete!'); return true } catch(e) { toast.error(e.message); return false } }, [callApi])
  const openDispute    = useCallback(async (jobId,reason) => { try { await callApi('/jobs/'+jobId+'/dispute','POST',{reason}); toast.success('Dispute opened.'); return true } catch(e) { toast.error(e.message); return false } }, [callApi])

  return { loading, submitQuote, acceptQuote, payForJob, markJobDone, confirmComplete, openDispute }
}
