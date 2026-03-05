// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL ve Anon Key tanımlı değil. .env.local dosyasını kontrol edin.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storageKey: 'senkron-auth-token',
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
  db: {
    schema: 'public',
  },
})

// ── Auth helpers ──────────────────────────────────────────
export const authHelpers = {
  signUp: async ({ email, password, username, full_name }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username, full_name },
      },
    })
    return { data, error }
  },

  signIn: async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    return { data, error }
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut()
    return { error }
  },

  getSession: async () => {
    const { data: { session }, error } = await supabase.auth.getSession()
    return { session, error }
  },

  getUser: async () => {
    const { data: { user }, error } = await supabase.auth.getUser()
    return { user, error }
  },
}

// ── Event helpers ─────────────────────────────────────────
export const eventHelpers = {
  getMonthEvents: async (userId, year, month) => {
    const startDate = new Date(year, month, 1).toISOString()
    const endDate = new Date(year, month + 1, 0, 23, 59, 59).toISOString()

    const { data: createdEvents, error: err1 } = await supabase
      .from('events')
      .select(`
        *,
        categories(id, name, color, icon),
        profiles!events_creator_id_fkey(id, username, full_name, avatar_url),
        event_attendees(id, user_id, rsvp_status, profiles!event_attendees_user_id_fkey(id, username, full_name, avatar_url))
      `)
      .eq('creator_id', userId)
      .gte('start_date', startDate)
      .lte('start_date', endDate)

    const { data: attendedEvents, error: err2 } = await supabase
      .from('events')
      .select(`
        *,
        categories(id, name, color, icon),
        profiles!events_creator_id_fkey(id, username, full_name, avatar_url),
        event_attendees!inner(id, user_id, rsvp_status, profiles!event_attendees_user_id_fkey(id, username, full_name, avatar_url))
      `)
      .eq('event_attendees.user_id', userId)
      .gte('start_date', startDate)
      .lte('start_date', endDate)

    if (err1 || err2) return { error: err1 || err2 }

    const allEvents = [...(createdEvents || []), ...(attendedEvents || [])]
    const uniqueEvents = Array.from(new Map(allEvents.map((e) => [e.id, e])).values())
    uniqueEvents.sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())

    return { data: uniqueEvents, error: null }
  },

  createEvent: async (eventData) => {
    const { data, error } = await supabase
      .from('events')
      .insert(eventData)
      .select(`
        *,
        categories(id, name, color, icon)
      `)
      .single()
    return { data, error }
  },

  updateEvent: async (id, updates) => {
    const { data, error } = await supabase
      .from('events')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    return { data, error }
  },

  deleteEvent: async (id) => {
    const { error } = await supabase.from('events').delete().eq('id', id)
    return { error }
  },

  inviteAttendees: async (eventId, userIds, invitedBy) => {
    const records = userIds.map((uid) => ({
      event_id: eventId,
      user_id: uid,
      invited_by: invitedBy,
      rsvp_status: 'pending',
    }))
    const { data, error } = await supabase
      .from('event_attendees')
      .upsert(records, { onConflict: 'event_id,user_id' })
    return { data, error }
  },

  updateRSVP: async (eventId, userId, status) => {
    const { data, error } = await supabase
      .from('event_attendees')
      .update({ rsvp_status: status, responded_at: new Date().toISOString() })
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .select()
      .single()
    return { data, error }
  },
}

// ── Task helpers ──────────────────────────────────────────
export const taskHelpers = {
  getUserTasks: async (userId) => {
    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        categories(id, name, color, icon),
        profiles!tasks_assigned_to_fkey(id, username, full_name, avatar_url)
      `)
      .or(`owner_id.eq.${userId},assigned_to.eq.${userId}`)
      .order('due_date', { ascending: true, nullsFirst: false })
    return { data, error }
  },

  createTask: async (taskData) => {
    const { data, error } = await supabase
      .from('tasks')
      .insert(taskData)
      .select(`*, categories(id, name, color, icon)`)
      .single()
    return { data, error }
  },

  updateTask: async (id, updates) => {
    const { data, error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    return { data, error }
  },

  deleteTask: async (id) => {
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    return { error }
  },
}

// ── Profile helpers ───────────────────────────────────────
export const profileHelpers = {
  getProfile: async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    return { data, error }
  },

  searchUsers: async (query, excludeId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url')
      .or(`username.ilike.%${query}%,full_name.ilike.%${query}%`)
      .neq('id', excludeId)
      .limit(10)
    return { data, error }
  },

  getFriends: async (userId) => {
    const { data, error } = await supabase
      .from('friendships')
      .select(`
        *,
        requester:profiles!friendships_requester_id_fkey(id, username, full_name, avatar_url),
        addressee:profiles!friendships_addressee_id_fkey(id, username, full_name, avatar_url)
      `)
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
      .eq('status', 'accepted')
    return { data, error }
  },
}

// ── Notification helpers ──────────────────────────────────
export const notificationHelpers = {
  createNotification: async (payload) => {
    const { data, error } = await supabase
      .from('notifications')
      .insert([payload])
      .select()
      .single()
    return { data, error }
  },

  getUnread: async (userId) => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .eq('is_read', false)
      .order('created_at', { ascending: false })
      .limit(50)
    return { data, error }
  },

  markAsRead: async (notificationId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
    return { error }
  },

  markAllAsRead: async (userId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false)
    return { error }
  },

  createNotification: async (notification) => {
    const { data, error } = await supabase
      .from('notifications')
      .insert(notification)
      .select()
      .single()
    return { data, error }
  },
}

// ── Categories helpers ────────────────────────────────────
export const categoryHelpers = {
  getAll: async (userId) => {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .or(`is_default.eq.true,user_id.eq.${userId}`)
      .order('name')
    return { data, error }
  },
}

// ── Realtime subscriptions ────────────────────────────────
export const realtimeHelpers = {
  subscribeToNotifications: (userId, callback) => {
    return supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        callback
      )
      .subscribe()
  },

  subscribeToEventAttendees: (eventId, callback) => {
    return supabase
      .channel(`event_attendees:${eventId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_attendees',
          filter: `event_id=eq.${eventId}`,
        },
        callback
      )
      .subscribe()
  },

  subscribeToTasks: (userId, callback) => {
    return supabase
      .channel(`tasks:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `owner_id=eq.${userId}`,
        },
        callback
      )
      .subscribe()
  },

  unsubscribe: (channel) => {
    supabase.removeChannel(channel)
  },
}
