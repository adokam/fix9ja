import { requireSupabase } from './client'
import { mapProfile, mapProvider } from './profiles'

// Admin reads and writes. Row level security in the database is the real
// guard. Only an admin account can read every profile or change a status.
// These helpers never trust the screen. Each write reads the saved row
// back so a silent failure cannot look like success.

export const fetchAdminData = async () => {
  const client = requireSupabase()
  const [profilesResult, providersResult] = await Promise.all([
    client.from('profiles').select('*').order('created_at', { ascending: false }),
    client.from('providers').select('*').order('created_at', { ascending: false }),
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

  return { profiles, artisans }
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
