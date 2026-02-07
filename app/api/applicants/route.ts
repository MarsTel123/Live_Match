import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getLandlordApplicants, approveInterest, declineInterest } from '@/lib/db/interests'
import { getUserById } from '@/lib/db/users'

// GET /api/applicants - Get students interested in landlord's properties
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Verify user is a landlord
    const user = await getUserById(session.user.id)
    if (!user || user.user_type !== 'landlord') {
      return NextResponse.json(
        { error: 'Only landlords can view applicants' },
        { status: 403 }
      )
    }

    const applicants = await getLandlordApplicants(session.user.id)

    return NextResponse.json({ applicants })
  } catch (error) {
    console.error('Error fetching applicants:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/applicants - Approve or decline a student's interest
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { interestMatchId, action, reason } = body

    if (!interestMatchId || !action) {
      return NextResponse.json(
        { error: 'Missing required fields: interestMatchId, action' },
        { status: 400 }
      )
    }

    if (!['approve', 'decline'].includes(action)) {
      return NextResponse.json(
        { error: 'action must be "approve" or "decline"' },
        { status: 400 }
      )
    }

    // Verify user is a landlord
    const user = await getUserById(session.user.id)
    if (!user || user.user_type !== 'landlord') {
      return NextResponse.json(
        { error: 'Only landlords can respond to applicants' },
        { status: 403 }
      )
    }

    if (action === 'approve') {
      const result = await approveInterest(interestMatchId, session.user.id)
      if (!result) {
        return NextResponse.json(
          { error: 'Failed to approve applicant' },
          { status: 500 }
        )
      }
      return NextResponse.json({ success: true, interestMatch: result })
    } else {
      const success = await declineInterest(interestMatchId, session.user.id, reason)
      if (!success) {
        return NextResponse.json(
          { error: 'Failed to decline applicant' },
          { status: 500 }
        )
      }
      return NextResponse.json({ success: true })
    }
  } catch (error) {
    console.error('Error responding to applicant:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
