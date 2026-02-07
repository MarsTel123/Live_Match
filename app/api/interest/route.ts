import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createInterest, checkAndIncrementSwipeLimit, hasExistingInterest, getStudentInterests } from '@/lib/db/interests'
import { getUserById } from '@/lib/db/users'
import { getHouseById } from '@/lib/db/houses'

// POST /api/interest - Student expresses interest in a property
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { houseId } = body

    if (!houseId) {
      return NextResponse.json(
        { error: 'Missing required field: houseId' },
        { status: 400 }
      )
    }

    // Verify user is a student/tenant
    const user = await getUserById(session.user.id)
    if (!user || user.user_type !== 'tenant') {
      return NextResponse.json(
        { error: 'Only students can express interest' },
        { status: 403 }
      )
    }

    // Check verification status
    const isEduVerified = user.edu_email_verified
    const isPhoneVerified = user.phone_verified

    if (!isEduVerified && !isPhoneVerified) {
      return NextResponse.json(
        { error: 'You must verify your .edu email or phone number before expressing interest' },
        { status: 403 }
      )
    }

    // Calculate swipe limit based on verification level
    let maxSwipes = 10 // unverified base
    if (isPhoneVerified) maxSwipes = 20
    if (isEduVerified && isPhoneVerified) maxSwipes = 50

    // Check swipe limit
    const limitResult = await checkAndIncrementSwipeLimit(session.user.id, maxSwipes)
    if (!limitResult.allowed) {
      return NextResponse.json(
        { error: 'Daily swipe limit reached. Verify your account for more swipes.', remaining: 0 },
        { status: 429 }
      )
    }

    // Check for existing interest
    const alreadyInterested = await hasExistingInterest(session.user.id, houseId)
    if (alreadyInterested) {
      return NextResponse.json(
        { error: 'You have already expressed interest in this property' },
        { status: 409 }
      )
    }

    // Get house to find landlord
    const house = await getHouseById(houseId)
    if (!house) {
      return NextResponse.json(
        { error: 'Property not found' },
        { status: 404 }
      )
    }

    // Create the interest match
    const interest = await createInterest(session.user.id, house.lister_id, houseId)

    if (!interest) {
      return NextResponse.json(
        { error: 'Failed to express interest' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      interest,
      remaining: limitResult.remaining,
    }, { status: 201 })
  } catch (error) {
    console.error('Error expressing interest:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// GET /api/interest - Get student's interest matches
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const interests = await getStudentInterests(session.user.id)

    return NextResponse.json({ interests })
  } catch (error) {
    console.error('Error fetching interests:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
