import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getAvailableHouses, createHouse, getHousesByLister } from '@/lib/db/houses'
import { filterByRadius } from '@/lib/geo'
import { getUserById } from '@/lib/db/users'

// GET /api/houses - Get available houses for browsing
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

    const fetchLimit = (lat && lng && radius)
      ? Math.max(100, (limit ? parseInt(limit) : 20) * 3)
      : (limit ? parseInt(limit) : 20)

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

    // Filter by student type and lease duration compatibility
    const user = await getUserById(session.user.id)
    if (user && user.user_type === 'tenant') {
      const studentType = user.student_type
      const studentLeaseDuration = user.lease_duration_months

      houses = houses.filter(h => {
        const rec = h as unknown as Record<string, unknown>
        // Check student type acceptance
        const acceptedTypes = rec.student_types_accepted as string[] | null
        if (acceptedTypes && acceptedTypes.length > 0 && studentType) {
          if (!acceptedTypes.includes(studentType)) return false
        }

        // Check lease duration overlap
        const houseMin = rec.min_lease_months as number | null
        const houseMax = rec.max_lease_months as number | null
        if (studentLeaseDuration && houseMin && houseMax) {
          if (studentLeaseDuration < houseMin || studentLeaseDuration > houseMax) return false
        }

        return true
      })
    }

    // Apply location-based filtering if coordinates provided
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

        houses = housesWithDistance.slice(0, limit ? parseInt(limit) : 20)
      }
    }

    return NextResponse.json({ houses })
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

    // Require ownership documentation for new listings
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

    // Get the user to pull their landlord preferences
    const user = await getUserById(session.user.id)

    const houseData: Record<string, unknown> = {
      ...body,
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
