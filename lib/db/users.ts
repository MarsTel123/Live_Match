'use server'

import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase/server'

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
  email_verified: boolean
  phone_verified: boolean
  // Student-specific
  school_id: string | null
  student_type: string | null
  graduation_year: number | null
  funding_sources: string[]
  academic_term_start: string | null
  academic_term_end: string | null
  lease_duration_months: number | null
  edu_email: string | null
  edu_email_verified: boolean
  student_id_verified: boolean
  // Landlord-specific
  target_school_ids: string[]
  preferred_student_types: string[]
  verification_requirements: string[]
  landlord_priorities: string[]
  landlord_dealbreakers: string[]
  min_lease_months: number | null
  max_lease_months: number | null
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
  const supabase = await createAdminSupabaseClient()
  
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
  const supabase = await createAdminSupabaseClient()
  
  const { data, error } = await supabase
    .from('users')
    .update({ ...updates, updated_at: new Date().toISOString() })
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
  const supabase = await createAdminSupabaseClient()
  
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
  const supabase = await createAdminSupabaseClient()
  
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
