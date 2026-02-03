'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { DbUser } from './users'

export interface DbMatch {
  id: string
  user1_id: string
  user2_id: string
  created_at: string
  last_message_at: string | null
}

export interface DbMessage {
  id: string
  match_id: string
  sender_id: string
  content: string
  created_at: string
  read: boolean
}

// Type for match with joined user data
export interface MatchWithUsers extends DbMatch {
  user1: DbUser | null
  user2: DbUser | null
}

// Get all matches for a user
export async function getUserMatches(userId: string): Promise<DbMatch[]> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
    .order('last_message_at', { ascending: false, nullsFirst: false })
  
  if (error) {
    console.error('Error fetching matches:', error)
    return []
  }
  
  return (data as DbMatch[]) || []
}

// Get matches with user details
export async function getMatchesWithUsers(userId: string): Promise<MatchWithUsers[]> {
  const supabase = await createServerSupabaseClient()
  
  // First get the matches
  const { data: matches, error: matchesError } = await supabase
    .from('matches')
    .select('*')
    .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
    .order('last_message_at', { ascending: false, nullsFirst: false })
  
  if (matchesError || !matches) {
    console.error('Error fetching matches:', matchesError)
    return []
  }
  
  if (matches.length === 0) {
    return []
  }
  
  // Get all unique user IDs from matches
  const userIds = new Set<string>()
  ;(matches as DbMatch[]).forEach(m => {
    userIds.add(m.user1_id)
    userIds.add(m.user2_id)
  })
  
  // Fetch all users in one query
  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('*')
    .in('id', Array.from(userIds))
  
  if (usersError) {
    console.error('Error fetching users for matches:', usersError)
    return (matches as DbMatch[]).map(m => ({ ...m, user1: null, user2: null }))
  }
  
  // Create a lookup map
  const usersMap = new Map<string, DbUser>()
  ;(users as DbUser[] | null)?.forEach(u => usersMap.set(u.id, u))
  
  // Combine matches with user data
  return (matches as DbMatch[]).map(match => ({
    ...match,
    user1: usersMap.get(match.user1_id) || null,
    user2: usersMap.get(match.user2_id) || null,
  }))
}

// Get a specific match by ID
export async function getMatchById(matchId: string): Promise<DbMatch | null> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .eq('id', matchId)
    .single()
  
  if (error) {
    console.error('Error fetching match:', error)
    return null
  }
  
  return data as DbMatch
}

// Get messages for a match
export async function getMatchMessages(
  matchId: string,
  limit = 50,
  before?: string
): Promise<DbMessage[]> {
  const supabase = await createServerSupabaseClient()
  
  let query = supabase
    .from('messages')
    .select('*')
    .eq('match_id', matchId)
    .order('created_at', { ascending: false })
    .limit(limit)
  
  if (before) {
    query = query.lt('created_at', before)
  }
  
  const { data, error } = await query
  
  if (error) {
    console.error('Error fetching messages:', error)
    return []
  }
  
  // Return in chronological order
  return ((data as DbMessage[]) || []).reverse()
}

// Send a message
export async function sendMessage(
  matchId: string,
  senderId: string,
  content: string
): Promise<DbMessage | null> {
  const supabase = await createServerSupabaseClient()
  
  // Insert message
  const { data: message, error: messageError } = await supabase
    .from('messages')
    .insert({
      match_id: matchId,
      sender_id: senderId,
      content,
    })
    .select()
    .single()
  
  if (messageError) {
    console.error('Error sending message:', messageError)
    return null
  }
  
  // Update match's last_message_at
  await supabase
    .from('matches')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', matchId)
  
  return message as DbMessage
}

// Mark messages as read
export async function markMessagesAsRead(
  matchId: string,
  userId: string
): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  const { error } = await supabase
    .from('messages')
    .update({ read: true })
    .eq('match_id', matchId)
    .neq('sender_id', userId)
    .eq('read', false)
  
  if (error) {
    console.error('Error marking messages as read:', error)
    return false
  }
  
  return true
}

// Get unread message count for a user
export async function getUnreadMessageCount(userId: string): Promise<number> {
  const supabase = await createServerSupabaseClient()
  
  // First get user's matches
  const { data: matches } = await supabase
    .from('matches')
    .select('id')
    .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
  
  if (!matches || matches.length === 0) {
    return 0
  }
  
  const matchIds = (matches as { id: string }[]).map(m => m.id)
  
  // Count unread messages not from this user
  const { count, error } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .in('match_id', matchIds)
    .neq('sender_id', userId)
    .eq('read', false)
  
  if (error) {
    console.error('Error counting unread messages:', error)
    return 0
  }
  
  return count || 0
}

// Delete a match (unmatch)
export async function deleteMatch(matchId: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  // Delete associated messages first
  await supabase
    .from('messages')
    .delete()
    .eq('match_id', matchId)
  
  // Delete the match
  const { error } = await supabase
    .from('matches')
    .delete()
    .eq('id', matchId)
  
  if (error) {
    console.error('Error deleting match:', error)
    return false
  }
  
  return true
}
