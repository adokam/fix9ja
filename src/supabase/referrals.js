import { requireSupabase } from './client'

// Referral bonuses stay locked until the invited person completes
// a first job. These reads return own numbers only. First names only
// come back for invited people. No phone or email is exposed.

export const fetchReferralStats = async () => {
  const client = requireSupabase()
  const { data, error } = await client.rpc('my_referral_stats')
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return {
    invitedCount: Number(row?.invited_count || 0),
    lockedTotal: Number(row?.locked_total || 0),
    unlockedTotal: Number(row?.unlocked_total || 0),
  }
}

export const fetchMyReferrals = async () => {
  const client = requireSupabase()
  const { data, error } = await client.rpc('my_referrals')
  if (error) throw error
  return (data || []).map((row) => ({
    firstName: row.first_name || 'Fix9ja user',
    joinedAt: row.joined_at || null,
    bonusStatus: row.bonus_status || 'none',
    firstJobDone: row.first_job_done === true,
  }))
}

export const fetchLockedBonusTotal = async (userId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('referral_bonuses')
    .select('amount')
    .eq('user_id', userId)
    .eq('status', 'locked')
  if (error) throw error
  return (data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0)
}
