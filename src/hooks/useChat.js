import { useCallback } from 'react'
import toast from 'react-hot-toast'
import { COMING_NEXT_MESSAGE } from '../lib/comingNext'

// Chat comes in a later step on Supabase.
// The chat screen stays in place with an empty message list.
export const useChat = () => {
  const notReady = useCallback(async () => {
    toast.error(COMING_NEXT_MESSAGE)
  }, [])
  const quiet = useCallback(() => {}, [])

  return {
    messages: [],
    typingUsers: [],
    sending: false,
    voiceLoading: false,
    sendText: notReady,
    sendVoice: notReady,
    sendQuote: notReady,
    sendSystemMessage: quiet,
    handleTyping: quiet,
  }
}
