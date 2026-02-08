import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import {
  getInterestMatchById,
  getInterestMatchMessages,
  sendInterestMatchMessage,
  markInterestMessagesAsRead,
} from '@/lib/db/interests'

// GET /api/interest-matches/[interestMatchId]/messages - Get messages for an interest match
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ interestMatchId: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { interestMatchId } = await params

    // Verify user is part of this interest match (student or landlord)
    const match = await getInterestMatchById(interestMatchId, session.user.id)
    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 })
    }

    const searchParams = request.nextUrl.searchParams
    const limit = searchParams.get('limit')
    const before = searchParams.get('before')

    const messages = await getInterestMatchMessages(
      interestMatchId,
      limit ? parseInt(limit) : 50,
      before || undefined
    )

    // Mark messages as read
    await markInterestMessagesAsRead(interestMatchId, session.user.id)

    return NextResponse.json({ messages })
  } catch (error) {
    console.error('Error fetching interest match messages:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/interest-matches/[interestMatchId]/messages - Send a message in an interest match
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ interestMatchId: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { interestMatchId } = await params

    // Verify user is part of this interest match
    const match = await getInterestMatchById(interestMatchId, session.user.id)
    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 })
    }

    // Ensure the match stage is at least landlord_approved (no messaging in interest_expressed or declined)
    const messagingAllowedStages = [
      'landlord_approved',
      'call_scheduled',
      'tour_completed',
      'application_submitted',
      'documents_signed',
    ]
    if (!messagingAllowedStages.includes(match.stage)) {
      return NextResponse.json(
        { error: 'Messaging is not available at this stage' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { content } = body

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
    }

    const message = await sendInterestMatchMessage(
      interestMatchId,
      session.user.id,
      content.trim()
    )

    if (!message) {
      return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
    }

    return NextResponse.json({ message }, { status: 201 })
  } catch (error) {
    console.error('Error sending interest match message:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
