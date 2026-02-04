import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getAvailableHouses, createHouse } from '@/lib/db/houses'
import { filterByRadius } from '@/lib/geo'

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
    
    // Location filtering params
    const lat = searchParams.get('lat')
    const lng = searchParams.get('lng')
    const radius = searchParams.get('radius')
    
    const filters = {
      budgetMin: budgetMin ? parseInt(budgetMin) : undefined,
      budgetMax: budgetMax ? parseInt(budgetMax) : undefined,
      neighborhoods: neighborhoods ? neighborhoods.split(',') : undefined,
      beds: beds ? parseInt(beds) : undefined,
      petFriendly: petFriendly ? petFriendly === 'true' : undefined,
    }
    
    // Fetch more houses if location filtering is active
    // since we'll filter them down by distance
    const fetchLimit = (lat && lng && radius) 
      ? Math.max(100, (limit ? parseInt(limit) : 20) * 3) 
      : (limit ? parseInt(limit) : 20)
    
    let houses = await getAvailableHouses(
      session.user.id,
      filters,
      fetchLimit
    )
    
    // Apply location-based filtering if coordinates provided
    if (lat && lng && radius) {
      const centerLat = parseFloat(lat)
      const centerLng = parseFloat(lng)
      const radiusMiles = parseFloat(radius)
      
      if (!isNaN(centerLat) && !isNaN(centerLng) && !isNaN(radiusMiles)) {
        // Filter and sort by distance
        const housesWithDistance = filterByRadius(
          houses.map(h => ({
            ...h,
            latitude: h.latitude,
            longitude: h.longitude,
          })),
          centerLat,
          centerLng,
          radiusMiles
        )
        
        // Apply limit after filtering
        houses = housesWithDistance.slice(0, limit ? parseInt(limit) : 20)
      }
    }
    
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
