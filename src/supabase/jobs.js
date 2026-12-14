import { requireSupabase } from './client'
import { containsPhoneNumber, PHONE_BLOCK_WARNING } from '../utils/phoneBlock'

// Booking plus chat data. Row level security plus the job guard trigger
// in the database decide what each side may do. These helpers never
// trust the screen. Each write reads the saved row back.

export const mapJob = (row) => {
  if (!row) return null
  return {
    id: row.id,
    homeownerId: row.homeowner_id,
    artisanId: row.artisan_id,
    skill: row.skill || '',
    description: row.description || '',
    address: row.address || '',
    state: row.state || '',
    area: row.area || '',
    scheduledDate: row.scheduled_date || '',
    scheduledTime: row.scheduled_time || '',
    expectedBudget: row.expected_budget === null || row.expected_budget === undefined
      ? null
      : Number(row.expected_budget),
    photoPaths: row.photo_paths || [],
    status: row.status,
    quoteAmount: row.quote_amount === null || row.quote_amount === undefined
      ? null
      : Number(row.quote_amount),
    quoteNote: row.quote_note || '',
    quoteAt: row.quote_at || null,
    acceptedAt: row.accepted_at || null,
    startedAt: row.started_at || null,
    doneRequestedAt: row.done_requested_at || null,
    confirmDeadline: row.confirm_deadline || null,
    completedAt: row.completed_at || null,
    cancelledAt: row.cancelled_at || null,
    cancelReason: row.cancel_reason || '',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }
}

export const mapMessage = (row) => {
  if (!row) return null
  return {
    id: row.id,
    jobId: row.job_id,
    senderId: row.sender_id,
    body: row.body || '',
    readAt: row.read_at || null,
    createdAt: row.created_at || null,
  }
}

// Safe names plus photos for people on my jobs.
// Profiles stay private. Phone plus email never come through here.
const fetchJobPeople = async () => {
  const client = requireSupabase()
  const { data, error } = await client.rpc('my_job_people')
  if (error) throw error
  const byJob = new Map()
  ;(data || []).forEach((row) => {
    if (!byJob.has(row.job_id)) byJob.set(row.job_id, new Map())
    byJob.get(row.job_id).set(row.person_id, {
      id: row.person_id,
      fullName: row.full_name || '',
      photoURL: row.photo_url || null,
      state: row.state || '',
    })
  })
  return byJob
}

const attachPeople = (jobs, peopleByJob) =>
  jobs.map((job) => {
    const people = peopleByJob.get(job.id) || new Map()
    const homeowner = people.get(job.homeownerId) || null
    const artisan = people.get(job.artisanId) || null
    return {
      ...job,
      homeownerName: homeowner?.fullName || 'Homeowner',
      homeownerPhotoURL: homeowner?.photoURL || null,
      artisanName: artisan?.fullName || 'Artisan',
      artisanPhotoURL: artisan?.photoURL || null,
    }
  })

// Jobs for one side of the marketplace. side is homeowner or artisan.
export const fetchMyJobs = async (userId, side) => {
  const client = requireSupabase()
  const column = side === 'artisan' ? 'artisan_id' : 'homeowner_id'
  const { data, error } = await client
    .from('jobs')
    .select('*')
    .eq(column, userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  const jobs = (data || []).map(mapJob)
  if (jobs.length === 0) return jobs
  const people = await fetchJobPeople()
  return attachPeople(jobs, people)
}

export const fetchJobById = async (jobId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const people = await fetchJobPeople()
  return attachPeople([mapJob(data)], people)[0]
}

export const createJob = async ({
  homeownerId, artisanId, skill, description, address, state, area,
  scheduledDate, scheduledTime, expectedBudget,
}) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('jobs')
    .insert({
      homeowner_id: homeownerId,
      artisan_id: artisanId,
      skill,
      description: description.trim(),
      address: address.trim(),
      state: state || null,
      area: area?.trim() || null,
      scheduled_date: scheduledDate,
      scheduled_time: scheduledTime,
      expected_budget: expectedBudget ?? null,
      status: 'pending_quote',
    })
    .select('*')
    .single()
  if (error) throw error
  return mapJob(data)
}

const safeFileName = (name) => {
  const ext = (name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'jpg'}`
}

// Uploads photos into the private job-photos bucket under the job id.
// Returns the paths that saved. Throws with the paths that did save
// attached, so the caller can keep the job honest about partial uploads.
export const uploadJobPhotos = async (jobId, files) => {
  const client = requireSupabase()
  const paths = []
  for (const file of files.slice(0, 5)) {
    const path = `${jobId}/${safeFileName(file.name || 'photo.jpg')}`
    const { error } = await client.storage
      .from('job-photos')
      .upload(path, file, { contentType: file.type || 'image/jpeg', upsert: false })
    if (error) {
      const err = new Error('Some photos could not upload. Your booking is saved. You can add photos again from the chat.')
      err.savedPaths = paths
      err.cause = error
      throw err
    }
    paths.push(path)
  }
  return paths
}

export const saveJobPhotoPaths = async (jobId, photoPaths) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('jobs')
    .update({ photo_paths: photoPaths.slice(0, 5) })
    .eq('id', jobId)
    .select('*')
    .single()
  if (error) throw error
  return mapJob(data)
}

// Signed URLs for private job photos. One hour is enough to view.
export const fetchJobPhotoUrls = async (photoPaths) => {
  if (!photoPaths || photoPaths.length === 0) return []
  const client = requireSupabase()
  const { data, error } = await client.storage
    .from('job-photos')
    .createSignedUrls(photoPaths, 3600)
  if (error) throw error
  return (data || []).map((row) => row.signedUrl).filter(Boolean)
}

const updateJob = async (jobId, fields) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('jobs')
    .update(fields)
    .eq('id', jobId)
    .select('*')
    .single()
  if (error) throw error
  const people = await fetchJobPeople()
  return attachPeople([mapJob(data)], people)[0]
}

export const sendQuote = async (jobId, amount, note) => {
  const value = Number(amount)
  if (!value || value < 500) throw new Error('Minimum quote amount is ₦500.')
  return updateJob(jobId, {
    status: 'quoted',
    quote_amount: value,
    quote_note: note?.trim() || null,
  })
}

export const rejectJobByArtisan = async (jobId, reason) =>
  updateJob(jobId, {
    status: 'rejected_by_artisan',
    cancel_reason: reason?.trim() || null,
  })

export const acceptQuote = async (jobId) =>
  updateJob(jobId, { status: 'accepted_awaiting_payment' })

// Reject the quote only. The job returns to awaiting quote.
// Chat stays open for negotiation.
export const rejectQuote = async (jobId) =>
  updateJob(jobId, { status: 'pending_quote' })

export const cancelJob = async (jobId, reason) =>
  updateJob(jobId, {
    status: 'cancelled',
    cancel_reason: reason?.trim() || null,
  })

export const fetchMessages = async (jobId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('messages')
    .select('*')
    .eq('job_id', jobId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data || []).map(mapMessage)
}

export const sendMessage = async (jobId, senderId, body) => {
  const text = String(body || '').trim()
  if (!text) throw new Error('Write a message first.')
  if (text.length > 2000) throw new Error('Message is too long. Keep it under 2000 characters.')
  if (containsPhoneNumber(text)) throw new Error(PHONE_BLOCK_WARNING)
  const client = requireSupabase()
  const { data, error } = await client
    .from('messages')
    .insert({ job_id: jobId, sender_id: senderId, body: text })
    .select('*')
    .single()
  if (error) throw error
  return mapMessage(data)
}

// One row per job chat with the last message.
// Jobs with no messages still show so a new booking is easy to open.
export const fetchChatList = async (userId) => {
  const client = requireSupabase()
  const { data: jobRows, error: jobsError } = await client
    .from('jobs')
    .select('*')
    .or(`homeowner_id.eq.${userId},artisan_id.eq.${userId}`)
    .order('created_at', { ascending: false })
  if (jobsError) throw jobsError
  const jobs = (jobRows || []).map(mapJob)
  if (jobs.length === 0) return []

  const people = await fetchJobPeople()
  const withPeople = attachPeople(jobs, people)

  const { data: messageRows, error: messagesError } = await client
    .from('messages')
    .select('*')
    .in('job_id', jobs.map((j) => j.id))
    .order('created_at', { ascending: false })
  if (messagesError) throw messagesError

  const lastByJob = new Map()
  const unreadByJob = new Map()
  ;(messageRows || []).forEach((row) => {
    if (!lastByJob.has(row.job_id)) lastByJob.set(row.job_id, mapMessage(row))
    if (row.sender_id !== userId && !row.read_at) {
      unreadByJob.set(row.job_id, (unreadByJob.get(row.job_id) || 0) + 1)
    }
  })

  return withPeople
    .map((job) => ({
      job,
      lastMessage: lastByJob.get(job.id) || null,
      unreadCount: unreadByJob.get(job.id) || 0,
    }))
    .sort((a, b) => {
      const aTime = new Date(a.lastMessage?.createdAt || a.job.createdAt || 0).getTime()
      const bTime = new Date(b.lastMessage?.createdAt || b.job.createdAt || 0).getTime()
      return bTime - aTime
    })
}

// Realtime helpers. Callers must unsubscribe on unmount.
export const subscribeToJobMessages = (jobId, onMessage) => {
  const client = requireSupabase()
  const channel = client
    .channel(`job-messages-${jobId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `job_id=eq.${jobId}` },
      (payload) => onMessage(mapMessage(payload.new)),
    )
    .subscribe()
  return () => { client.removeChannel(channel) }
}

export const subscribeToJob = (jobId, onJob) => {
  const client = requireSupabase()
  const channel = client
    .channel(`job-${jobId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'jobs', filter: `id=eq.${jobId}` },
      (payload) => onJob(mapJob(payload.new)),
    )
    .subscribe()
  return () => { client.removeChannel(channel) }
}

export const subscribeToMyJobs = (userId, onChange) => {
  const client = requireSupabase()
  const channel = client
    .channel(`my-jobs-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'jobs', filter: `homeowner_id=eq.${userId}` },
      () => onChange(),
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'jobs', filter: `artisan_id=eq.${userId}` },
      () => onChange(),
    )
    .subscribe()
  return () => { client.removeChannel(channel) }
}
