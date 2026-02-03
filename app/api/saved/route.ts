import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getSavedHomesWithDetails, unsaveHome, markHomeContacted, updateSavedHomeNotes } from '@/lib/db/swipes'

// GET /api/saved - Get user's saved homes
export async function GET() {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const savedHomes = await getSavedHomesWithDetails(session.user.id)
    
    return NextResponse.json({ savedHomes })
  } catch (error) {
    console.error('Error fetching saved homes:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/saved - Remove a saved home
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const searchParams = request.nextUrl.searchParams
    const houseId = searchParams.get('houseId')
    
    if (!houseId) {
      return NextResponse.json({ error: 'houseId is required' }, { status: 400 })
    }
    
    const success = await unsaveHome(session.user.id, houseId)
    
    return NextResponse.json({ success })
  } catch (error) {
    console.error('Error removing saved home:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/saved - Update a saved home (mark contacted or update notes)
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { houseId, contacted, notes } = body
    
    if (!houseId) {
      return NextResponse.json({ error: 'houseId is required' }, { status: 400 })
    }
    
    let success = true
    
    if (contacted !== undefined) {
      success = await markHomeContacted(session.user.id, houseId)
    }
    
    if (notes !== undefined && success) {
      success = await updateSavedHomeNotes(session.user.id, houseId, notes)
    }
    
    return NextResponse.json({ success })
  } catch (error) {
    console.error('Error updating saved home:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
