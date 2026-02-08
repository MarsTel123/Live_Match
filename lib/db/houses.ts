'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'

// House type matching the database schema
export interface DbHouse {
  id: string
  photos: string[]
  formatted_address: string
  city: string
  state: string
  zip_code: string
  latitude: number | null
  longitude: number | null
  property_type: string
  bedrooms: number
  bathrooms: number
  square_footage: number | null
  year_built: number | null
  lot_size: number | null
  subdivision: string | null
  pool: boolean
  garage: boolean
  garage_spaces: number | null
  cooling_type: string | null
  heating_type: string | null
  pet_friendly: boolean
  parking: boolean
  laundry: string
  furnished: boolean
  rent: number
  deposit: number | null
  utilities: string
  hoa_fee: number | null
  hoa_frequency: string | null
  available_date: string
  description: string | null
  lister_id: string
  lister_name: string | null
  lister_email: string | null
  lister_phone: string | null
  is_active: boolean
  ownership_deed_url: string | null
  ownership_title_record_url: string | null
  ownership_tax_records_url: string | null
  created_at: string
  updated_at: string
}

export async function getHouseById(id: string): Promise<DbHouse | null> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('houses')
    .select('*')
    .eq('id', id)
    .single()
  
  if (error) {
    console.error('Error fetching house:', error)
    return null
  }
  
  return data as DbHouse
}

export async function getAvailableHouses(
  userId: string,
  filters?: {
    budgetMin?: number
    budgetMax?: number
    cities?: string[]
    states?: string[]
    bedrooms?: number
    propertyType?: string
    petFriendly?: boolean
  },
  limit = 20
): Promise<DbHouse[]> {
  const supabase = await createServerSupabaseClient()
  
  // Get houses user has already swiped on
  const { data: swipedHouses } = await supabase
    .from('swipe_actions')
    .select('target_id')
    .eq('swiper_id', userId)
    .eq('target_type', 'house')
  
  const swipedIds = (swipedHouses as { target_id: string }[] | null)?.map(s => s.target_id) || []
  
  // Build query
  let query = supabase
    .from('houses')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(limit)
  
  if (swipedIds.length > 0) {
    query = query.not('id', 'in', `(${swipedIds.join(',')})`)
  }
  
  if (filters?.budgetMin) {
    query = query.gte('rent', filters.budgetMin)
  }
  
  if (filters?.budgetMax) {
    query = query.lte('rent', filters.budgetMax)
  }
  
  if (filters?.cities && filters.cities.length > 0) {
    query = query.in('city', filters.cities)
  }
  
  if (filters?.states && filters.states.length > 0) {
    query = query.in('state', filters.states)
  }
  
  if (filters?.bedrooms) {
    query = query.gte('bedrooms', filters.bedrooms)
  }
  
  if (filters?.propertyType) {
    query = query.eq('property_type', filters.propertyType)
  }
  
  if (filters?.petFriendly !== undefined) {
    query = query.eq('pet_friendly', filters.petFriendly)
  }
  
  const { data, error } = await query
  
  if (error) {
    console.error('Error fetching available houses:', error)
    return []
  }
  
  return (data as DbHouse[]) || []
}

export async function createHouse(house: Partial<DbHouse>): Promise<DbHouse | null> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('houses')
    .insert(house)
    .select()
    .single()
  
  if (error) {
    console.error('Error creating house:', error)
    return null
  }
  
  return data as DbHouse
}

export async function updateHouse(
  id: string, 
  updates: Partial<DbHouse>
): Promise<DbHouse | null> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('houses')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  
  if (error) {
    console.error('Error updating house:', error)
    return null
  }
  
  return data as DbHouse
}

export async function deleteHouse(id: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  
  const { error } = await supabase
    .from('houses')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', id)
  
  if (error) {
    console.error('Error deleting house:', error)
    return false
  }
  
  return true
}

export async function getHousesByLister(listerId: string): Promise<DbHouse[]> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('houses')
    .select('*')
    .eq('lister_id', listerId)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
  
  if (error) {
    console.error('Error fetching lister houses:', error)
    return []
  }
  
  return (data as DbHouse[]) || []
}

export async function searchHouses(
  query: string,
  limit = 20
): Promise<DbHouse[]> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('houses')
    .select('*')
    .eq('is_active', true)
    .or(`city.ilike.%${query}%,formatted_address.ilike.%${query}%,description.ilike.%${query}%`)
    .order('created_at', { ascending: false })
    .limit(limit)
  
  if (error) {
    console.error('Error searching houses:', error)
    return []
  }
  
  return (data as DbHouse[]) || []
}
