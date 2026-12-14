import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { fetchMyWallet } from '../supabase/wallet'

// Real wallet numbers from the ledger. Zero stays zero.
// Money movement waits for the Safe Haven connection.
// No fake balance. No fake success message.
export const useWallet = () => {
  const { currentUser } = useAuth()
  const [wallet, setWallet] = useState(null)
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!currentUser?.id) {
      setWallet(null)
      return null
    }
    setLoading(true)
    try {
      const data = await fetchMyWallet(currentUser.id)
      setWallet(data)
      return data
    } catch (err) {
      console.error('[useWallet] load failed', err)
      setWallet(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [currentUser?.id])

  useEffect(() => { refresh() }, [refresh])

  const notReady = useCallback(async () => {
    toast.error('Bank payment connection is not live yet. No money has moved.')
    return false
  }, [])

  const resolveBank = useCallback(async () => {
    throw new Error('Bank name checking comes with the Safe Haven connection.')
  }, [])

  return {
    balance: wallet?.availableBalance || 0,
    lockedEscrow: wallet?.lockedEscrowTotal || 0,
    pendingPayout: wallet?.pendingPayoutTotal || 0,
    totalEarned: wallet?.earningsTotal || 0,
    transactions: wallet?.ledger || [],
    txLoading: loading,
    withdrawLoading: false,
    kycLoading: false,
    virtualAccount: null,
    refreshWallet: refresh,
    submitKYC: notReady,
    requestWithdrawal: notReady,
    resolveBank,
  }
}
