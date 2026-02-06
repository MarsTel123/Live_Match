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

// Simple password hashing using SHA-256 with salt
// For production, consider using bcrypt or argon2 via edge-compatible libraries
async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomUUID()
  const encoder = new TextEncoder()
  const data = encoder.encode(password + salt)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  return `${salt}:${hashHex}`
}

async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [salt, hash] = storedHash.split(':')
  if (!salt || !hash) return false
  
  const encoder = new TextEncoder()
  const data = encoder.encode(password + salt)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  return hashHex === hash
}

export interface AuthUser {
  id: string
  email: string
  name: string
  phone?: string
  photos?: string[]
  onboarding_complete?: boolean
  user_type?: 'landlord' | 'tenant'
  password_hash?: string
}

// Get user by email for auth (includes password_hash for verification)
export async function getAuthUserByEmail(email: string): Promise<AuthUser | null> {
  const supabase = getAuthSupabaseClient()
  
  const { data, error } = await supabase
    .from('users')
    .select('id, email, name, photos, onboarding_complete, user_type, password_hash')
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
    .select('id, email, name, photos, onboarding_complete, user_type')
    .eq('id', id)
    .single()
  
  if (error) {
    console.error('Error fetching user by ID:', error)
    return null
  }
  
  return data
}

// Create a new user for auth with password
export async function createAuthUser(userData: {
  email: string
  name: string
  password?: string
  phone?: string
  photos?: string[]
}): Promise<AuthUser | null> {
  const supabase = getAuthSupabaseClient()
  
  // Hash password if provided
  let insertData: Record<string, unknown> = {
    email: userData.email,
    name: userData.name,
    photos: userData.photos || [],
  }
  
  if (userData.password) {
    insertData.password_hash = await hashPassword(userData.password)
  }
  
  if (userData.phone) {
    insertData.phone = userData.phone
  }
  
  const { data, error } = await supabase
    .from('users')
    .insert(insertData)
    .select('id, email, name, photos, onboarding_complete, phone')
    .single()
  
  if (error) {
    console.error('Error creating user:', error)
    return null
  }
  
  return data
}

// Verify user password
export async function verifyUserPassword(email: string, password: string): Promise<boolean> {
  const user = await getAuthUserByEmail(email)
  
  if (!user || !user.password_hash) {
    // User doesn't exist or doesn't have a password (OAuth user)
    return false
  }
  
  return verifyPassword(password, user.password_hash)
}

// Complete onboarding for a user (by ID or email)
export async function completeAuthUserOnboarding(userId: string, email?: string): Promise<boolean> {
  const supabase = getAuthSupabaseClient()
  
  // Try by ID first
  let result = await supabase
    .from('users')
    .update({ onboarding_complete: true })
    .eq('id', userId)
    .select('id')
    .single()
  
  if (result.data) {
    return true
  }
  
  // If ID didn't work and we have email, try by email
  if (email) {
    result = await supabase
      .from('users')
      .update({ onboarding_complete: true })
      .eq('email', email)
      .select('id')
      .single()
    
    if (result.data) {
      return true
    }
  }
  
  console.error('Error completing onboarding:', result.error)
  return false
}
