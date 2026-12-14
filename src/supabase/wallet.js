import { requireSupabase } from './client'
import { fetchReferralStats } from './referrals'

// Escrow, wallet ledger, dispute plus payout account data.
// Row level security in the database decides what each person may read
// or write. Money state changes go through database functions only.
// These helpers never mark a payment as paid from the screen.

const toNumber = (value) =>
  value === null || value === undefined ? null : Number(value)

export const mapEscrow = (row) => {
  if (!row) return null
  return {
    id: row.id,
    jobId: row.job_id,
    homeownerId: row.homeowner_id,
    artisanId: row.artisan_id,
    amount: toNumber(row.amount) || 0,
    commissionAmount: toNumber(row.commission_amount) || 0,
    artisanAmount: toNumber(row.artisan_amount) || 0,
    referralCreditApplied: toNumber(row.referral_credit_applied) || 0,
    amountPaid: toNumber(row.amount_paid) || 0,
    provider: row.provider || '',
    providerReference: row.provider_reference || '',
    status: row.status,
    paidAt: row.paid_at || null,
    releasedAt: row.released_at || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }
}

export const mapLedgerEntry = (row) => {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    jobId: row.job_id || null,
    type: row.type,
    amount: toNumber(row.amount) || 0,
    status: row.status,
    reference: row.reference || '',
    note: row.note || '',
    createdAt: row.created_at || null,
  }
}

export const mapDispute = (row) => {
  if (!row) return null
  return {
    id: row.id,
    jobId: row.job_id,
    openedBy: row.opened_by,
    reason: row.reason,
    description: row.description || '',
    photoPaths: row.photo_paths || [],
    status: row.status,
    artisanResponse: row.artisan_response || '',
    artisanPhotoPaths: row.artisan_photo_paths || [],
    resolution: row.resolution || '',
    resolutionNote: row.resolution_note || '',
    refundAmount: toNumber(row.refund_amount),
    releaseAmount: toNumber(row.release_amount),
    responseDeadline: row.response_deadline || null,
    createdAt: row.created_at || null,
    respondedAt: row.responded_at || null,
    resolvedAt: row.resolved_at || null,
  }
}

export const mapPayoutAccount = (row) => {
  if (!row) return null
  return {
    userId: row.user_id,
    bankName: row.bank_name || '',
    bankCode: row.bank_code || '',
    accountNumber: row.account_number || '',
    accountName: row.account_name || '',
    verified: row.verified === true,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }
}

export const fetchEscrowForJob = async (jobId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('escrow_payments')
    .select('*')
    .eq('job_id', jobId)
    .maybeSingle()
  if (error) throw error
  return mapEscrow(data)
}

// Latest dispute for one job. A job can have a new dispute after a
// free fix, so the newest row is the one the screen should show.
export const fetchDisputeForJob = async (jobId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('disputes')
    .select('*')
    .eq('job_id', jobId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return mapDispute(data)
}

// Wallet numbers for one user.
//
// Available balance means money already earned inside Fix9ja that has
// not gone out as payout yet. It is completed escrow_release rows plus
// completed referral_bonus rows minus completed payout rows.
// A payout row stays pending until the provider transfer is confirmed.
// Locked escrow is money held for jobs that are paid but not released.
// Referral locked plus unlocked totals come from the referral stats.
export const fetchMyWallet = async (userId) => {
  const client = requireSupabase()
  const [ledgerResult, escrowResult, referral] = await Promise.all([
    client
      .from('wallet_ledger')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    client
      .from('escrow_payments')
      .select('*')
      .or(`homeowner_id.eq.${userId},artisan_id.eq.${userId}`)
      .order('created_at', { ascending: false }),
    fetchReferralStats(),
  ])
  if (ledgerResult.error) throw ledgerResult.error
  if (escrowResult.error) throw escrowResult.error

  const ledger = (ledgerResult.data || []).map(mapLedgerEntry)
  const escrows = (escrowResult.data || []).map(mapEscrow)

  const sumLedger = (type, status) =>
    ledger
      .filter((row) => row.type === type && row.status === status)
      .reduce((sum, row) => sum + row.amount, 0)

  const earningsTotal = sumLedger('escrow_release', 'completed')
  // Homeowner bonus credit reduced a payment. It is not cash balance.
  // Artisan bonus joined a payout. Only that part counts as balance.
  const referralBonusTotal = ledger
    .filter((row) => row.type === 'referral_bonus' && row.status === 'completed'
      && row.reference.startsWith('refbonus-artisan-'))
    .reduce((sum, row) => sum + row.amount, 0)
  const paidOutTotal = sumLedger('payout', 'completed')
  const pendingPayoutTotal = sumLedger('payout', 'pending')
  const availableBalance = earningsTotal + referralBonusTotal - paidOutTotal

  const lockedEscrows = escrows.filter((row) =>
    ['paid_locked', 'disputed'].includes(row.status))
  const lockedEscrowTotal = lockedEscrows.reduce(
    (sum, row) => sum + row.amount,
    0,
  )

  return {
    ledger,
    escrows,
    lockedEscrows,
    referral,
    earningsTotal,
    referralBonusTotal,
    paidOutTotal,
    pendingPayoutTotal,
    availableBalance,
    lockedEscrowTotal,
  }
}

export const fetchPayoutAccount = async (userId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('payout_accounts')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return mapPayoutAccount(data)
}

// Saves the bank account for payout. Verified stays false until the
// provider connection can check the account name with the bank.
export const savePayoutAccount = async (userId, fields) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('payout_accounts')
    .upsert(
      {
        user_id: userId,
        bank_name: fields.bankName.trim(),
        bank_code: fields.bankCode || null,
        account_number: fields.accountNumber.trim(),
        account_name: fields.accountName.trim(),
        verified: false,
      },
      { onConflict: 'user_id' },
    )
    .select('*')
    .single()
  if (error) throw error
  return mapPayoutAccount(data)
}

// Job state changes. Each one calls a database function that checks
// who is calling, the job status, escrow state plus deadlines.
const callRpc = async (name, args) => {
  const client = requireSupabase()
  const { data, error } = await client.rpc(name, args)
  if (error) throw error
  return data
}

export const startJob = (jobId) => callRpc('start_job', { p_job_id: jobId })

export const markJobDone = (jobId) =>
  callRpc('mark_job_done', { p_job_id: jobId })

export const confirmJobDone = (jobId) =>
  callRpc('confirm_job_done', { p_job_id: jobId })

export const openDispute = (jobId, reason, description, photoPaths) =>
  callRpc('open_dispute', {
    p_job_id: jobId,
    p_reason: reason,
    p_description: description.trim(),
    p_photo_paths: photoPaths || [],
  })

export const respondDispute = (disputeId, response, photoPaths, offerFix) =>
  callRpc('respond_dispute', {
    p_dispute_id: disputeId,
    p_response: response.trim(),
    p_photo_paths: photoPaths || [],
    p_offer_fix: offerFix === true,
  })

export const acceptDisputeFix = (disputeId) =>
  callRpc('accept_dispute_fix', { p_dispute_id: disputeId })
