import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getMatchById, getMatchMessages, sendMessage, markMessagesAsRead } from '@/lib/db/matches'

// GET /api/matches/[matchId]/messages - Get messages for a match
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { matchId } = await params
    
    // Verify user is part of this match
    const match = await getMatchById(matchId)
    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 })
    }
    
    if (match.user1_id !== session.user.id && match.user2_id !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    
    const searchParams = request.nextUrl.searchParams
    const limit = searchParams.get('limit')
    const before = searchParams.get('before')
    
    const messages = await getMatchMessages(
      matchId,
      limit ? parseInt(limit) : 50,
      before || undefined
    )
    
    // Mark messages as read
    await markMessagesAsRead(matchId, session.user.id)
    
    return NextResponse.json({ messages })
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/matches/[matchId]/messages - Send a message
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { matchId } = await params
    
    // Verify user is part of this match
    const match = await getMatchById(matchId)
    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 })
    }
    
    if (match.user1_id !== session.user.id && match.user2_id !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    
    const body = await request.json()
    const { content } = body
    
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
    }
    
    const message = await sendMessage(matchId, session.user.id, content.trim())
    
    if (!message) {
      return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
    }
    
    return NextResponse.json({ message }, { status: 201 })
  } catch (error) {
    console.error('Error sending message:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
