import { requireSupabase } from './client'

// Report plus block data. Row level security plus guard triggers in
// the database decide what each person may do. These helpers never
// trust the screen. Each write reads the saved row back where it can.
// Errors come back in plain words. Raw database text stays in console.

export const REPORT_REASONS = [
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'scam', label: 'Scam or fraud' },
  { value: 'outside_payment', label: 'Asked for payment outside Fix9ja' },
  { value: 'fake_profile', label: 'Fake profile' },
  { value: 'bad_work', label: 'Bad work' },
  { value: 'other', label: 'Other' },
]

export const reportReasonLabel = (value) =>
  REPORT_REASONS.find((reason) => reason.value === value)?.label || 'Other'

export const plainSafetyError = (err, fallback) => {
  const message = String(err?.message || '')
  const code = String(err?.code || '')
  if (code === '23505' || message.includes('user_reports_one_live')) {
    return 'You already reported this person. The Fix9ja team is still reviewing that report.'
  }
  if (message.includes('block is in place')) {
    return 'A block is in place between you two. This action cannot go through.'
  }
  if (message.includes('report on a job must name')) {
    return 'This report must name the other person on this job.'
  }
  if (message.includes('suspended')) {
    return 'This account is suspended. Please contact Fix9ja support.'
  }
  if (code === '42501' || message.includes('row-level security')) {
    return 'This action is not allowed for your account.'
  }
  if (message.includes('user_reports') || message.includes('user_blocks') || message.includes('my_blocks')) {
    return 'Report plus block is not ready on the server yet. Please try again later.'
  }
  return fallback || 'Something went wrong. Please try again.'
}

const mapReport = (row) => {
  if (!row) return null
  return {
    id: row.id,
    reporterId: row.reporter_id,
    reportedId: row.reported_id,
    jobId: row.job_id || null,
    reason: row.reason,
    reasonLabel: reportReasonLabel(row.reason),
    details: row.details || '',
    status: row.status || 'open',
    adminNote: row.admin_note || '',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }
}

export const reportUser = async ({ reporterId, reportedId, jobId = null, reason, details = '' }) => {
  if (!reporterId || !reportedId) throw new Error('Please sign in first.')
  if (reporterId === reportedId) throw new Error('You cannot report yourself.')
  if (!REPORT_REASONS.some((item) => item.value === reason)) {
    throw new Error('Pick a reason for this report.')
  }
  const cleanDetails = String(details || '').trim()
  if (cleanDetails.length > 1000) {
    throw new Error('Details are too long. Keep them under 1000 characters.')
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('user_reports')
    .insert({
      reporter_id: reporterId,
      reported_id: reportedId,
      job_id: jobId || null,
      reason,
      details: cleanDetails || null,
    })
    .select('*')
    .single()
  if (error) {
    console.error('[safety] report failed', error)
    throw new Error(plainSafetyError(error, 'Report could not send. Please try again.'))
  }
  return mapReport(data)
}

export const blockUser = async (blockerId, blockedId) => {
  if (!blockerId || !blockedId) throw new Error('Please sign in first.')
  if (blockerId === blockedId) throw new Error('You cannot block yourself.')
  const client = requireSupabase()
  const { error } = await client
    .from('user_blocks')
    .insert({ blocker_id: blockerId, blocked_id: blockedId })
  if (error) {
    // Already blocked is the wanted end state. Treat it as done.
    if (String(error.code || '') === '23505') return true
    console.error('[safety] block failed', error)
    throw new Error(plainSafetyError(error, 'Block could not save. Please try again.'))
  }
  return true
}

export const unblockUser = async (blockerId, blockedId) => {
  if (!blockerId || !blockedId) throw new Error('Please sign in first.')
  const client = requireSupabase()
  const { error } = await client
    .from('user_blocks')
    .delete()
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId)
  if (error) {
    console.error('[safety] unblock failed', error)
    throw new Error(plainSafetyError(error, 'Unblock could not save. Please try again.'))
  }
  return true
}

// People I blocked with safe names plus photos from my_blocks().
// Phone plus email never come through here.
export const listMyBlocks = async () => {
  const client = requireSupabase()
  const { data, error } = await client.rpc('my_blocks')
  if (error) {
    console.error('[safety] list blocks failed', error)
    throw new Error(plainSafetyError(error, 'Blocked people could not load. Please try again.'))
  }
  return (data || []).map((row) => ({
    blockedId: row.blocked_id,
    fullName: row.full_name || 'Blocked user',
    photoURL: row.photo_url || null,
    createdAt: row.created_at || null,
  }))
}

// Ids only. Discovery lists use this to hide blocked artisans.
export const fetchMyBlockedIds = async (userId) => {
  if (!userId) return []
  const client = requireSupabase()
  const { data, error } = await client
    .from('user_blocks')
    .select('blocked_id')
    .eq('blocker_id', userId)
  if (error) throw error
  return (data || []).map((row) => row.blocked_id)
}

export const isBlockedByMe = async (blockerId, blockedId) => {
  if (!blockerId || !blockedId) return false
  const client = requireSupabase()
  const { data, error } = await client
    .from('user_blocks')
    .select('blocked_id')
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId)
    .maybeSingle()
  if (error) throw error
  return Boolean(data)
}

// Admin reads. Row level security lets admin read every report.
// A normal account only ever reads own reports through this query.
export const listReports = async () => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('user_reports')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(mapReport)
}

export const updateReport = async (reportId, status, adminNote = '') => {
  if (!['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) {
    throw new Error('Pick a valid report status.')
  }
  const cleanNote = String(adminNote || '').trim()
  if (cleanNote.length > 1000) {
    throw new Error('Admin note is too long. Keep it under 1000 characters.')
  }
  const client = requireSupabase()
  const { data, error } = await client
    .from('user_reports')
    .update({ status, admin_note: cleanNote || null })
    .eq('id', reportId)
    .select('*')
    .single()
  if (error) {
    console.error('[safety] update report failed', error)
    throw new Error(plainSafetyError(error, 'Report update did not save. Please try again.'))
  }
  if (!data || data.status !== status) {
    throw new Error('Report update did not save. Please try again.')
  }
  return mapReport(data)
}
