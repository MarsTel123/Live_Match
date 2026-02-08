/**
 * Feature extraction for the recommendation engine.
 * Extracts a normalized feature vector from a house relative to a tenant's preferences.
 */

import { calculateDistance } from '@/lib/geo'
import type { RecommendationFeatures } from './types'

// Must-have option to house feature mapping
const MUST_HAVE_MAPPINGS: Record<string, (house: Record<string, unknown>) => boolean> = {
  'Parking': (h) => !!(h.parking),
  'Pets allowed': (h) => !!(h.pet_friendly),
  'Furnished': (h) => !!(h.furnished),
  'In-unit laundry': (h) => h.laundry === 'in_unit',
  'In-building laundry': (h) => h.laundry === 'in_unit' || h.laundry === 'in_building',
  'Air conditioning': (h) => h.cooling_type === 'central' || h.cooling_type === 'window',
  'Pool access': (h) => !!(h.pool),
  'Private room': (h) => (h.bedrooms as number) >= 1,
}

interface TenantContext {
  budgetMin: number
  budgetMax: number
  schoolLat?: number | null
  schoolLng?: number | null
  locationRadius: number
  mustHaves: string[]
  niceToHaves: string[]
  preferredNeighborhoods: string[]
}

/**
 * Extract a normalized feature vector from a house, relative to a tenant's context.
 * All features are in the 0-1 range.
 */
export function extractFeatures(
  house: Record<string, unknown>,
  tenant: TenantContext
): RecommendationFeatures {
  const rent = (house.rent as number) || 0
  const houseLat = house.latitude as number | null
  const houseLng = house.longitude as number | null

  // --- Budget fit ---
  // 1.0 = at center of budget range, 0.0 = at the edges, negative below 0 is outside range
  let budget_fit = 0
  if (tenant.budgetMax > tenant.budgetMin) {
    const budgetMid = (tenant.budgetMin + tenant.budgetMax) / 2
    const budgetRange = (tenant.budgetMax - tenant.budgetMin) / 2
    if (rent >= tenant.budgetMin && rent <= tenant.budgetMax) {
      // How close to center: 1 = center, 0 = edge
      budget_fit = 1 - Math.abs(rent - budgetMid) / budgetRange
    } else {
      // Outside budget but give partial credit if close
      const distFromRange = rent < tenant.budgetMin
        ? (tenant.budgetMin - rent) / budgetRange
        : (rent - tenant.budgetMax) / budgetRange
      budget_fit = Math.max(0, 0.2 - distFromRange * 0.2)
    }
  } else if (rent === tenant.budgetMin) {
    budget_fit = 1
  }

  // --- Distance score ---
  let distance_score = 0.5 // default if no location data
  if (tenant.schoolLat && tenant.schoolLng && houseLat && houseLng) {
    const distance = calculateDistance(tenant.schoolLat, tenant.schoolLng, houseLat, houseLng)
    const radius = tenant.locationRadius || 5
    if (distance <= radius) {
      distance_score = 1 - (distance / radius)
    } else {
      // Outside radius, give partial credit
      distance_score = Math.max(0, 0.2 - (distance - radius) / radius * 0.2)
    }
  }

  // --- Must-have ratio ---
  let must_have_ratio = 1.0 // default 1 if no must-haves
  if (tenant.mustHaves.length > 0) {
    let matched = 0
    for (const mh of tenant.mustHaves) {
      const checker = MUST_HAVE_MAPPINGS[mh]
      if (checker && checker(house)) {
        matched++
      } else if (!checker) {
        // Unknown must-have, give benefit of the doubt
        matched += 0.5
      }
    }
    must_have_ratio = matched / tenant.mustHaves.length
  }

  // --- Nice-to-have ratio ---
  let nice_to_have_ratio = 0.5 // default if no nice-to-haves
  if (tenant.niceToHaves.length > 0) {
    let matched = 0
    for (const nth of tenant.niceToHaves) {
      const checker = MUST_HAVE_MAPPINGS[nth]
      if (checker && checker(house)) {
        matched++
      } else if (!checker) {
        matched += 0.5
      }
    }
    nice_to_have_ratio = matched / tenant.niceToHaves.length
  }

  // --- Neighborhood match ---
  let neighborhood_match = 0.5 // neutral default
  if (tenant.preferredNeighborhoods.length > 0) {
    const houseCity = ((house.city as string) || '').toLowerCase()
    const houseAddress = ((house.formatted_address as string) || '').toLowerCase()
    const isMatch = tenant.preferredNeighborhoods.some(n => {
      const lower = n.toLowerCase()
      return houseCity.includes(lower) || houseAddress.includes(lower)
    })
    neighborhood_match = isMatch ? 1 : 0
  }

  // --- Binary features ---
  const is_furnished = (house.furnished as boolean) ? 1 : 0
  const has_parking = (house.parking as boolean) ? 1 : 0
  const is_pet_friendly = (house.pet_friendly as boolean) ? 1 : 0
  const has_pool = (house.pool as boolean) ? 1 : 0
  const has_garage = (house.garage as boolean) ? 1 : 0

  // --- Ordinal features ---
  const laundryType = house.laundry as string | null
  let laundry_quality = 0
  if (laundryType === 'in_unit') laundry_quality = 1
  else if (laundryType === 'in_building') laundry_quality = 0.5
  else if (laundryType === 'nearby') laundry_quality = 0.25

  const coolingType = house.cooling_type as string | null
  const has_ac = (coolingType === 'central' || coolingType === 'window') ? 1 : 0

  const bedrooms = (house.bedrooms as number) || 0
  const bedroom_count = Math.min(1, bedrooms / 5)

  const utilitiesType = house.utilities as string | null
  let utilities_included = 0
  if (utilitiesType === 'included') utilities_included = 1
  else if (utilitiesType === 'partial') utilities_included = 0.5

  // --- Property type one-hot ---
  const propertyType = house.property_type as string | null
  const property_type_apartment = propertyType === 'apartment' ? 1 : 0
  const property_type_house = propertyType === 'house' ? 1 : 0
  const property_type_condo = propertyType === 'condo' ? 1 : 0
  const property_type_townhouse = propertyType === 'townhouse' ? 1 : 0
  const property_type_studio = propertyType === 'studio' ? 1 : 0

  return {
    budget_fit,
    distance_score,
    must_have_ratio,
    nice_to_have_ratio,
    neighborhood_match,
    is_furnished,
    has_parking,
    is_pet_friendly,
    has_pool,
    has_garage,
    laundry_quality,
    has_ac,
    bedroom_count,
    utilities_included,
    property_type_apartment,
    property_type_house,
    property_type_condo,
    property_type_townhouse,
    property_type_studio,
  }
}
