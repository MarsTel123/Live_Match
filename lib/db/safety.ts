'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'

export interface DbReport {
  id: string
  reporter_id: string
  reported_id: string
  reported_type: 'user' | 'house'
  reason: string
  details: string | null
  created_at: string
  resolved: boolean
}

export interface DbBlockedUser {
  id: string
  blocker_id: string
  blocked_id: string
  created_at: string
}

// Block a user
export async function blockUser(
  blockerId: string,
  blockedId: string
): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  // Add to blocked_users
  const { error: blockError } = await supabase
    .from('blocked_users')
    .insert({
      blocker_id: blockerId,
      blocked_id: blockedId,
    })
  
  if (blockError) {
    console.error('Error blocking user:', blockError)
    return false
  }
  
  // Remove any existing matches between these users
  await supabase
    .from('matches')
    .delete()
    .or(
      `and(user1_id.eq.${blockerId},user2_id.eq.${blockedId}),and(user1_id.eq.${blockedId},user2_id.eq.${blockerId})`
    )
  
  return true
}

// Unblock a user
export async function unblockUser(
  blockerId: string,
  blockedId: string
): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  const { error } = await supabase
    .from('blocked_users')
    .delete()
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId)
  
  if (error) {
    console.error('Error unblocking user:', error)
    return false
  }
  
  return true
}

// Get list of blocked users
export async function getBlockedUsers(userId: string): Promise<DbBlockedUser[]> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('blocked_users')
    .select('*')
    .eq('blocker_id', userId)
  
  if (error) {
    console.error('Error fetching blocked users:', error)
    return []
  }
  
  return (data as DbBlockedUser[]) || []
}

// Check if a user is blocked
export async function isUserBlocked(
  blockerId: string,
  blockedId: string
): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('blocked_users')
    .select('id')
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId)
    .single()
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error checking block status:', error)
  }
  
  return !!data
}

// Create a report
export async function createReport(
  reporterId: string,
  reportedId: string,
  reportedType: 'user' | 'house',
  reason: string,
  details?: string
): Promise<DbReport | null> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('reports')
    .insert({
      reporter_id: reporterId,
      reported_id: reportedId,
      reported_type: reportedType,
      reason,
      details: details || null,
    })
    .select()
    .single()
  
  if (error) {
    console.error('Error creating report:', error)
    return null
  }
  
  return data as DbReport
}

// Get reports made by a user (for viewing their report history)
export async function getUserReports(userId: string): Promise<DbReport[]> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('reporter_id', userId)
    .order('created_at', { ascending: false })
  
  if (error) {
    console.error('Error fetching user reports:', error)
    return []
  }
  
  return (data as DbReport[]) || []
}
