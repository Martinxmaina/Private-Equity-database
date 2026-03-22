import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/supabase'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("Missing Supabase credentials. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local to enable live data.")
}

export const supabase = createClient<Database>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder',
  {
    realtime: { log_level: 'warn' },
  }
)

/** Set VITE_SUPABASE_REALTIME=false in .env.local to disable Realtime and avoid WebSocket errors */
export const isRealtimeEnabled = () =>
  import.meta.env.VITE_SUPABASE_REALTIME !== 'false'
