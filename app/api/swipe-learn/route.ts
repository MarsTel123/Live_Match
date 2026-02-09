import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminSupabaseClient } from '@/lib/supabase/server'
import { getHouseById } from '@/lib/db/houses'
import { getUserById } from '@/lib/db/users'
import { extractFeatures } from '@/lib/recommendation/features'
import { updateWeights, getDefaultWeights } from '@/lib/recommendation/adaptive'
import type { PreferenceWeights } from '@/lib/recommendation/types'

/**
 * POST /api/swipe-learn
 * Called after each swipe to update the tenant's learned preference weights.
 *
 * Body: { houseId: string, action: 'like' | 'pass' }
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { houseId, action } = body

    if (!houseId || !action || (action !== 'like' && action !== 'pass')) {
      return NextResponse.json(
        { error: 'Invalid request. Requires houseId and action (like/pass).' },
        { status: 400 }
      )
    }

    const userId = session.user.id

    // Fetch house and user data in parallel
    const [house, user] = await Promise.all([
      getHouseById(houseId),
      getUserById(userId),
    ])

    if (!house) {
      return NextResponse.json({ error: 'House not found' }, { status: 404 })
    }

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Build tenant context for feature extraction (includes landlord compatibility data)
    const tenantContext = {
      budgetMin: (user.budget_min as number) || 0,
      budgetMax: (user.budget_max as number) || 10000,
      schoolLat: null as number | null,
      schoolLng: null as number | null,
      locationRadius: (user.location_radius as number) || 5,
      mustHaves: (user.must_haves as string[]) || [],
      niceToHaves: (user.nice_to_haves as string[]) || [],
      preferredNeighborhoods: (user.preferred_neighborhoods as string[]) || [],
      studentType: user.student_type,
      leaseDurationMonths: user.lease_duration_months,
      smoking: user.smoking,
      pets: user.pets,
      guests: user.guests,
      noiseLevel: user.noise_level,
      eduEmailVerified: user.edu_email_verified,
      phoneVerified: user.phone_verified,
      studentIdVerified: user.student_id_verified,
      fundingSources: (user.funding_sources as string[]) || [],
      graduationYear: user.graduation_year,
    }

    // Fetch school coordinates if user has a school
    if (user.school_id) {
      const supabase = await createAdminSupabaseClient()
      const { data: school } = await supabase
        .from('schools')
        .select('latitude, longitude')
        .eq('id', user.school_id)
        .single()

      if (school) {
        tenantContext.schoolLat = school.latitude as number | null
        tenantContext.schoolLng = school.longitude as number | null
      }
    }

    // Extract features from the house
    const features = extractFeatures(house as unknown as Record<string, unknown>, tenantContext)

    const supabase = await createAdminSupabaseClient()

    // Get current weights (or create default)
    const { data: existingWeights } = await supabase
      .from('tenant_preference_weights')
      .select('*')
      .eq('user_id', userId)
      .single()

    const currentWeights: PreferenceWeights = existingWeights?.weights as PreferenceWeights || getDefaultWeights()
    const currentSwipeCount: number = (existingWeights?.swipe_count as number) || 0
    const currentLikeCount: number = (existingWeights?.like_count as number) || 0
    const currentPassCount: number = (existingWeights?.pass_count as number) || 0

    // Update weights
    const newWeights = updateWeights(currentWeights, features, action, currentSwipeCount)
    const newSwipeCount = currentSwipeCount + 1
    const newLikeCount = action === 'like' ? currentLikeCount + 1 : currentLikeCount
    const newPassCount = action === 'pass' ? currentPassCount + 1 : currentPassCount

    // Upsert weights
    const { error: weightsError } = await supabase
      .from('tenant_preference_weights')
      .upsert(
        {
          user_id: userId,
          weights: newWeights,
          swipe_count: newSwipeCount,
          like_count: newLikeCount,
          pass_count: newPassCount,
        },
        { onConflict: 'user_id' }
      )

    if (weightsError) {
      console.error('Error updating preference weights:', weightsError)
      // Non-fatal: continue even if weights fail to save
    }

    // Log the swipe features (fire-and-forget, non-blocking)
    supabase
      .from('swipe_feature_log')
      .insert({
        user_id: userId,
        house_id: houseId,
        action,
        features,
      })
      .then(({ error }) => {
        if (error) console.error('Error logging swipe features:', error)
      })

    return NextResponse.json({
      success: true,
      swipeCount: newSwipeCount,
      likeCount: newLikeCount,
      passCount: newPassCount,
    })
  } catch (error) {
    console.error('Error in swipe-learn:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
