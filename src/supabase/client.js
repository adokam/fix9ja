import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabaseConfigMessage =
  'App setup is not complete yet. The Supabase settings are missing on this deployment.'

// The anon key is safe in the browser. Row Level Security guards the data.
// Never put a service role key in frontend code or in a VITE_ variable.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export const requireSupabase = () => {
  if (!supabase) {
    const err = new Error(supabaseConfigMessage)
    err.code = 'app/missing-supabase-config'
    throw err
  }
  return supabase
}
