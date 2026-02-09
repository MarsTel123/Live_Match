/**
 * Scoring engine for the recommendation system.
 * Computes base scores from explicit preferences, applies landlord criteria filtering,
 * and combines with adaptive scores for final ranking.
 */

import { extractFeatures } from './features'
import { computeAdaptiveScore } from './adaptive'
import type {
  RecommendationFeatures,
  PreferenceWeights,
  ScoredHouse,
  LandlordFilterResult,
} from './types'

// ============================================================
// Landlord Criteria Filter
// ============================================================

/**
 * Check if a tenant passes the landlord's criteria for a given house.
 * Returns { passes: true } if the tenant is eligible, or { passes: false, failReasons }
 */
export function checkLandlordCriteria(
  house: Record<string, unknown>,
  tenant: {
    studentType?: string | null
    leaseDurationMonths?: number | null
    smoking?: string | null
    pets?: string | null
    guests?: string | null
    eduEmailVerified?: boolean
    phoneVerified?: boolean
    studentIdVerified?: boolean
  }
): LandlordFilterResult {
  const failReasons: string[] = []

  // 1. Student type acceptance
  const acceptedTypes = house.student_types_accepted as string[] | null
  if (acceptedTypes && acceptedTypes.length > 0 && tenant.studentType) {
    if (!acceptedTypes.includes(tenant.studentType)) {
      failReasons.push(`Student type "${tenant.studentType}" not accepted`)
    }
  }

  // 2. Lease duration overlap
  const houseMin = house.min_lease_months as number | null
  const houseMax = house.max_lease_months as number | null
  if (tenant.leaseDurationMonths && houseMin && houseMax) {
    if (tenant.leaseDurationMonths < houseMin || tenant.leaseDurationMonths > houseMax) {
      failReasons.push(`Lease duration ${tenant.leaseDurationMonths}mo outside ${houseMin}-${houseMax}mo range`)
    }
  }

  // 3. Landlord dealbreakers vs tenant lifestyle
  const dealbreakers = house.landlord_dealbreakers as string[] | null
  if (dealbreakers && dealbreakers.length > 0) {
    // Smoking dealbreaker
    if (dealbreakers.includes('smoking') && tenant.smoking === 'smoker') {
      failReasons.push('Landlord has no-smoking policy')
    }

    // Pets dealbreaker
    if (dealbreakers.includes('pets') && tenant.pets === 'have_pets') {
      failReasons.push('Landlord has no-pets policy')
    }

    // Parties dealbreaker (infer from guest frequency)
    if (dealbreakers.includes('parties') && tenant.guests === 'often') {
      failReasons.push('Landlord has no-parties policy')
    }

    // Short-term lease dealbreaker
    if (dealbreakers.includes('short_term') && tenant.leaseDurationMonths && tenant.leaseDurationMonths < 6) {
      failReasons.push('Landlord does not accept short-term leases')
    }
  }

  return {
    passes: failReasons.length === 0,
    failReasons,
  }
}

// ============================================================
// Base Score Computation
// ============================================================

/**
 * Compute a 0-100 base score from explicit tenant preferences + landlord compatibility.
 * Higher score = better match with stated preferences AND the landlord's ideal tenant.
 *
 * Weight distribution (out of 100):
 *   Budget fit:              20  (tenant preference)
 *   Distance:                17  (tenant preference)
 *   Must-haves:              20  (tenant preference)
 *   Nice-to-haves:           11  (tenant preference)
 *   Neighborhood:            11  (tenant preference)
 *   Landlord compatibility:  21  (landlord's preferred tenant match)
 */
export function computeBaseScore(features: RecommendationFeatures): number {
  let score = 0

  // Tenant preference matches
  score += features.budget_fit * 20              // Budget is critical
  score += features.distance_score * 17          // Location matters a lot
  score += features.must_have_ratio * 20         // Must-haves are essential
  score += features.nice_to_have_ratio * 11      // Nice-to-haves are secondary
  score += features.neighborhood_match * 11      // Neighborhood preference

  // Landlord compatibility — how well tenant matches landlord's ideal tenant
  score += features.landlord_compatibility * 21  // Significant weight

  return Math.min(100, Math.max(0, score))
}

// ============================================================
// Combined Score
// ============================================================

/**
 * Compute the final combined score blending base + adaptive scores.
 * Alpha increases as the user swipes more, giving more weight to learned preferences.
 *
 * - New users (0 swipes): 100% base score
 * - After 50 swipes: ~75% base / ~25% adaptive
 * - After 100+ swipes: 50% base / 50% adaptive (capped)
 */
export function computeCombinedScore(
  baseScore: number,
  adaptiveScore: number,
  swipeCount: number
): number {
  const alpha = Math.min(0.5, swipeCount / 100)
  return baseScore * (1 - alpha) + adaptiveScore * alpha
}

// ============================================================
// Match Reasons Generator
// ============================================================

/**
 * Generate human-readable match reasons from features.
 */
export function generateMatchReasons(
  features: RecommendationFeatures,
  house: Record<string, unknown>,
  distanceMiles?: number | null
): string[] {
  const reasons: string[] = []

  // Distance
  if (distanceMiles !== undefined && distanceMiles !== null) {
    if (distanceMiles <= 1) {
      reasons.push(`${distanceMiles.toFixed(1)} mi from campus`)
    } else if (distanceMiles <= 3) {
      reasons.push(`${distanceMiles.toFixed(1)} mi from campus`)
    } else {
      reasons.push(`${distanceMiles.toFixed(1)} mi from campus`)
    }
  }

  // Budget
  if (features.budget_fit >= 0.7) {
    reasons.push('Within budget')
  } else if (features.budget_fit >= 0.4) {
    reasons.push('Near budget range')
  }

  // Must-haves
  if (features.must_have_ratio >= 1.0) {
    reasons.push('All must-haves met')
  } else if (features.must_have_ratio >= 0.7) {
    reasons.push('Most must-haves met')
  }

  // Nice-to-haves
  if (features.nice_to_have_ratio >= 0.7) {
    reasons.push('Many nice-to-haves')
  }

  // Neighborhood
  if (features.neighborhood_match >= 1.0) {
    reasons.push('Preferred neighborhood')
  }

  // Key amenities
  if (features.laundry_quality >= 1.0) {
    reasons.push('In-unit laundry')
  }
  if (features.is_furnished >= 1.0) {
    reasons.push('Furnished')
  }
  if (features.utilities_included >= 1.0) {
    reasons.push('Utilities included')
  }

  // Landlord compatibility
  if (features.landlord_compatibility >= 0.9) {
    reasons.push('Ideal tenant match')
  } else if (features.landlord_compatibility >= 0.7) {
    reasons.push('Strong landlord fit')
  } else if (features.landlord_compatibility >= 0.5) {
    reasons.push('Good landlord fit')
  }

  // Available date
  const availableTerm = house.available_term as string | null
  const availableYear = house.available_year as number | null
  if (availableTerm && availableYear) {
    const termLabel = availableTerm.charAt(0).toUpperCase() + availableTerm.slice(1)
    reasons.push(`Available ${termLabel} ${availableYear}`)
  }

  // Return top 4 reasons
  return reasons.slice(0, 4)
}

// ============================================================
// Main Scoring Pipeline
// ============================================================

interface TenantScoringContext {
  budgetMin: number
  budgetMax: number
  schoolLat?: number | null
  schoolLng?: number | null
  locationRadius: number
  mustHaves: string[]
  niceToHaves: string[]
  preferredNeighborhoods: string[]
  // For landlord criteria check + landlord compatibility scoring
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
 * Score and rank a list of houses for a tenant.
 *
 * 1. Filters out houses where tenant doesn't meet landlord criteria
 * 2. Extracts features for each house
 * 3. Computes base + adaptive scores
 * 4. Returns sorted list (highest score first)
 */
export function scoreAndRankHouses(
  houses: Record<string, unknown>[],
  tenant: TenantScoringContext,
  weights: PreferenceWeights,
  swipeCount: number
): ScoredHouse[] {
  const scored: ScoredHouse[] = []

  for (const house of houses) {
    // Step 1: Check landlord criteria
    const landlordCheck = checkLandlordCriteria(house, {
      studentType: tenant.studentType,
      leaseDurationMonths: tenant.leaseDurationMonths,
      smoking: tenant.smoking,
      pets: tenant.pets,
      guests: tenant.guests,
      eduEmailVerified: tenant.eduEmailVerified,
      phoneVerified: tenant.phoneVerified,
      studentIdVerified: tenant.studentIdVerified,
    })

    // Skip houses where tenant fails landlord criteria
    if (!landlordCheck.passes) {
      continue
    }

    // Step 2: Extract features (including landlord compatibility)
    const features = extractFeatures(house, {
      budgetMin: tenant.budgetMin,
      budgetMax: tenant.budgetMax,
      schoolLat: tenant.schoolLat,
      schoolLng: tenant.schoolLng,
      locationRadius: tenant.locationRadius,
      mustHaves: tenant.mustHaves,
      niceToHaves: tenant.niceToHaves,
      preferredNeighborhoods: tenant.preferredNeighborhoods,
      studentType: tenant.studentType,
      leaseDurationMonths: tenant.leaseDurationMonths,
      smoking: tenant.smoking,
      pets: tenant.pets,
      guests: tenant.guests,
      noiseLevel: tenant.noiseLevel,
      eduEmailVerified: tenant.eduEmailVerified,
      phoneVerified: tenant.phoneVerified,
      studentIdVerified: tenant.studentIdVerified,
      fundingSources: tenant.fundingSources,
      graduationYear: tenant.graduationYear,
    })

    // Step 3: Compute scores
    const baseScore = computeBaseScore(features)
    const adaptiveScore = computeAdaptiveScore(features, weights)
    const matchScore = Math.round(computeCombinedScore(baseScore, adaptiveScore, swipeCount))

    // Step 4: Generate match reasons
    const distanceToCampus = house.distance_to_campus as number | null
      ?? house.distance as number | null
    const matchReasons = generateMatchReasons(features, house, distanceToCampus)

    scored.push({
      house,
      matchScore,
      baseScore: Math.round(baseScore),
      adaptiveScore: Math.round(adaptiveScore),
      matchReasons,
      features,
    })
  }

  // Sort by combined score descending
  scored.sort((a, b) => b.matchScore - a.matchScore)

  return scored
}
