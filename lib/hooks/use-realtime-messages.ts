'use client'

import { useEffect, useState, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'

export interface Message {
  id: string
  match_id: string | null
  interest_match_id: string | null
  sender_id: string
  content: string
  created_at: string
  read: boolean
}

interface UseRealtimeMessagesOptions {
  /** Legacy match ID (from matches table) */
  matchId?: string
  /** Interest match ID (from interest_matches table) */
  interestMatchId?: string
  onNewMessage?: (message: Message) => void
}

export function useRealtimeMessages({ matchId, interestMatchId, onNewMessage }: UseRealtimeMessagesOptions) {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Determine which ID and API to use
  const isInterestMatch = !!interestMatchId
  const activeId = interestMatchId || matchId

  // Fetch initial messages
  const fetchMessages = useCallback(async () => {
    if (!activeId) return

    try {
      setIsLoading(true)
      const apiPath = isInterestMatch
        ? `/api/interest-matches/${activeId}/messages`
        : `/api/matches/${activeId}/messages`

      const response = await fetch(apiPath)

      if (!response.ok) {
        throw new Error('Failed to fetch messages')
      }

      const data = await response.json()
      setMessages(data.messages || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }, [activeId, isInterestMatch])

  // Send a message
  const sendMessage = useCallback(async (content: string) => {
    if (!activeId) return null

    try {
      const apiPath = isInterestMatch
        ? `/api/interest-matches/${activeId}/messages`
        : `/api/matches/${activeId}/messages`

      const response = await fetch(apiPath, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })

      if (!response.ok) {
        throw new Error('Failed to send message')
      }

      const data = await response.json()
      // Message will be added via realtime subscription
      return data.message
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message')
      return null
    }
  }, [activeId, isInterestMatch])

  // Subscribe to realtime messages
  useEffect(() => {
    if (!activeId) return

    fetchMessages()

    const supabase = getSupabaseClient()

    // Determine the filter column based on match type
    const filterColumn = isInterestMatch ? 'interest_match_id' : 'match_id'

    // Subscribe to new messages for this match
    const channel = supabase
      .channel(`messages:${activeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `${filterColumn}=eq.${activeId}`,
        },
        (payload) => {
          const newMessage = payload.new as Message
          setMessages((prev) => {
            // Avoid duplicates
            if (prev.some((m) => m.id === newMessage.id)) {
              return prev
            }
            return [...prev, newMessage]
          })
          onNewMessage?.(newMessage)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [activeId, isInterestMatch, fetchMessages, onNewMessage])

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    refetch: fetchMessages,
  }
}
