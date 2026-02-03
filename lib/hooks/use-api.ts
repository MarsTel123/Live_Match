'use client'

import { useState, useCallback } from 'react'

interface UseApiOptions<T> {
  onSuccess?: (data: T) => void
  onError?: (error: string) => void
}

interface UseApiResult<T, P> {
  data: T | null
  isLoading: boolean
  error: string | null
  execute: (params?: P) => Promise<T | null>
  reset: () => void
}

export function useApi<T, P = void>(
  apiCall: (params: P) => Promise<Response>,
  options?: UseApiOptions<T>
): UseApiResult<T, P> {
  const [data, setData] = useState<T | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const execute = useCallback(async (params?: P): Promise<T | null> => {
    try {
      setIsLoading(true)
      setError(null)
      
      const response = await apiCall(params as P)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `Request failed with status ${response.status}`)
      }
      
      const result = await response.json()
      setData(result)
      options?.onSuccess?.(result)
      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      options?.onError?.(errorMessage)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [apiCall, options])

  const reset = useCallback(() => {
    setData(null)
    setError(null)
    setIsLoading(false)
  }, [])

  return { data, isLoading, error, execute, reset }
}

// Pre-built API hooks for common operations
export function useHouses() {
  return useApi<{ houses: unknown[] }, { limit?: number; budgetMax?: number }>(
    async (params) => {
      const searchParams = new URLSearchParams()
      if (params?.limit) searchParams.set('limit', params.limit.toString())
      if (params?.budgetMax) searchParams.set('budgetMax', params.budgetMax.toString())
      return fetch(`/api/houses?${searchParams}`)
    }
  )
}

export function useRoommates() {
  return useApi<{ roommates: unknown[] }, { limit?: number }>(
    async (params) => {
      const searchParams = new URLSearchParams()
      if (params?.limit) searchParams.set('limit', params.limit.toString())
      return fetch(`/api/roommates?${searchParams}`)
    }
  )
}

export function useSwipe() {
  return useApi<{ success: boolean; isMatch?: boolean }, {
    targetId: string
    targetType: 'house' | 'roommate'
    action: 'like' | 'pass'
  }>(
    async (params) => fetch('/api/swipe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
  )
}

export function useSavedHomes() {
  return useApi<{ savedHomes: unknown[] }>(
    async () => fetch('/api/saved')
  )
}

export function useMatches() {
  return useApi<{ matches: unknown[] }>(
    async () => fetch('/api/matches')
  )
}

export function useUpdateUser() {
  return useApi<{ user: unknown }, Record<string, unknown>>(
    async (params) => fetch('/api/user', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
  )
}
