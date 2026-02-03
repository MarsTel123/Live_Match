import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getHouseById, updateHouse, deleteHouse } from '@/lib/db/houses'

// GET /api/houses/[id] - Get a specific house
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { id } = await params
    const house = await getHouseById(id)
    
    if (!house) {
      return NextResponse.json({ error: 'House not found' }, { status: 404 })
    }
    
    return NextResponse.json({ house })
  } catch (error) {
    console.error('Error fetching house:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/houses/[id] - Update a house
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { id } = await params
    
    // Verify ownership
    const existingHouse = await getHouseById(id)
    if (!existingHouse) {
      return NextResponse.json({ error: 'House not found' }, { status: 404 })
    }
    
    if (existingHouse.lister_id !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    
    const body = await request.json()
    const house = await updateHouse(id, body)
    
    if (!house) {
      return NextResponse.json({ error: 'Failed to update house' }, { status: 500 })
    }
    
    return NextResponse.json({ house })
  } catch (error) {
    console.error('Error updating house:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/houses/[id] - Delete a house
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { id } = await params
    
    // Verify ownership
    const existingHouse = await getHouseById(id)
    if (!existingHouse) {
      return NextResponse.json({ error: 'House not found' }, { status: 404 })
    }
    
    if (existingHouse.lister_id !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    
    const success = await deleteHouse(id)
    
    if (!success) {
      return NextResponse.json({ error: 'Failed to delete house' }, { status: 500 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting house:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
