import { createClient } from '@supabase/supabase-js'

// Create a simple Supabase client for auth operations
// This doesn't use cookies since auth callbacks run in a different context
export function getAuthSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase environment variables')
  }
  
  return createClient(supabaseUrl, supabaseKey)
}

export interface AuthUser {
  id: string
  email: string
  name: string
  photos?: string[]
  onboarding_complete?: boolean
}

// Get user by email for auth
export async function getAuthUserByEmail(email: string): Promise<AuthUser | null> {
  const supabase = getAuthSupabaseClient()
  
  const { data, error } = await supabase
    .from('users')
    .select('id, email, name, photos, onboarding_complete')
    .eq('email', email)
    .single()
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching user:', error)
    return null
  }
  
  return data
}

// Get user by ID for auth
export async function getAuthUserById(id: string): Promise<AuthUser | null> {
  const supabase = getAuthSupabaseClient()
  
  const { data, error } = await supabase
    .from('users')
    .select('id, email, name, photos, onboarding_complete')
    .eq('id', id)
    .single()
  
  if (error) {
    console.error('Error fetching user by ID:', error)
    return null
  }
  
  return data
}

// Create a new user for auth
export async function createAuthUser(userData: {
  email: string
  name: string
  photos?: string[]
}): Promise<AuthUser | null> {
  const supabase = getAuthSupabaseClient()
  
  const { data, error } = await supabase
    .from('users')
    .insert(userData)
    .select('id, email, name, photos, onboarding_complete')
    .single()
  
  if (error) {
    console.error('Error creating user:', error)
    return null
  }
  
  return data
}
