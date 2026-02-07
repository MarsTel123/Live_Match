import { NextRequest, NextResponse } from 'next/server'

interface HipolabsUniversity {
  name: string
  country: string
  'state-province': string | null
  domains: string[]
  web_pages: string[]
  alpha_two_code: string
}

// GET /api/schools/search?q=<query> - Search universities by name
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim()

  if (!query || query.length < 2) {
    return NextResponse.json({ results: [] })
  }

  try {
    const res = await fetch(
      `http://universities.hipolabs.com/search?country=United+States&name=${encodeURIComponent(query)}`,
      { next: { revalidate: 3600 } } // cache for 1 hour
    )

    if (!res.ok) {
      throw new Error(`Hipolabs API responded with ${res.status}`)
    }

    const data: HipolabsUniversity[] = await res.json()

    // Deduplicate by name (API sometimes returns duplicates) and limit to 8 results
    const seen = new Set<string>()
    const results = data
      .filter((uni) => {
        const key = uni.name.toLowerCase()
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, 8)
      .map((uni) => ({
        name: uni.name,
        state: uni['state-province'] || '',
        domain: uni.domains?.[0] || '',
        webPage: uni.web_pages?.[0] || '',
      }))

    return NextResponse.json({ results })
  } catch (error) {
    console.error('Error searching universities:', error)
    return NextResponse.json({ results: [] })
  }
}
