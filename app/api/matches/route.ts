import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getMatchesWithUsers, deleteMatch } from '@/lib/db/matches'

// GET /api/matches - Get user's matches
export async function GET() {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const matches = await getMatchesWithUsers(session.user.id)
    
    // Transform to include the "other" user for easier client-side use
    const transformedMatches = matches.map(match => {
      const otherUser = match.user1_id === session.user.id ? match.user2 : match.user1
      return {
        id: match.id,
        createdAt: match.created_at,
        lastMessageAt: match.last_message_at,
        otherUser: otherUser ? {
          id: otherUser.id,
          name: otherUser.name,
          photos: otherUser.photos,
          age: otherUser.age,
          bio: otherUser.bio,
          occupation: otherUser.occupation,
        } : null,
      }
    })
    
    return NextResponse.json({ matches: transformedMatches })
  } catch (error) {
    console.error('Error fetching matches:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/matches - Unmatch
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const searchParams = request.nextUrl.searchParams
    const matchId = searchParams.get('matchId')
    
    if (!matchId) {
      return NextResponse.json({ error: 'matchId is required' }, { status: 400 })
    }
    
    const success = await deleteMatch(matchId)
    
    return NextResponse.json({ success })
  } catch (error) {
    console.error('Error deleting match:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
