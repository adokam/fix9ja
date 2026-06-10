import { useAuth } from '../context/AuthContext'
import { getIdToken } from '../firebase/auth'
import { subscribeToTransactions } from '../firebase/db'
import { useEffect, useState, useCallback } from 'react'
import { isValidWithdrawalAmount } from '../utils/validators'
import { BACKEND_URL } from '../utils/constants'
import toast from 'react-hot-toast'

export const useWallet = () => {
  const { currentUser, walletData, userProfile } = useAuth()
  const [transactions,    setTransactions]    = useState([])
  const [txLoading,       setTxLoading]       = useState(true)
  const [withdrawLoading, setWithdrawLoading] = useState(false)
  const [kycLoading,      setKycLoading]      = useState(false)

  const balance       = walletData?.balance     ?? 0
  const totalFunded   = walletData?.totalFunded ?? 0
  const totalSpent    = walletData?.totalSpent  ?? 0
  const totalEarned   = walletData?.totalEarned ?? 0
  const virtualAccount= userProfile?.virtualAccount || null

  useEffect(() => {
    if (!currentUser) return
    const unsub = subscribeToTransactions(
      currentUser.uid,
      (data) => { setTransactions(data); setTxLoading(false) },
      () => setTxLoading(false), // on error: drop skeleton, show empty state
    )
    return unsub
  }, [currentUser])

  const submitKYC = useCallback(async ({identityType,identityNumber,dateOfBirth}) => {
    setKycLoading(true)
    try {
      const token = await getIdToken()
      const res   = await fetch(BACKEND_URL+'/kyc/submit', { method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+token}, body:JSON.stringify({identityType,identityNumber,dateOfBirth}) })
      const data  = await res.json()
      if (!res.ok) { toast.error(data.message||'KYC failed.'); return false }
      toast.success('Identity verified! Your wallet account is ready.')
      return data.virtualAccount
    } catch { toast.error('Network error. Please try again.'); return false }
    finally { setKycLoading(false) }
  }, [])

  const requestWithdrawal = useCallback(async ({amount,accountNumber,bankCode,bankName,accountName}) => {
    const {valid,error} = isValidWithdrawalAmount(amount,balance)
    if(!valid) { toast.error(error); return false }
    setWithdrawLoading(true)
    try {
      const token = await getIdToken()
      const res   = await fetch(BACKEND_URL+'/wallet/withdraw', { method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+token}, body:JSON.stringify({amount,accountNumber,bankCode,bankName,accountName}) })
      const data  = await res.json()
      if (!res.ok) { toast.error(data.message||'Withdrawal failed.'); return false }
      toast.success('Withdrawal request submitted!')
      return true
    } catch { toast.error('Network error. Please try again.'); return false }
    finally { setWithdrawLoading(false) }
  }, [balance])

  const resolveBank = useCallback(async (accountNumber,bankCode) => {
    const token = await getIdToken()
    const res   = await fetch(BACKEND_URL+'/wallet/resolve-bank?account='+accountNumber+'&bank='+bankCode, { headers:{'Authorization':'Bearer '+token} })
    const data  = await res.json()
    if(!res.ok) throw new Error(data.message||'Could not verify account.')
    return { accountName: data.accountName }
  }, [])

  return { balance, totalFunded, totalSpent, totalEarned, transactions, txLoading, withdrawLoading, kycLoading, virtualAccount, submitKYC, requestWithdrawal, resolveBank }
}
