import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getUserById, updateUser } from '@/lib/db/users'
import { completeAuthUserOnboarding } from '@/lib/supabase/auth-db'

// GET /api/user - Get current user
export async function GET() {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const user = await getUserById(session.user.id)
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }
    
    return NextResponse.json({ user })
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/user - Update current user
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    
    // Don't allow updating certain fields
    delete body.id
    delete body.email
    delete body.created_at
    
    const user = await updateUser(session.user.id, body)
    
    if (!user) {
      return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
    }
    
    return NextResponse.json({ user })
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/user - Complete onboarding with optional profile data
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    // Parse optional profile data from request body
    let profileData: { age?: number; bio?: string; occupation?: string; phone?: string } = {}
    try {
      const body = await request.json()
      profileData = {
        age: body.age,
        bio: body.bio,
        occupation: body.occupation,
        phone: body.phone,
      }
    } catch {
      // No body or invalid JSON - that's okay, just complete onboarding
    }
    
    // Update user profile if data provided
    if (Object.values(profileData).some(v => v !== undefined)) {
      await updateUser(session.user.id, profileData)
    }
    
    // Use the auth-db function that tries both ID and email
    const success = await completeAuthUserOnboarding(
      session.user.id,
      session.user.email || undefined
    )
    
    if (!success) {
      return NextResponse.json({ error: 'Failed to complete onboarding' }, { status: 500 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error completing onboarding:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
