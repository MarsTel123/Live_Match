// Types for the recommendation / adaptive scoring engine

/**
 * Normalized feature vector extracted from a house relative to a tenant.
 * All values are in the 0-1 range (or 0/1 for binary features).
 */
export interface RecommendationFeatures {
  // Core preference-based features
  budget_fit: number           // 1.0 = center of budget range, 0 = edge/outside
  distance_score: number       // 1.0 = right at campus, 0 = at edge of radius
  must_have_ratio: number      // Fraction of must-haves the house satisfies
  nice_to_have_ratio: number   // Fraction of nice-to-haves the house satisfies
  neighborhood_match: number   // 1 if in preferred neighborhood, 0 otherwise

  // Landlord compatibility — how well the tenant matches the landlord's ideal tenant
  landlord_compatibility: number // 0-1 composite: student type fit + lease fit + verification + lifestyle

  // Binary amenity features
  is_furnished: number         // 1/0
  has_parking: number          // 1/0
  is_pet_friendly: number      // 1/0
  has_pool: number             // 1/0
  has_garage: number           // 1/0

  // Ordinal features (normalized)
  laundry_quality: number      // 1 = in-unit, 0.5 = in-building, 0.25 = nearby, 0 = none
  has_ac: number               // 1 if cooling is central/window, 0 otherwise
  bedroom_count: number        // Normalized: bedrooms / 5, capped at 1
  utilities_included: number   // 1 = included, 0.5 = partial, 0 = not included

  // Property type one-hot
  property_type_apartment: number
  property_type_house: number
  property_type_condo: number
  property_type_townhouse: number
  property_type_studio: number
}

/**
 * All feature keys for iteration
 */
export const FEATURE_KEYS: (keyof RecommendationFeatures)[] = [
  'budget_fit',
  'distance_score',
  'must_have_ratio',
  'nice_to_have_ratio',
  'neighborhood_match',
  'landlord_compatibility',
  'is_furnished',
  'has_parking',
  'is_pet_friendly',
  'has_pool',
  'has_garage',
  'laundry_quality',
  'has_ac',
  'bedroom_count',
  'utilities_included',
  'property_type_apartment',
  'property_type_house',
  'property_type_condo',
  'property_type_townhouse',
  'property_type_studio',
]

/**
 * Learned weight vector for a tenant. Keys mirror RecommendationFeatures.
 * Positive values = tenant prefers this feature; negative = dislikes it.
 */
export type PreferenceWeights = Partial<Record<keyof RecommendationFeatures, number>>

/**
 * DB row shape for tenant_preference_weights
 */
export interface DbTenantPreferenceWeights {
  id: string
  user_id: string
  weights: PreferenceWeights
  swipe_count: number
  like_count: number
  pass_count: number
  created_at: string
  updated_at: string
}

/**
 * A house with its recommendation score and match reasons attached.
 */
export interface ScoredHouse {
  house: Record<string, unknown>
  matchScore: number      // 0-100 combined score
  baseScore: number       // 0-100 from explicit preferences
  adaptiveScore: number   // 0-100 from learned weights
  matchReasons: string[]  // Human-readable reasons
  features: RecommendationFeatures
}

/**
 * Result of the landlord criteria filter
 */
export interface LandlordFilterResult {
  passes: boolean
  failReasons: string[]  // Why the tenant was filtered out (for debugging)
}
