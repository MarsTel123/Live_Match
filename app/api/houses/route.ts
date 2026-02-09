import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getAvailableHouses, createHouse, getHousesByLister } from '@/lib/db/houses'
import { filterByRadius } from '@/lib/geo'
import { getUserById } from '@/lib/db/users'
import { createAdminSupabaseClient } from '@/lib/supabase/server'
import { scoreAndRankHouses } from '@/lib/recommendation/scoring'
import { getDefaultWeights } from '@/lib/recommendation/adaptive'
import type { PreferenceWeights } from '@/lib/recommendation/types'

// GET /api/houses - Get available houses for browsing (with recommendation scoring)
export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const mine = searchParams.get('mine')

    // If landlord is requesting their own properties
    if (mine === 'true') {
      const houses = await getHousesByLister(session.user.id)
      return NextResponse.json({ houses })
    }

    const budgetMin = searchParams.get('budgetMin')
    const budgetMax = searchParams.get('budgetMax')
    const beds = searchParams.get('beds')
    const petFriendly = searchParams.get('petFriendly')
    const limit = searchParams.get('limit')

    // Location filtering params
    const lat = searchParams.get('lat')
    const lng = searchParams.get('lng')
    const radius = searchParams.get('radius')

    // Academic calendar filtering
    const term = searchParams.get('term')
    const year = searchParams.get('year')
    const schoolId = searchParams.get('schoolId')

    const filters = {
      budgetMin: budgetMin ? parseInt(budgetMin) : undefined,
      budgetMax: budgetMax ? parseInt(budgetMax) : undefined,
      beds: beds ? parseInt(beds) : undefined,
      petFriendly: petFriendly ? petFriendly === 'true' : undefined,
    }

    // Fetch a larger pool for scoring (5x limit)
    const requestedLimit = limit ? parseInt(limit) : 20
    const fetchLimit = Math.max(100, requestedLimit * 5)

    let houses = await getAvailableHouses(
      session.user.id,
      filters,
      fetchLimit
    )

    // Filter by school if provided
    if (schoolId) {
      houses = houses.filter(h => {
        const rec = h as unknown as Record<string, unknown>
        const houseSchoolId = rec.school_id as string | null
        return !houseSchoolId || houseSchoolId === schoolId
      })
    }

    // Filter by available term/year if provided
    if (term && year) {
      houses = houses.filter(h => {
        const rec = h as unknown as Record<string, unknown>
        const houseTerm = rec.available_term as string | null
        const houseYear = rec.available_year as number | null
        return !houseTerm || (houseTerm === term && houseYear === parseInt(year))
      })
    }

    // Apply location-based filtering if coordinates provided (before scoring)
    if (lat && lng && radius) {
      const centerLat = parseFloat(lat)
      const centerLng = parseFloat(lng)
      const radiusMiles = parseFloat(radius)

      if (!isNaN(centerLat) && !isNaN(centerLng) && !isNaN(radiusMiles)) {
        const housesWithDistance = filterByRadius(
          houses.map(h => ({
            ...h,
            latitude: (h as unknown as Record<string, unknown>).latitude as number | null,
            longitude: (h as unknown as Record<string, unknown>).longitude as number | null,
          })),
          centerLat,
          centerLng,
          radiusMiles
        )
        houses = housesWithDistance
      }
    }

    // Fetch user for recommendation scoring
    const user = await getUserById(session.user.id)

    if (user && user.user_type === 'tenant') {
      // Fetch learned preference weights
      const supabase = await createAdminSupabaseClient()
      const { data: weightRow } = await supabase
        .from('tenant_preference_weights')
        .select('weights, swipe_count')
        .eq('user_id', session.user.id)
        .single()

      const weights: PreferenceWeights = (weightRow?.weights as PreferenceWeights) || getDefaultWeights()
      const swipeCount: number = (weightRow?.swipe_count as number) || 0

      // Get school coordinates for distance scoring
      let schoolLat: number | null = null
      let schoolLng: number | null = null
      if (lat && lng) {
        schoolLat = parseFloat(lat)
        schoolLng = parseFloat(lng)
      } else if (user.school_id) {
        const { data: school } = await supabase
          .from('schools')
          .select('latitude, longitude')
          .eq('id', user.school_id)
          .single()
        if (school) {
          schoolLat = school.latitude as number | null
          schoolLng = school.longitude as number | null
        }
      }

      // Build tenant context for scoring (includes data for landlord compatibility)
      const tenantContext = {
        budgetMin: user.budget_min || 0,
        budgetMax: user.budget_max || 10000,
        schoolLat,
        schoolLng,
        locationRadius: user.location_radius || 5,
        mustHaves: user.must_haves || [],
        niceToHaves: user.nice_to_haves || [],
        preferredNeighborhoods: user.preferred_neighborhoods || [],
        studentType: user.student_type,
        leaseDurationMonths: user.lease_duration_months,
        smoking: user.smoking,
        pets: user.pets,
        guests: user.guests,
        noiseLevel: user.noise_level,
        eduEmailVerified: user.edu_email_verified,
        phoneVerified: user.phone_verified,
        studentIdVerified: user.student_id_verified,
        fundingSources: user.funding_sources || [],
        graduationYear: user.graduation_year,
      }

      // Score and rank houses (this also applies landlord criteria filter)
      const housesAsRecords = houses.map(h => h as unknown as Record<string, unknown>)
      const scoredHouses = scoreAndRankHouses(housesAsRecords, tenantContext, weights, swipeCount)

      // Return top N scored houses with match metadata
      const topHouses = scoredHouses.slice(0, requestedLimit)
      const result = topHouses.map(sh => ({
        ...sh.house,
        match_score: sh.matchScore,
        match_reasons: sh.matchReasons,
      }))

      return NextResponse.json({ houses: result })
    }

    // Non-tenant users get unscored results (fallback)
    const limitedHouses = houses.slice(0, requestedLimit)
    return NextResponse.json({ houses: limitedHouses })
  } catch (error) {
    console.error('Error fetching houses:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/houses - Create a new house listing
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const isOnboarding = body.from_onboarding === true

    // Require ownership documentation for new listings (skip for onboarding draft)
    if (!isOnboarding) {
      const deedUrl = body.ownership_deed_url
      const titleRecordUrl = body.ownership_title_record_url
      const taxRecordsUrl = body.ownership_tax_records_url
      if (typeof deedUrl !== 'string' || !deedUrl.trim()) {
        return NextResponse.json(
          { error: 'Deed document is required to list a property.' },
          { status: 400 }
        )
      }
      if (typeof titleRecordUrl !== 'string' || !titleRecordUrl.trim()) {
        return NextResponse.json(
          { error: 'Title record document is required to list a property.' },
          { status: 400 }
        )
      }
      if (typeof taxRecordsUrl !== 'string' || !taxRecordsUrl.trim()) {
        return NextResponse.json(
          { error: 'Tax records document is required to list a property.' },
          { status: 400 }
        )
      }
    }

    // Get the user to pull their landlord preferences
    const user = await getUserById(session.user.id)

    // Parse city, state, zip from formatted_address if not provided
    // Typical format: "123 Main St, Gainesville, FL 32608, USA"
    let { city, state, zip_code } = body
    if ((!city || !state || !zip_code) && body.formatted_address) {
      const parts = (body.formatted_address as string).split(',').map((s: string) => s.trim())
      if (parts.length >= 3) {
        // Second-to-last part is usually "City" or "State ZIP"
        // Last part is usually country; second-to-last is "ST 12345"
        const stateZipPart = parts[parts.length - 2] // e.g. "FL 32608"
        const stateZipMatch = stateZipPart.match(/^([A-Z]{2})\s+(\d{5}(-\d{4})?)$/)
        if (stateZipMatch) {
          if (!state) state = stateZipMatch[1]
          if (!zip_code) zip_code = stateZipMatch[2]
          if (!city) city = parts[parts.length - 3] || 'Unknown'
        } else {
          // Fallback: try the part directly
          if (!city) city = parts.length >= 4 ? parts[parts.length - 3] : parts[0]
          if (!state) state = stateZipPart.split(' ')[0] || 'Unknown'
          if (!zip_code) zip_code = stateZipPart.split(' ')[1] || '00000'
        }
      } else {
        // Can't parse — use defaults
        if (!city) city = 'Unknown'
        if (!state) state = 'Unknown'
        if (!zip_code) zip_code = '00000'
      }
    }

    // Remove the from_onboarding flag before inserting
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { from_onboarding: _fromOnboarding, ...bodyWithoutFlag } = body

    const houseData: Record<string, unknown> = {
      ...bodyWithoutFlag,
      city: city || body.city,
      state: state || body.state,
      zip_code: zip_code || body.zip_code,
      lister_id: session.user.id,
      lister_name: session.user.name || null,
      lister_email: session.user.email || null,
    }

    // Auto-populate from landlord preferences if not explicitly set
    if (user && user.user_type === 'landlord') {
      if (!houseData.student_types_accepted && user.preferred_student_types) {
        houseData.student_types_accepted = user.preferred_student_types
      }
      if (!houseData.verification_required && user.verification_requirements) {
        houseData.verification_required = user.verification_requirements
      }
      if (!houseData.landlord_dealbreakers && user.landlord_dealbreakers) {
        houseData.landlord_dealbreakers = user.landlord_dealbreakers
      }
      if (!houseData.min_lease_months && user.min_lease_months) {
        houseData.min_lease_months = user.min_lease_months
      }
      if (!houseData.max_lease_months && user.max_lease_months) {
        houseData.max_lease_months = user.max_lease_months
      }
      // Set school_id from target_school_ids
      if (!houseData.school_id && user.target_school_ids && (user.target_school_ids as string[]).length > 0) {
        houseData.school_id = (user.target_school_ids as string[])[0]
      }
    }

    const house = await createHouse(houseData)

    if (!house) {
      return NextResponse.json({ error: 'Failed to create house' }, { status: 500 })
    }

    return NextResponse.json({ house }, { status: 201 })
  } catch (error) {
    console.error('Error creating house:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
