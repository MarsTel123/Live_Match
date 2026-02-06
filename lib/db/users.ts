'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'

// User type matching the database schema
export interface DbUser {
  id: string
  email: string
  phone: string | null
  name: string
  age: number | null
  bio: string | null
  photos: string[]
  user_type: 'landlord' | 'tenant'
  property_address: string | null
  looking_for: string
  budget_min: number
  budget_max: number
  location_radius: number
  move_in_date: string | null
  must_haves: string[]
  nice_to_haves: string[]
  preferred_neighborhoods: string[]
  cleanliness: string | null
  sleep_schedule: string | null
  guests: string | null
  pets: string | null
  smoking: string | null
  work_from_home: string | null
  noise_level: string | null
  occupation: string | null
  onboarding_complete: boolean
  created_at: string
  updated_at: string
}

export async function getUserById(id: string): Promise<DbUser | null> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .single()
  
  if (error) {
    console.error('Error fetching user:', error)
    return null
  }
  
  return data as DbUser
}

export async function getUserByEmail(email: string): Promise<DbUser | null> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single()
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching user by email:', error)
    return null
  }
  
  return data as DbUser | null
}

export async function createUser(user: Partial<DbUser>): Promise<DbUser | null> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('users')
    .insert(user)
    .select()
    .single()
  
  if (error) {
    console.error('Error creating user:', error)
    return null
  }
  
  return data as DbUser
}

export async function updateUser(
  id: string,
  updates: Partial<DbUser>
): Promise<DbUser | null> {
  const supabase = await createServerSupabaseClient()
  // Only send defined values so we never overwrite columns with undefined
  const definedUpdates: Record<string, unknown> = { updated_at: new Date().toISOString() }
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      definedUpdates[key] = value
    }
  }
  const { data, error } = await supabase
    .from('users')
    .update(definedUpdates)
    .eq('id', id)
    .select()
    .single()
  if (error) {
    console.error('Error updating user:', error)
    return null
  }
  return data as DbUser
}

export async function upsertUser(user: Partial<DbUser>): Promise<DbUser | null> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('users')
    .upsert(user, { onConflict: 'email' })
    .select()
    .single()
  
  if (error) {
    console.error('Error upserting user:', error)
    return null
  }
  
  return data as DbUser
}

export async function getPotentialRoommates(
  currentUserId: string,
  limit = 20
): Promise<DbUser[]> {
  const supabase = await createServerSupabaseClient()
  
  // Get users the current user has already swiped on
  const { data: swipedUsers } = await supabase
    .from('swipe_actions')
    .select('target_id')
    .eq('swiper_id', currentUserId)
    .eq('target_type', 'roommate')
  
  const swipedIds = (swipedUsers as { target_id: string }[] | null)?.map(s => s.target_id) || []
  
  // Get blocked users
  const { data: blockedUsers } = await supabase
    .from('blocked_users')
    .select('blocked_id')
    .eq('blocker_id', currentUserId)
  
  const blockedIds = (blockedUsers as { blocked_id: string }[] | null)?.map(b => b.blocked_id) || []
  
  // Combine exclusion list
  const excludeIds = [...swipedIds, ...blockedIds, currentUserId]
  
  // Get potential roommates
  let query = supabase
    .from('users')
    .select('*')
    .eq('onboarding_complete', true)
    .in('looking_for', ['roommate', 'both'])
    .limit(limit)
  
  if (excludeIds.length > 0) {
    query = query.not('id', 'in', `(${excludeIds.join(',')})`)
  }
  
  const { data, error } = await query
  
  if (error) {
    console.error('Error fetching potential roommates:', error)
    return []
  }
  
  return (data as DbUser[]) || []
}

export async function completeOnboarding(userId: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  const { error } = await supabase
    .from('users')
    .update({ onboarding_complete: true, updated_at: new Date().toISOString() })
    .eq('id', userId)
  
  if (error) {
    console.error('Error completing onboarding:', error)
    return false
  }
  
  return true
}
