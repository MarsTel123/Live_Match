import { NextResponse } from 'next/server'
import { getActiveSchools } from '@/lib/db/schools'

// GET /api/schools - Get all active schools
export async function GET() {
  try {
    const schools = await getActiveSchools()
    return NextResponse.json({ schools })
  } catch (error) {
    console.error('Error fetching schools:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
