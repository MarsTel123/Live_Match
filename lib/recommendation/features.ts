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
  // Tenant info for landlord compatibility scoring
  studentType?: string | null
  leaseDurationMonths?: number | null
  smoking?: string | null
  pets?: string | null
  guests?: string | null
  noiseLevel?: string | null
  eduEmailVerified?: boolean
  phoneVerified?: boolean
  studentIdVerified?: boolean
  fundingSources?: string[]
  graduationYear?: number | null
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

  // --- Landlord compatibility ---
  // Composite score: how well does this tenant match what the landlord is looking for?
  // Averages up to 4 sub-scores. Only counts sub-scores where the landlord expressed a preference.
  const landlord_compatibility = computeLandlordCompatibility(house, tenant)

  return {
    budget_fit,
    distance_score,
    must_have_ratio,
    nice_to_have_ratio,
    neighborhood_match,
    landlord_compatibility,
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

/**
 * Compute how well the tenant matches the landlord's ideal tenant profile.
 * Returns 0-1 composite score. Higher = better fit for the landlord.
 *
 * Sub-scores:
 * 1. Student type alignment — is the tenant the type the landlord prefers?
 * 2. Lease duration fit — how well does the desired lease match the range?
 * 3. Verification readiness — does the tenant meet verification requirements?
 * 4. Lifestyle alignment — is the tenant's lifestyle compatible with dealbreakers/priorities?
 */
function computeLandlordCompatibility(
  house: Record<string, unknown>,
  tenant: TenantContext
): number {
  const subScores: number[] = []

  // --- 1. Student type alignment ---
  const acceptedTypes = house.student_types_accepted as string[] | null
  if (acceptedTypes && acceptedTypes.length > 0) {
    if (tenant.studentType && acceptedTypes.includes(tenant.studentType)) {
      subScores.push(1.0) // Exact match
    } else if (!tenant.studentType) {
      subScores.push(0.5) // Unknown student type, neutral
    } else {
      subScores.push(0.0) // Not in preferred list
    }
  }

  // --- 2. Lease duration fit ---
  const houseMin = house.min_lease_months as number | null
  const houseMax = house.max_lease_months as number | null
  if (houseMin != null && houseMax != null && tenant.leaseDurationMonths) {
    if (tenant.leaseDurationMonths >= houseMin && tenant.leaseDurationMonths <= houseMax) {
      // Score higher when closer to center of landlord's preferred range
      const rangeMid = (houseMin + houseMax) / 2
      const rangeHalf = Math.max(1, (houseMax - houseMin) / 2)
      const centerFit = 1 - Math.abs(tenant.leaseDurationMonths - rangeMid) / rangeHalf
      subScores.push(0.6 + 0.4 * centerFit) // 0.6 at edges, 1.0 at center
    } else {
      // Outside range — how far off?
      const dist = tenant.leaseDurationMonths < houseMin
        ? houseMin - tenant.leaseDurationMonths
        : tenant.leaseDurationMonths - houseMax
      subScores.push(Math.max(0, 0.3 - dist * 0.05)) // Degrades with distance
    }
  }

  // --- 3. Verification readiness ---
  const verificationRequired = house.verification_required as string[] | null
  if (verificationRequired && verificationRequired.length > 0) {
    let metCount = 0
    for (const req of verificationRequired) {
      switch (req) {
        case 'student_id':
          if (tenant.studentIdVerified) metCount++
          break
        case 'job_proof':
          // Tenant has employment funding → likely has proof
          if (tenant.fundingSources?.includes('job')) metCount++
          break
        case 'bank_statements':
          // Multiple funding sources → financially stable
          if (tenant.fundingSources && tenant.fundingSources.length >= 2) metCount++
          else if (tenant.fundingSources && tenant.fundingSources.length >= 1) metCount += 0.5
          break
        case 'guarantor':
          // Parents as funding source → likely has guarantor
          if (tenant.fundingSources?.includes('parents')) metCount++
          break
      }
    }
    subScores.push(metCount / verificationRequired.length)
  }

  // --- 4. Lifestyle alignment with landlord dealbreakers/priorities ---
  const dealbreakers = house.landlord_dealbreakers as string[] | null
  if (dealbreakers && dealbreakers.length > 0) {
    let alignmentScore = 0
    let alignmentFactors = 0

    for (const db of dealbreakers) {
      alignmentFactors++
      switch (db) {
        case 'smoking':
          // Non-smoker is ideal
          if (tenant.smoking === 'non_smoker') alignmentScore += 1.0
          else if (tenant.smoking === 'outside_only') alignmentScore += 0.5
          else if (tenant.smoking === 'smoker') alignmentScore += 0 // hard filter catches this
          else alignmentScore += 0.7 // unknown, give benefit
          break
        case 'pets':
          if (tenant.pets === 'no_pets') alignmentScore += 1.0
          else if (tenant.pets === 'love_pets') alignmentScore += 0.7 // likes but doesn't have
          else if (tenant.pets === 'have_pets') alignmentScore += 0 // hard filter catches this
          else alignmentScore += 0.7
          break
        case 'parties':
          if (tenant.guests === 'never' || tenant.guests === 'rarely') alignmentScore += 1.0
          else if (tenant.guests === 'sometimes') alignmentScore += 0.6
          else if (tenant.guests === 'often') alignmentScore += 0 // hard filter catches this
          else alignmentScore += 0.7
          break
        case 'short_term':
          if (tenant.leaseDurationMonths && tenant.leaseDurationMonths >= 12) alignmentScore += 1.0
          else if (tenant.leaseDurationMonths && tenant.leaseDurationMonths >= 6) alignmentScore += 0.7
          else if (tenant.leaseDurationMonths && tenant.leaseDurationMonths < 6) alignmentScore += 0.1
          else alignmentScore += 0.5
          break
        case 'occupancy_over_limit':
          alignmentScore += 0.8 // Can't measure directly, give benefit
          break
      }
    }

    if (alignmentFactors > 0) {
      subScores.push(alignmentScore / alignmentFactors)
    }
  }

  // Additional boost for verified tenants (landlords generally prefer verified)
  const verificationBonus =
    (tenant.eduEmailVerified ? 0.4 : 0) +
    (tenant.phoneVerified ? 0.3 : 0) +
    (tenant.studentIdVerified ? 0.3 : 0)
  subScores.push(verificationBonus)

  // Compute average. If no landlord preferences on the house, return neutral 0.5
  if (subScores.length === 0) return 0.5
  return subScores.reduce((a, b) => a + b, 0) / subScores.length
}
