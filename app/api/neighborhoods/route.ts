import { NextRequest, NextResponse } from 'next/server'

// GET /api/neighborhoods?school=University+of+Michigan
// Finds neighborhoods near the given school using Google Geocoding API
export async function GET(request: NextRequest) {
  const school = request.nextUrl.searchParams.get('school')?.trim()

  if (!school || school.length < 2) {
    return NextResponse.json({ neighborhoods: [] })
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
  if (!apiKey) {
    return NextResponse.json({ neighborhoods: [] })
  }

  try {
    // Step 1: Forward geocode the school to get lat/lng
    const geocodeRes = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(school)}&key=${apiKey}`,
      { next: { revalidate: 86400 } } // cache 24 hours
    )
    const geocodeData = await geocodeRes.json()

    if (!geocodeData.results?.length) {
      return NextResponse.json({ neighborhoods: [] })
    }

    const { lat, lng } = geocodeData.results[0].geometry.location

    // Step 2: Sample points in a circle around the school and reverse geocode each
    // to discover neighborhood names
    const radiusKm = 4 // ~2.5 miles
    const points = generateCirclePoints(lat, lng, radiusKm, 8)
    // Also include the center point
    points.unshift({ lat, lng })

    // Reverse geocode all points in parallel
    const neighborhoodSets = await Promise.all(
      points.map(pt => reverseGeocodeForNeighborhoods(pt.lat, pt.lng, apiKey))
    )

    // Flatten, deduplicate, and sort
    const allNames = new Set<string>()
    for (const names of neighborhoodSets) {
      for (const name of names) {
        allNames.add(name)
      }
    }

    // Remove the school name itself or very generic names
    const schoolLower = school.toLowerCase()
    const neighborhoods = Array.from(allNames)
      .filter(n => {
        const lower = n.toLowerCase()
        // Filter out entries that are just the school name or too generic
        return !lower.includes('university') && 
               !lower.includes('college') &&
               !schoolLower.includes(lower) &&
               lower !== 'united states'
      })
      .sort()

    return NextResponse.json({ neighborhoods })
  } catch (error) {
    console.error('Error fetching neighborhoods:', error)
    return NextResponse.json({ neighborhoods: [] })
  }
}

// Reverse geocode a single point and extract neighborhood/sublocality names
async function reverseGeocodeForNeighborhoods(
  lat: number,
  lng: number,
  apiKey: string
): Promise<string[]> {
  try {
    const res = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&result_type=neighborhood|sublocality_level_1|sublocality&key=${apiKey}`,
      { next: { revalidate: 86400 } }
    )
    const data = await res.json()

    if (!data.results?.length) return []

    const names: string[] = []
    for (const result of data.results) {
      for (const component of result.address_components || []) {
        if (
          component.types.includes('neighborhood') ||
          component.types.includes('sublocality_level_1') ||
          component.types.includes('sublocality')
        ) {
          names.push(component.long_name)
        }
      }
    }
    return names
  } catch {
    return []
  }
}

// Generate evenly-spaced points in a circle around a center
function generateCirclePoints(
  centerLat: number,
  centerLng: number,
  radiusKm: number,
  count: number
): { lat: number; lng: number }[] {
  const points: { lat: number; lng: number }[] = []
  const earthRadiusKm = 6371

  for (let i = 0; i < count; i++) {
    const angle = (2 * Math.PI * i) / count
    const dLat = (radiusKm / earthRadiusKm) * (180 / Math.PI)
    const dLng =
      (radiusKm / (earthRadiusKm * Math.cos((centerLat * Math.PI) / 180))) *
      (180 / Math.PI)

    points.push({
      lat: centerLat + dLat * Math.cos(angle),
      lng: centerLng + dLng * Math.sin(angle),
    })
  }
  return points
}
