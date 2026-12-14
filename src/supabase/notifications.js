import { requireSupabase } from './client'

// Bell notifications hold job plus account events.
// Chat unread count comes from messages with no read time.
// Row level security keeps every count tied to the signed in account.

export const mapNotification = (row) => {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type || '',
    title: row.title || '',
    body: row.body || '',
    jobId: row.job_id || null,
    read: row.is_read === true,
    createdAt: row.created_at || null,
  }
}

export const fetchNotifications = async (userId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) throw error
  return (data || []).map(mapNotification)
}

// One account has one bell count plus one chat count.
// Mode switching never splits them.
export const fetchUnreadCounts = async (userId) => {
  const client = requireSupabase()
  const [bell, chat] = await Promise.all([
    client
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false),
    client
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .neq('sender_id', userId)
      .is('read_at', null),
  ])
  if (bell.error) throw bell.error
  if (chat.error) throw chat.error
  return {
    unreadNotifications: bell.count || 0,
    unreadChats: chat.count || 0,
  }
}

export const markNotificationRead = async (notificationId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .select('*')
    .single()
  if (error) throw error
  return mapNotification(data)
}

export const markAllNotificationsRead = async (userId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)
    .select('id')
  if (error) throw error
  return (data || []).length
}

// Opening a chat marks incoming messages read.
// The database guard stops edits to anything except the read time.
export const markChatRead = async (jobId, userId) => {
  const client = requireSupabase()
  const { data, error } = await client
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('job_id', jobId)
    .neq('sender_id', userId)
    .is('read_at', null)
    .select('id')
  if (error) throw error
  return (data || []).length
}

const channelSuffix = () => Math.random().toString(36).slice(2, 8)

export const subscribeToNotifications = (userId, onChange) => {
  const client = requireSupabase()
  const channel = client
    .channel(`notifications-${userId}-${channelSuffix()}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
      () => onChange(),
    )
    .subscribe()
  return () => { client.removeChannel(channel) }
}

// No recipient column exists on messages.
// Row level security only delivers messages from jobs the user is part of.
export const subscribeToMyMessages = (onChange) => {
  const client = requireSupabase()
  const channel = client
    .channel(`my-messages-${channelSuffix()}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'messages' },
      () => onChange(),
    )
    .subscribe()
  return () => { client.removeChannel(channel) }
}
