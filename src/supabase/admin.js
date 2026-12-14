import { requireSupabase } from './client'
import { mapProfile, mapProvider } from './profiles'
import { mapJob } from './jobs'
import { mapDispute, mapEscrow } from './wallet'

// Admin reads and writes. Row level security in the database is the real
// guard. Only an admin account can read every profile or change a status.
// These helpers never trust the screen. Each write reads the saved row
// back so a silent failure cannot look like success.

export const fetchAdminData = async () => {
  const client = requireSupabase()
  const [profilesResult, providersResult, jobsResult, disputesResult, escrowsResult] = await Promise.all([
    client.from('profiles').select('*').order('created_at', { ascending: false }),
    client.from('providers').select('*').order('created_at', { ascending: false }),
    client.from('jobs').select('*').order('created_at', { ascending: false }),
    client.from('disputes').select('*').order('created_at', { ascending: false }),
    client.from('escrow_payments').select('*').order('created_at', { ascending: false }),
  ])
  if (profilesResult.error) throw profilesResult.error
  if (providersResult.error) throw providersResult.error

  const profiles = (profilesResult.data || []).map(mapProfile)
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]))

  const artisans = (providersResult.data || []).map((row) => {
    const provider = mapProvider(row)
    const profile = profileById.get(row.id) || null
    return {
      ...provider,
      fullName: profile?.fullName || provider.fullName || '',
      email: profile?.email || '',
      phone: profile?.phone || '',
      state: provider.state || profile?.state || '',
      photoURL: provider.photoURL || profile?.photoURL || null,
      avatarUrl: provider.avatarUrl || profile?.avatarUrl || null,
      profileRole: profile?.role || '',
      profileCreatedAt: profile?.createdAt || null,
    }
  })

  // Jobs stay read only in the admin panel for this step.
  // A missing jobs table before the booking migration must not
  // break the rest of the panel.
  const jobs = jobsResult.error
    ? []
    : (jobsResult.data || []).map((row) => {
        const job = mapJob(row)
        return {
          ...job,
          homeownerName: profileById.get(job.homeownerId)?.fullName || 'Homeowner',
          artisanName: profileById.get(job.artisanId)?.fullName || 'Artisan',
        }
      })

  const disputes = disputesResult.error ? [] : (disputesResult.data || []).map(mapDispute)
  const escrows = escrowsResult.error ? [] : (escrowsResult.data || []).map(mapEscrow)
  return {
    profiles, artisans, jobs, disputes, escrows,
    jobsError: jobsResult.error?.message || '',
    disputesError: disputesResult.error?.message || '',
  }
}

// Sets an artisan status to approved or rejected.
// The profile role follows the status for normal artisan accounts.
// An admin account keeps the admin role either way.
export const setProviderStatus = async (artisan, status) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('providers')
    .update({ status })
    .eq('id', artisan.id)
    .select('*')
    .single()
  if (error) throw error
  if (!data || data.status !== status) {
    throw new Error('The status did not save. Please try again.')
  }

  const role = artisan.profileRole
  const nextRole =
    status === 'approved' && role === 'provider_pending' ? 'provider'
    : status === 'rejected' && (role === 'provider' || role === 'provider_pending') ? 'user'
    : null

  if (nextRole) {
    const { data: profileData, error: profileError } = await client
      .from('profiles')
      .update({ role: nextRole })
      .eq('id', artisan.id)
      .select('id, role')
      .single()
    if (profileError) throw profileError
    if (!profileData || profileData.role !== nextRole) {
      throw new Error('The artisan status saved. The account role did not update.')
    }
  }

  return mapProvider(data)
}

export const setUserSuspended = async (userId, suspended) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('profiles')
    .update({ suspended })
    .eq('id', userId)
    .select('*')
    .single()
  if (error) throw error
  if (!data || data.suspended !== suspended) {
    throw new Error('The change did not save. Please try again.')
  }
  return mapProfile(data)
}

// Admin dispute decision. Database function checks admin role again
// and moves escrow plus ledger in one transaction.
export const resolveDispute = async (disputeId, resolution, refundAmount, note) => {
  const client = requireSupabase()
  const { error } = await client.rpc('resolve_dispute', {
    p_dispute_id: disputeId,
    p_resolution: resolution,
    p_refund_amount: refundAmount ?? null,
    p_note: note,
  })
  if (error) throw error
  return true
}

export const runAutoRelease = async () => {
  const client = requireSupabase()
  const { data, error } = await client.rpc('auto_release_expired_jobs')
  if (error) throw error
  return Number(data || 0)
}
