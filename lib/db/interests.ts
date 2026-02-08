'use server'

import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase/server'
import type { MatchStage } from '@/app/types'

export interface DbInterestMatch {
  id: string
  student_id: string
  landlord_id: string
  house_id: string
  stage: MatchStage
  student_swiped_at: string
  landlord_responded_at: string | null
  call_scheduled_at: string | null
  call_notes: string | null
  tour_completed_at: string | null
  tour_type: string | null
  application_submitted_at: string | null
  documents_signed_at: string | null
  declined_reason: string | null
  last_message_at: string | null
  created_at: string
  updated_at: string
}

export interface InterestMatchWithDetails extends DbInterestMatch {
  student?: Record<string, unknown>
  landlord?: Record<string, unknown>
  house?: Record<string, unknown>
}

// Student expresses interest in a property
export async function createInterest(
  studentId: string,
  landlordId: string,
  houseId: string
): Promise<DbInterestMatch | null> {
  const supabase = await createAdminSupabaseClient()

  const { data, error } = await supabase
    .from('interest_matches')
    .insert({
      student_id: studentId,
      landlord_id: landlordId,
      house_id: houseId,
      stage: 'interest_expressed' as MatchStage,
    })
    .select()
    .single()

  if (error) {
    console.error('Error creating interest:', error)
    return null
  }

  return data as DbInterestMatch
}

// Landlord approves a student's interest
export async function approveInterest(
  interestMatchId: string,
  landlordId: string
): Promise<DbInterestMatch | null> {
  const supabase = await createAdminSupabaseClient()

  const { data, error } = await supabase
    .from('interest_matches')
    .update({
      stage: 'landlord_approved' as MatchStage,
      landlord_responded_at: new Date().toISOString(),
    })
    .eq('id', interestMatchId)
    .eq('landlord_id', landlordId)
    .eq('stage', 'interest_expressed')
    .select()
    .single()

  if (error) {
    console.error('Error approving interest:', error)
    return null
  }

  return data as DbInterestMatch
}

// Landlord declines a student's interest
export async function declineInterest(
  interestMatchId: string,
  landlordId: string,
  reason?: string
): Promise<boolean> {
  const supabase = await createAdminSupabaseClient()

  const { error } = await supabase
    .from('interest_matches')
    .update({
      stage: 'declined' as MatchStage,
      landlord_responded_at: new Date().toISOString(),
      declined_reason: reason || null,
    })
    .eq('id', interestMatchId)
    .eq('landlord_id', landlordId)

  if (error) {
    console.error('Error declining interest:', error)
    return false
  }

  return true
}

// Advance an interest match to the next stage
export async function advanceMatchStage(
  interestMatchId: string,
  userId: string,
  newStage: MatchStage,
  metadata?: {
    callScheduledAt?: string
    callNotes?: string
    tourCompletedAt?: string
    tourType?: string
    applicationSubmittedAt?: string
    documentsSignedAt?: string
  }
): Promise<DbInterestMatch | null> {
  const supabase = await createAdminSupabaseClient()

  const updates: Record<string, unknown> = { stage: newStage }

  if (metadata?.callScheduledAt) updates.call_scheduled_at = metadata.callScheduledAt
  if (metadata?.callNotes) updates.call_notes = metadata.callNotes
  if (metadata?.tourCompletedAt) updates.tour_completed_at = metadata.tourCompletedAt
  if (metadata?.tourType) updates.tour_type = metadata.tourType
  if (metadata?.applicationSubmittedAt) updates.application_submitted_at = metadata.applicationSubmittedAt
  if (metadata?.documentsSignedAt) updates.documents_signed_at = metadata.documentsSignedAt

  const { data, error } = await supabase
    .from('interest_matches')
    .update(updates)
    .eq('id', interestMatchId)
    .or(`student_id.eq.${userId},landlord_id.eq.${userId}`)
    .select()
    .single()

  if (error) {
    console.error('Error advancing match stage:', error)
    return null
  }

  return data as DbInterestMatch
}

// Get interest matches for a student
export async function getStudentInterests(
  studentId: string,
  stageFilter?: MatchStage[]
): Promise<InterestMatchWithDetails[]> {
  const supabase = await createServerSupabaseClient()

  let query = supabase
    .from('interest_matches')
    .select(`
      *,
      house:houses (*),
      landlord:users!interest_matches_landlord_id_fkey (id, name, email, phone, photos)
    `)
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })

  if (stageFilter && stageFilter.length > 0) {
    query = query.in('stage', stageFilter)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching student interests:', error)
    return []
  }

  return (data as unknown as InterestMatchWithDetails[]) || []
}

// Get interest matches for a landlord (students interested in their properties)
export async function getLandlordApplicants(
  landlordId: string,
  stageFilter?: MatchStage[]
): Promise<InterestMatchWithDetails[]> {
  const supabase = await createServerSupabaseClient()

  let query = supabase
    .from('interest_matches')
    .select(`
      *,
      student:users!interest_matches_student_id_fkey (id, name, email, phone, age, bio, photos, school_id, student_type, graduation_year, funding_sources, occupation, edu_email_verified, phone_verified),
      house:houses (id, formatted_address, rent, bedrooms, bathrooms, property_type, photos)
    `)
    .eq('landlord_id', landlordId)
    .neq('stage', 'declined')
    .order('created_at', { ascending: false })

  if (stageFilter && stageFilter.length > 0) {
    query = query.in('stage', stageFilter)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching landlord applicants:', error)
    return []
  }

  return (data as unknown as InterestMatchWithDetails[]) || []
}

// Get a single interest match by ID
export async function getInterestMatchById(
  id: string,
  userId: string
): Promise<InterestMatchWithDetails | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('interest_matches')
    .select(`
      *,
      student:users!interest_matches_student_id_fkey (id, name, email, phone, age, bio, photos, school_id, student_type, graduation_year, funding_sources, occupation, edu_email_verified, phone_verified),
      landlord:users!interest_matches_landlord_id_fkey (id, name, email, phone, photos),
      house:houses (*)
    `)
    .eq('id', id)
    .or(`student_id.eq.${userId},landlord_id.eq.${userId}`)
    .single()

  if (error) {
    console.error('Error fetching interest match:', error)
    return null
  }

  return data as unknown as InterestMatchWithDetails
}

// Get messages for an interest match
export async function getInterestMatchMessages(
  interestMatchId: string,
  limit = 50,
  before?: string
) {
  const supabase = await createServerSupabaseClient()

  let query = supabase
    .from('messages')
    .select('*')
    .eq('interest_match_id', interestMatchId)
    .order('created_at', { ascending: true })
    .limit(limit)

  if (before) {
    query = query.lt('created_at', before)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching interest match messages:', error)
    return []
  }

  return data || []
}

// Send a message in an interest match
export async function sendInterestMatchMessage(
  interestMatchId: string,
  senderId: string,
  content: string
) {
  const supabase = await createAdminSupabaseClient()

  // Insert the message (match_id is nullable after migration 003)
  const { data, error } = await supabase
    .from('messages')
    .insert({
      interest_match_id: interestMatchId,
      sender_id: senderId,
      content,
    })
    .select()
    .single()

  if (error) {
    console.error('Error sending message:', error)
    return null
  }

  // Update last_message_at on the interest match
  await supabase
    .from('interest_matches')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', interestMatchId)

  return data
}

// Mark messages as read for an interest match
export async function markInterestMessagesAsRead(
  interestMatchId: string,
  userId: string
): Promise<boolean> {
  const supabase = await createAdminSupabaseClient()

  const { error } = await supabase
    .from('messages')
    .update({ read: true })
    .eq('interest_match_id', interestMatchId)
    .neq('sender_id', userId)
    .eq('read', false)

  if (error) {
    console.error('Error marking interest messages as read:', error)
    return false
  }

  return true
}

// Get all active conversations for a user (interest matches past interest_expressed)
// Returns interest matches with other user info, house info, last message, and unread count
export async function getConversations(userId: string) {
  const supabase = await createServerSupabaseClient()

  // Get interest matches where user is student or landlord, past interest_expressed, not declined
  const { data: matches, error: matchesError } = await supabase
    .from('interest_matches')
    .select(`
      id,
      student_id,
      landlord_id,
      house_id,
      stage,
      last_message_at,
      created_at,
      student:users!interest_matches_student_id_fkey (id, name, photos, user_type),
      landlord:users!interest_matches_landlord_id_fkey (id, name, photos, user_type),
      house:houses (id, formatted_address, rent, photos)
    `)
    .or(`student_id.eq.${userId},landlord_id.eq.${userId}`)
    .not('stage', 'in', '("interest_expressed","declined")')
    .order('last_message_at', { ascending: false, nullsFirst: false })

  if (matchesError || !matches) {
    console.error('Error fetching conversations:', matchesError)
    return []
  }

  // For each conversation, get the last message and unread count
  const conversations = await Promise.all(
    matches.map(async (match) => {
      const matchRecord = match as Record<string, unknown>
      const matchId = matchRecord.id as string

      // Get the last message
      const { data: lastMessages } = await supabase
        .from('messages')
        .select('content, sender_id, created_at')
        .eq('interest_match_id', matchId)
        .order('created_at', { ascending: false })
        .limit(1)

      // Get unread count
      const { count: unreadCount } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('interest_match_id', matchId)
        .neq('sender_id', userId)
        .eq('read', false)

      const lastMessage = lastMessages && lastMessages.length > 0 ? lastMessages[0] : null
      const student = matchRecord.student as Record<string, unknown> | null
      const landlord = matchRecord.landlord as Record<string, unknown> | null
      const house = matchRecord.house as Record<string, unknown> | null
      const isStudent = matchRecord.student_id === userId
      const otherUser = isStudent ? landlord : student

      return {
        id: matchId,
        interestMatchId: matchId,
        stage: matchRecord.stage,
        otherUser: otherUser ? {
          id: otherUser.id as string,
          name: otherUser.name as string,
          photos: (otherUser.photos as string[]) || [],
          userType: otherUser.user_type as string,
        } : null,
        house: house ? {
          id: house.id as string,
          formattedAddress: house.formatted_address as string,
          rent: house.rent as number,
          photo: ((house.photos as string[]) || [])[0] || null,
        } : null,
        lastMessage: lastMessage ? {
          content: (lastMessage as Record<string, unknown>).content as string,
          senderId: (lastMessage as Record<string, unknown>).sender_id as string,
          createdAt: (lastMessage as Record<string, unknown>).created_at as string,
        } : null,
        unreadCount: unreadCount || 0,
        lastMessageAt: matchRecord.last_message_at as string | null,
        createdAt: matchRecord.created_at as string,
      }
    })
  )

  // Sort: conversations with messages first (by last_message_at), then without messages (by created_at)
  return conversations.sort((a, b) => {
    const aTime = a.lastMessageAt || a.createdAt
    const bTime = b.lastMessageAt || b.createdAt
    return new Date(bTime).getTime() - new Date(aTime).getTime()
  })
}

// Check and increment swipe limit for a user
export async function checkAndIncrementSwipeLimit(
  userId: string,
  maxSwipes: number
): Promise<{ allowed: boolean; remaining: number }> {
  const supabase = await createAdminSupabaseClient()
  const today = new Date().toISOString().split('T')[0]

  // Get current count
  const { data: existing } = await supabase
    .from('swipe_limits')
    .select('*')
    .eq('user_id', userId)
    .eq('date', today)
    .single()

  const currentCount = (existing as { swipe_count: number } | null)?.swipe_count || 0

  if (currentCount >= maxSwipes) {
    return { allowed: false, remaining: 0 }
  }

  // Upsert the swipe limit
  const { error } = await supabase
    .from('swipe_limits')
    .upsert(
      {
        user_id: userId,
        date: today,
        swipe_count: currentCount + 1,
      },
      { onConflict: 'user_id,date' }
    )

  if (error) {
    console.error('Error updating swipe limit:', error)
    return { allowed: false, remaining: 0 }
  }

  return { allowed: true, remaining: maxSwipes - currentCount - 1 }
}

// Get the swipe limit status for a user
export async function getSwipeLimitStatus(
  userId: string,
  maxSwipes: number
): Promise<{ count: number; remaining: number; limit: number }> {
  const supabase = await createServerSupabaseClient()
  const today = new Date().toISOString().split('T')[0]

  const { data } = await supabase
    .from('swipe_limits')
    .select('swipe_count')
    .eq('user_id', userId)
    .eq('date', today)
    .single()

  const count = (data as { swipe_count: number } | null)?.swipe_count || 0

  return {
    count,
    remaining: Math.max(0, maxSwipes - count),
    limit: maxSwipes,
  }
}

// Check if a student has already expressed interest in a house
export async function hasExistingInterest(
  studentId: string,
  houseId: string
): Promise<boolean> {
  const supabase = await createServerSupabaseClient()

  const { data } = await supabase
    .from('interest_matches')
    .select('id')
    .eq('student_id', studentId)
    .eq('house_id', houseId)
    .single()

  return !!data
}
