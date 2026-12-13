import { useCallback } from 'react'
import toast from 'react-hot-toast'
import { COMING_NEXT_MESSAGE } from '../lib/comingNext'

// Bills come with the new backend in a later step.
// Plan lists stay empty. Purchases never pretend to succeed.
export const useBills = () => {
  const emptyPlans = useCallback(async () => ({ plans: [] }), [])
  const notReady = useCallback(async () => {
    toast.error(COMING_NEXT_MESSAGE)
    return false
  }, [])
  const notReadyElectricity = useCallback(async () => {
    toast.error(COMING_NEXT_MESSAGE)
    return { success: false }
  }, [])
  const verifyNotReady = useCallback(async () => {
    throw new Error(COMING_NEXT_MESSAGE)
  }, [])

  return {
    loading: false,
    getDataPlans: emptyPlans,
    getCablePlans: emptyPlans,
    verifyMeter: verifyNotReady,
    verifySmartCard: verifyNotReady,
    buyAirtime: notReady,
    buyData: notReady,
    payElectricity: notReadyElectricity,
    payCable: notReady,
    fundBetting: notReady,
  }
}
