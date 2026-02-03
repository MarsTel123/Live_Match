import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { blockUser, unblockUser, getBlockedUsers } from '@/lib/db/safety'

// GET /api/block - Get list of blocked users
export async function GET() {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const blockedUsers = await getBlockedUsers(session.user.id)
    
    return NextResponse.json({ blockedUsers })
  } catch (error) {
    console.error('Error fetching blocked users:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/block - Block a user
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { userId } = body
    
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    }
    
    if (userId === session.user.id) {
      return NextResponse.json({ error: 'Cannot block yourself' }, { status: 400 })
    }
    
    const success = await blockUser(session.user.id, userId)
    
    return NextResponse.json({ success })
  } catch (error) {
    console.error('Error blocking user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/block - Unblock a user
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const searchParams = request.nextUrl.searchParams
    const userId = searchParams.get('userId')
    
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    }
    
    const success = await unblockUser(session.user.id, userId)
    
    return NextResponse.json({ success })
  } catch (error) {
    console.error('Error unblocking user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
