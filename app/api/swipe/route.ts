import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { recordSwipe, saveHome } from '@/lib/db/swipes'

// POST /api/swipe - Record a swipe action
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { targetId, targetType, action } = body
    
    if (!targetId || !targetType || !action) {
      return NextResponse.json(
        { error: 'Missing required fields: targetId, targetType, action' },
        { status: 400 }
      )
    }
    
    if (!['house', 'roommate'].includes(targetType)) {
      return NextResponse.json(
        { error: 'targetType must be "house" or "roommate"' },
        { status: 400 }
      )
    }
    
    if (!['like', 'pass'].includes(action)) {
      return NextResponse.json(
        { error: 'action must be "like" or "pass"' },
        { status: 400 }
      )
    }
    
    // If liking a house, also save it
    if (targetType === 'house' && action === 'like') {
      const savedHome = await saveHome(session.user.id, targetId)
      return NextResponse.json({ 
        success: true, 
        savedHome,
        isMatch: false 
      })
    }
    
    // For roommates or passing on houses
    const result = await recordSwipe(
      session.user.id,
      targetId,
      targetType,
      action
    )
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('Error recording swipe:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
