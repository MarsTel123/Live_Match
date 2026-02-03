import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getPotentialRoommates } from '@/lib/db/users'

// GET /api/roommates - Get potential roommates for swiping
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const searchParams = request.nextUrl.searchParams
    const limit = searchParams.get('limit')
    
    const roommates = await getPotentialRoommates(
      session.user.id,
      limit ? parseInt(limit) : 20
    )
    
    return NextResponse.json({ roommates })
  } catch (error) {
    console.error('Error fetching roommates:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
