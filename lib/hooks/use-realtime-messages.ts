'use client'

import { useEffect, useState, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'

interface Message {
  id: string
  match_id: string
  sender_id: string
  content: string
  created_at: string
  read: boolean
}

interface UseRealtimeMessagesOptions {
  matchId: string
  onNewMessage?: (message: Message) => void
}

export function useRealtimeMessages({ matchId, onNewMessage }: UseRealtimeMessagesOptions) {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch initial messages
  const fetchMessages = useCallback(async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/matches/${matchId}/messages`)
      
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
  }, [matchId])

  // Send a message
  const sendMessage = useCallback(async (content: string) => {
    try {
      const response = await fetch(`/api/matches/${matchId}/messages`, {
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
  }, [matchId])

  // Subscribe to realtime messages
  useEffect(() => {
    fetchMessages()

    const supabase = getSupabaseClient()
    
    // Subscribe to new messages for this match
    const channel = supabase
      .channel(`messages:${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${matchId}`,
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
  }, [matchId, fetchMessages, onNewMessage])

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    refetch: fetchMessages,
  }
}
