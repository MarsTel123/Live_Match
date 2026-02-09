/**
 * Adaptive learning module for the recommendation engine.
 * Updates user preference weights based on swipe behavior using an online learning algorithm.
 */

import type { RecommendationFeatures, PreferenceWeights } from './types'
import { FEATURE_KEYS } from './types'

// ============================================================
// Adaptive Score Computation
// ============================================================

/**
 * Sigmoid function to normalize scores to 0-1 range.
 */
function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x))
}

/**
 * Compute the adaptive score from learned weights and house features.
 * Uses a dot product of the feature vector and weight vector,
 * then normalizes through a sigmoid to get a 0-100 score.
 *
 * If no weights exist yet (new user), returns a neutral score of 50.
 */
export function computeAdaptiveScore(
  features: RecommendationFeatures,
  weights: PreferenceWeights
): number {
  // No learned weights yet: return neutral
  const weightKeys = Object.keys(weights)
  if (weightKeys.length === 0) {
    return 50
  }

  // Dot product
  let dotProduct = 0
  for (const key of FEATURE_KEYS) {
    const featureValue = features[key] || 0
    const weight = weights[key] || 0
    dotProduct += featureValue * weight
  }

  // Normalize to 0-100 using sigmoid
  // Scale the dot product to make sigmoid more sensitive in a useful range
  // With ~19 features, weights in [-2, 2], max dot product is ~38.
  // We scale by 0.2 so sigmoid operates in a useful range.
  return sigmoid(dotProduct * 0.2) * 100
}

// ============================================================
// Weight Update Algorithm
// ============================================================

/**
 * Update the user's preference weight vector after a swipe.
 *
 * Uses a variant of stochastic gradient descent:
 * - LIKE: weights move toward the features of the liked house
 * - PASS: weights move away from the features of the passed house
 *
 * The learning rate decays as the user swipes more, so early swipes
 * have more impact (exploration) and later swipes fine-tune (exploitation).
 *
 * @param currentWeights - The user's current weight vector
 * @param features - The feature vector of the swiped house
 * @param action - 'like' or 'pass'
 * @param swipeCount - Total number of swipes so far
 * @returns Updated weight vector
 */
export function updateWeights(
  currentWeights: PreferenceWeights,
  features: RecommendationFeatures,
  action: 'like' | 'pass',
  swipeCount: number
): PreferenceWeights {
  // Decaying learning rate: starts at ~0.1, decays with more swipes
  // After 10 swipes: ~0.07, after 40: ~0.045, after 90: ~0.032
  const learningRate = 0.1 / Math.sqrt(1 + swipeCount / 10)
  const direction = action === 'like' ? 1 : -1

  const newWeights: PreferenceWeights = { ...currentWeights }

  for (const key of FEATURE_KEYS) {
    const featureValue = features[key] || 0
    const currentWeight = newWeights[key] || 0

    // Update: move weight in the direction of the swipe
    const update = learningRate * direction * featureValue
    let newWeight = currentWeight + update

    // Clamp weights to [-2, 2] to prevent runaway values
    newWeight = Math.max(-2, Math.min(2, newWeight))

    newWeights[key] = newWeight
  }

  return newWeights
}

/**
 * Initialize default weights for a new user.
 * Starts with slight positive bias for features that are generally desirable.
 */
export function getDefaultWeights(): PreferenceWeights {
  return {
    budget_fit: 0.1,
    distance_score: 0.1,
    must_have_ratio: 0.1,
    nice_to_have_ratio: 0.05,
    neighborhood_match: 0.05,
    landlord_compatibility: 0.1,
    is_furnished: 0,
    has_parking: 0,
    is_pet_friendly: 0,
    has_pool: 0,
    has_garage: 0,
    laundry_quality: 0,
    has_ac: 0,
    bedroom_count: 0,
    utilities_included: 0,
    property_type_apartment: 0,
    property_type_house: 0,
    property_type_condo: 0,
    property_type_townhouse: 0,
    property_type_studio: 0,
  }
}
