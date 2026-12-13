import { useCallback } from 'react'
import toast from 'react-hot-toast'
import { COMING_NEXT_MESSAGE } from '../lib/comingNext'

// Jobs and job payments come in a later step with the new backend.
// Every action here says so plainly. Nothing pretends to succeed.
export const useJob = () => {
  const notReady = useCallback(async () => {
    toast.error(COMING_NEXT_MESSAGE)
    return false
  }, [])

  return {
    loading: false,
    submitQuote: notReady,
    acceptQuote: notReady,
    payForJob: notReady,
    markJobDone: notReady,
    confirmComplete: notReady,
    openDispute: notReady,
  }
}
