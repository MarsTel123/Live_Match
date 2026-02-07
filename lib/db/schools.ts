'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'

export interface DbSchool {
  id: string
  name: string
  full_name: string
  city: string
  state: string
  latitude: number | null
  longitude: number | null
  default_neighborhoods: string[]
  academic_terms: Record<string, Record<string, { start: string; end: string }>>
  is_active: boolean
  created_at: string
  updated_at: string
}

export async function getActiveSchools(): Promise<DbSchool[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('schools')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true })

  if (error) {
    console.error('Error fetching schools:', error)
    return []
  }

  return (data as DbSchool[]) || []
}

export async function getSchoolById(id: string): Promise<DbSchool | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('schools')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching school:', error)
    return null
  }

  return data as DbSchool
}

export async function getSchoolByName(name: string): Promise<DbSchool | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('schools')
    .select('*')
    .eq('name', name)
    .eq('is_active', true)
    .single()

  if (error) {
    console.error('Error fetching school by name:', error)
    return null
  }

  return data as DbSchool
}

export async function getSchoolNeighborhoods(schoolId: string): Promise<string[]> {
  const school = await getSchoolById(schoolId)
  return school?.default_neighborhoods || []
}

export async function getSchoolTermDates(
  schoolId: string,
  year: string
): Promise<Record<string, { start: string; end: string }> | null> {
  const school = await getSchoolById(schoolId)
  if (!school?.academic_terms) return null
  return (school.academic_terms as Record<string, Record<string, { start: string; end: string }>>)[year] || null
}
