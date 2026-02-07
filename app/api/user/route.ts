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
    
    // Map camelCase from client to snake_case for DB
    const updates: Record<string, unknown> = { ...body }
    if (body.userType !== undefined) {
      updates.user_type = body.userType === 'landlord' ? 'landlord' : 'tenant'
      delete updates.userType
    }
    if (body.propertyAddress !== undefined) {
      updates.property_address = body.propertyAddress
      delete updates.propertyAddress
    }
    
    const user = await updateUser(session.user.id, updates)
    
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
    
    // Parse optional profile data from request body (camelCase from client -> snake_case for DB)
    let profileData: {
      age?: number
      bio?: string
      occupation?: string
      phone?: string
      user_type?: 'landlord' | 'tenant'
      property_address?: string
    } = {}
    try {
      const body = await request.json()
      profileData = {
        age: body.age,
        bio: body.bio,
        occupation: body.occupation,
        phone: body.phone,
        // Persist landlord/tenant choice so backend and other devices see it
        user_type: body.userType === 'landlord' ? 'landlord' : body.userType === 'tenant' ? 'tenant' : undefined,
        property_address: body.propertyAddress ?? undefined,
      }
    } catch {
      // No body or invalid JSON - that's okay, just complete onboarding
    }
    
    // Update user profile if data provided
    if (Object.keys(profileData).some(k => profileData[k as keyof typeof profileData] !== undefined)) {
      const updateResult = await updateUser(session.user.id, profileData)
      if (!updateResult) {
        console.error('updateUser failed for user', session.user.id, '– profile data may not have been saved')
      }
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
