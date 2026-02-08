import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createInterest, hasExistingInterest, getStudentInterests } from '@/lib/db/interests'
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
