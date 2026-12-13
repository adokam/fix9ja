import { requireSupabase } from './client'

// Database rows use snake_case. Screens already read camelCase fields.
// These mappers keep the screens unchanged while data comes from Supabase.

export const mapProfile = (row) => {
  if (!row) return null
  return {
    id: row.id,
    uid: row.id,
    fullName: row.full_name || '',
    phone: row.phone || '',
    email: row.email || '',
    state: row.state || '',
    role: row.role || 'user',
    activeMode: row.active_mode || 'homeowner',
    preferredMode: row.preferred_mode || 'homeowner',
    kycStatus: row.kyc_status || 'none',
    suspended: row.suspended === true,
    referralCode: row.referral_code || '',
    referredBy: row.referred_by || null,
    photoURL: row.photo_url || null,
    avatarUrl: row.photo_url || null,
    virtualAccount: null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }
}

export const mapProvider = (row) => {
  if (!row) return null
  return {
    id: row.id,
    fullName: row.full_name || '',
    skill: row.skill || '',
    skills: row.skills || [],
    bio: row.bio || '',
    state: row.state || '',
    serviceArea: row.service_area || '',
    yearsExperience: row.years_experience ?? null,
    status: row.status || 'pending',
    rating: Number(row.rating || 0),
    reviewCount: row.review_count || 0,
    jobsCompleted: row.jobs_completed || 0,
    totalEarned: Number(row.total_earned || 0),
    avatarUrl: row.photo_url || null,
    photoURL: row.photo_url || null,
    kycStatus: row.is_kyc_verified ? 'verified' : 'none',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }
}

export const fetchProfile = async (userId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return mapProfile(data)
}

export const fetchOwnProvider = async (userId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('providers')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return mapProvider(data)
}

// Only safe fields go through here. Role, KYC status and suspension
// are guarded again in the database, so a tampered client gains nothing.
export const updateOwnProfile = async (userId, fields) => {
  const client = requireSupabase()
  const allowed = {}
  if (fields.fullName !== undefined) allowed.full_name = fields.fullName
  if (fields.phone !== undefined) allowed.phone = fields.phone
  if (fields.state !== undefined) allowed.state = fields.state
  if (fields.photoURL !== undefined) allowed.photo_url = fields.photoURL
  if (fields.avatarUrl !== undefined) allowed.photo_url = fields.avatarUrl
  if (fields.activeMode !== undefined) allowed.active_mode = fields.activeMode
  if (fields.preferredMode !== undefined) allowed.preferred_mode = fields.preferredMode

  const { data, error } = await client
    .from('profiles')
    .update(allowed)
    .eq('id', userId)
    .select('*')
    .single()
  if (error) throw error
  return mapProfile(data)
}

// Creates the provider row on first save. Later saves update the same row.
// Status and stats are forced by a database trigger for normal users.
export const saveOwnProvider = async (userId, fields) => {
  const client = requireSupabase()
  const row = {
    id: userId,
    skill: fields.skill,
    skills: fields.skills || [],
    bio: fields.bio || null,
    state: fields.state || null,
    service_area: fields.serviceArea || null,
    years_experience: fields.yearsExperience ?? null,
    photo_url: fields.photoURL || fields.avatarUrl || null,
  }
  const { data, error } = await client
    .from('providers')
    .upsert(row, { onConflict: 'id' })
    .select('*')
    .single()
  if (error) throw error
  return mapProvider(data)
}

// Approved providers only, through the public view. Safe for guests.
export const fetchApprovedProviders = async () => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('public_providers')
    .select('*')
    .order('rating', { ascending: false })
    .order('jobs_completed', { ascending: false })
  if (error) throw error
  return (data || []).map(mapProvider)
}

// Keeps the provider photo in step with the profile photo.
// The public list reads the provider photo first, so a new profile
// photo must land here too or the old photo keeps showing.
// No provider row yet means zero rows change. That is fine.
export const syncOwnProviderPhoto = async (userId, photoURL) => {
  const client = requireSupabase()
  const { error } = await client
    .from('providers')
    .update({ photo_url: photoURL || null })
    .eq('id', userId)
  if (error) throw error
}

// One approved provider by id, for shared profile links and refresh.
export const fetchApprovedProviderById = async (id) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('public_providers')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data ? mapProvider(data) : null
}
