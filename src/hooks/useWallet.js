import { useCallback } from 'react'
import toast from 'react-hot-toast'
import { COMING_NEXT_MESSAGE } from '../lib/comingNext'

// Wallet, KYC checks and withdrawals come with the new backend in a later
// step. Until then this hook returns a clear empty state. No fake balance
// history. No fake success message.
export const useWallet = () => {
  const notReady = useCallback(async () => {
    toast.error(COMING_NEXT_MESSAGE)
    return false
  }, [])

  const resolveBank = useCallback(async () => {
    throw new Error(COMING_NEXT_MESSAGE)
  }, [])

  return {
    balance: 0,
    totalFunded: 0,
    totalSpent: 0,
    totalEarned: 0,
    transactions: [],
    txLoading: false,
    withdrawLoading: false,
    kycLoading: false,
    virtualAccount: null,
    submitKYC: notReady,
    requestWithdrawal: notReady,
    resolveBank,
  }
}
