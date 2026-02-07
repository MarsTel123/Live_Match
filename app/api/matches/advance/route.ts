import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { advanceMatchStage, getInterestMatchById } from '@/lib/db/interests'
import type { MatchStage } from '@/app/types'

// PATCH /api/matches/advance - Advance a match to the next stage
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { interestMatchId, newStage, metadata } = body

    if (!interestMatchId || !newStage) {
      return NextResponse.json(
        { error: 'Missing required fields: interestMatchId, newStage' },
        { status: 400 }
      )
    }

    const validStages: MatchStage[] = [
      'interest_expressed',
      'landlord_approved',
      'call_scheduled',
      'tour_completed',
      'application_submitted',
      'documents_signed',
      'declined',
    ]

    if (!validStages.includes(newStage)) {
      return NextResponse.json(
        { error: 'Invalid stage' },
        { status: 400 }
      )
    }

    // Verify the user is part of this match
    const existingMatch = await getInterestMatchById(interestMatchId, session.user.id)
    if (!existingMatch) {
      return NextResponse.json(
        { error: 'Match not found or you do not have access' },
        { status: 404 }
      )
    }

    const result = await advanceMatchStage(
      interestMatchId,
      session.user.id,
      newStage,
      metadata
    )

    if (!result) {
      return NextResponse.json(
        { error: 'Failed to advance match stage' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, interestMatch: result })
  } catch (error) {
    console.error('Error advancing match stage:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
