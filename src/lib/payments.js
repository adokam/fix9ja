// Payment provider adapter for Fix9ja escrow.
//
// Safe Haven is the first provider. Money flow lives on the backend.
// This file only calls Supabase Edge Functions. It holds no secret key.
// Nothing here fakes success. No money moves until Safe Haven is live.
//
// The create-escrow-payment Edge Function checks the job on the server.
// It returns a plain pending result until Safe Haven keys are set.
// The Safe Haven webhook is what marks escrow as paid_locked later.

import { isSupabaseConfigured, supabase } from '../supabase/client'

export const PROVIDER_NAME = 'Safe Haven'

const pendingResult = (message) => ({
  ok: false,
  providerPending: true,
  provider: PROVIDER_NAME,
  message:
    message ||
    'Payment is not open yet. We are still connecting Safe Haven. ' +
      'No money was taken. Please try again later.',
})

// Asks the backend to start a Safe Haven escrow payment for this job.
// The backend checks the quote plus referral credit on the server.
// A paymentUrl comes back only when Safe Haven is truly connected.
export const createEscrowPayment = async (job, amountDue) => {
  void amountDue
  if (!isSupabaseConfigured || !supabase || !job?.id) {
    return pendingResult()
  }

  try {
    const { data, error } = await supabase.functions.invoke(
      'create-escrow-payment',
      { body: { jobId: job.id } },
    )

    if (error) {
      // The function may not be deployed yet. It may also return a
      // plain pending body with a 503 status. Read that body if present.
      let serverBody = null
      try {
        serverBody = await error.context?.json()
      } catch {
        serverBody = null
      }
      if (serverBody?.providerPending) {
        return pendingResult(serverBody.message)
      }
      if (serverBody?.message) {
        return {
          ok: false,
          providerPending: false,
          provider: PROVIDER_NAME,
          message: serverBody.message,
        }
      }
      return pendingResult()
    }

    if (data?.ok && data?.paymentUrl) {
      return {
        ok: true,
        provider: PROVIDER_NAME,
        paymentUrl: data.paymentUrl,
        reference: data.reference,
        amountDue: data.amountDue,
        referralCreditPreview: data.referralCreditPreview,
        message: 'Payment page is ready.',
      }
    }

    if (data?.providerPending) {
      return pendingResult(data.message)
    }

    return pendingResult(data?.message)
  } catch {
    return pendingResult()
  }
}

// Later: ask the backend to confirm one payment reference with
// Safe Haven. The webhook stays the source of truth for paid status.
export const verifyPayment = async (reference) => {
  void reference
  return pendingResult()
}

// Later: admin payout goes through the admin-payout Edge Function.
// The ledger payout row stays pending until Safe Haven confirms.
export const releasePayout = async (entry) => {
  void entry
  return pendingResult()
}

// Later: admin refund goes through the admin-refund Edge Function.
// The ledger refund row stays pending until Safe Haven confirms.
export const refundPayment = async (entry) => {
  void entry
  return pendingResult()
}
