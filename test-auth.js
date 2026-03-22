import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://msmmtrtpziuvcocdssrm.supabase.co'
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'dummy'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testAuth() {
  const res = await supabase.auth.signInWithPassword({ email: 'test@example.com', password: 'wrongpassword' })
  console.log('Result:', res)
}

testAuth()
