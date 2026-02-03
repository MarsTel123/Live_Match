import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getAvailableHouses, createHouse } from '@/lib/db/houses'

// GET /api/houses - Get available houses for swiping
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const searchParams = request.nextUrl.searchParams
    const budgetMin = searchParams.get('budgetMin')
    const budgetMax = searchParams.get('budgetMax')
    const neighborhoods = searchParams.get('neighborhoods')
    const beds = searchParams.get('beds')
    const petFriendly = searchParams.get('petFriendly')
    const limit = searchParams.get('limit')
    
    const filters = {
      budgetMin: budgetMin ? parseInt(budgetMin) : undefined,
      budgetMax: budgetMax ? parseInt(budgetMax) : undefined,
      neighborhoods: neighborhoods ? neighborhoods.split(',') : undefined,
      beds: beds ? parseInt(beds) : undefined,
      petFriendly: petFriendly ? petFriendly === 'true' : undefined,
    }
    
    const houses = await getAvailableHouses(
      session.user.id,
      filters,
      limit ? parseInt(limit) : 20
    )
    
    return NextResponse.json({ houses })
  } catch (error) {
    console.error('Error fetching houses:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/houses - Create a new house listing
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    
    const house = await createHouse({
      ...body,
      lister_id: session.user.id,
      lister_name: session.user.name || null,
      lister_email: session.user.email || null,
    })
    
    if (!house) {
      return NextResponse.json({ error: 'Failed to create house' }, { status: 500 })
    }
    
    return NextResponse.json({ house }, { status: 201 })
  } catch (error) {
    console.error('Error creating house:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
