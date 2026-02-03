'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'

export interface DbSwipeAction {
  id: string
  swiper_id: string
  target_id: string
  target_type: 'house' | 'roommate'
  action: 'like' | 'pass'
  created_at: string
}

export interface DbSavedHome {
  id: string
  house_id: string
  user_id: string
  saved_at: string
  contacted: boolean
  notes: string | null
}

// Record a swipe action (like or pass)
export async function recordSwipe(
  swiperId: string,
  targetId: string,
  targetType: 'house' | 'roommate',
  action: 'like' | 'pass'
): Promise<{ success: boolean; isMatch?: boolean }> {
  const supabase = await createServerSupabaseClient()
  
  // Record the swipe action
  const { error } = await supabase
    .from('swipe_actions')
    .insert({
      swiper_id: swiperId,
      target_id: targetId,
      target_type: targetType,
      action: action,
    })
  
  if (error) {
    console.error('Error recording swipe:', error)
    return { success: false }
  }
  
  // If it's a like on a roommate, check for mutual match
  if (action === 'like' && targetType === 'roommate') {
    const isMatch = await checkAndCreateMatch(swiperId, targetId)
    return { success: true, isMatch }
  }
  
  return { success: true, isMatch: false }
}

// Check if there's a mutual like and create a match
async function checkAndCreateMatch(user1Id: string, user2Id: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  // Check if the target user has also liked the current user
  const { data: mutualLike } = await supabase
    .from('swipe_actions')
    .select('id')
    .eq('swiper_id', user2Id)
    .eq('target_id', user1Id)
    .eq('target_type', 'roommate')
    .eq('action', 'like')
    .single()
  
  if (mutualLike) {
    // Create a match - ensure user1_id < user2_id to match schema constraint
    const [smallerId, largerId] = user1Id < user2Id ? [user1Id, user2Id] : [user2Id, user1Id]
    
    const { error } = await supabase
      .from('matches')
      .insert({
        user1_id: smallerId,
        user2_id: largerId,
      })
    
    if (error) {
      // Match might already exist
      console.error('Error creating match:', error)
      return false
    }
    
    return true
  }
  
  return false
}

// Save a home (like a house listing)
export async function saveHome(
  userId: string,
  houseId: string,
  notes?: string
): Promise<DbSavedHome | null> {
  const supabase = await createServerSupabaseClient()
  
  // First record the like swipe
  await recordSwipe(userId, houseId, 'house', 'like')
  
  // Then save to saved_homes
  const { data, error } = await supabase
    .from('saved_homes')
    .insert({
      user_id: userId,
      house_id: houseId,
      notes: notes || null,
    })
    .select()
    .single()
  
  if (error) {
    console.error('Error saving home:', error)
    return null
  }
  
  return data as DbSavedHome
}

// Unsave a home
export async function unsaveHome(userId: string, houseId: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  const { error } = await supabase
    .from('saved_homes')
    .delete()
    .eq('user_id', userId)
    .eq('house_id', houseId)
  
  if (error) {
    console.error('Error unsaving home:', error)
    return false
  }
  
  return true
}

// Get user's saved homes
export async function getSavedHomes(userId: string): Promise<DbSavedHome[]> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('saved_homes')
    .select('*')
    .eq('user_id', userId)
    .order('saved_at', { ascending: false })
  
  if (error) {
    console.error('Error fetching saved homes:', error)
    return []
  }
  
  return (data as DbSavedHome[]) || []
}

// Get saved homes with full house details
export async function getSavedHomesWithDetails(userId: string) {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('saved_homes')
    .select(`
      *,
      houses (*)
    `)
    .eq('user_id', userId)
    .order('saved_at', { ascending: false })
  
  if (error) {
    console.error('Error fetching saved homes with details:', error)
    return []
  }
  
  return data || []
}

// Mark a saved home as contacted
export async function markHomeContacted(
  userId: string,
  houseId: string
): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  const { error } = await supabase
    .from('saved_homes')
    .update({ contacted: true })
    .eq('user_id', userId)
    .eq('house_id', houseId)
  
  if (error) {
    console.error('Error marking home as contacted:', error)
    return false
  }
  
  return true
}

// Update notes on a saved home
export async function updateSavedHomeNotes(
  userId: string,
  houseId: string,
  notes: string
): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  const { error } = await supabase
    .from('saved_homes')
    .update({ notes })
    .eq('user_id', userId)
    .eq('house_id', houseId)
  
  if (error) {
    console.error('Error updating saved home notes:', error)
    return false
  }
  
  return true
}
