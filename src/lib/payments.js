// Payment provider adapter for Fix9ja escrow.
//
// Safe Haven is the first provider. There are no API keys yet, so every
// call below returns a clear pending result. Nothing here fakes success.
// No money moves until the provider connection is live.
//
// Later, each function will call a server endpoint that talks to
// Safe Haven with secret keys kept on the server only. The server will
// create the escrow payment, verify it from the Safe Haven webhook,
// release payout to the artisan bank account, or refund the homeowner.
// Secret keys must never live in this frontend file.

export const PROVIDER_NAME = 'Safe Haven'

const pendingResult = () => ({
  ok: false,
  providerPending: true,
  provider: PROVIDER_NAME,
  message:
    'Payment is not open yet. We are still connecting Safe Haven. ' +
    'No money was taken. Please try again later.',
})

// Later: ask the server to start a Safe Haven escrow payment for this
// job. The server checks the quote, applies referral credit, saves the
// provider reference, then returns a payment link or account details.
// The webhook from Safe Haven is what marks the escrow as paid_locked.
export const createEscrowPayment = async (job, amountDue) => {
  void job
  void amountDue
  return pendingResult()
}

// Later: ask the server to confirm one payment reference with
// Safe Haven. The webhook stays the source of truth for paid status.
export const verifyPayment = async (reference) => {
  void reference
  return pendingResult()
}

// Later: ask the server to send a released payout to the artisan bank
// account through Safe Haven. The ledger payout row stays pending
// until Safe Haven confirms the transfer.
export const releasePayout = async (entry) => {
  void entry
  return pendingResult()
}

// Later: ask the server to refund a locked escrow payment back to the
// homeowner through Safe Haven after a dispute decision.
export const refundPayment = async (entry) => {
  void entry
  return pendingResult()
}
