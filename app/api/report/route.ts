import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createReport } from '@/lib/db/safety'
import { blockUser } from '@/lib/db/safety'

// POST /api/report - Create a report
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { reportedId, reportedType, reason, details, alsoBlock } = body
    
    if (!reportedId || !reportedType || !reason) {
      return NextResponse.json(
        { error: 'Missing required fields: reportedId, reportedType, reason' },
        { status: 400 }
      )
    }
    
    if (!['user', 'house'].includes(reportedType)) {
      return NextResponse.json(
        { error: 'reportedType must be "user" or "house"' },
        { status: 400 }
      )
    }
    
    const report = await createReport(
      session.user.id,
      reportedId,
      reportedType,
      reason,
      details
    )
    
    if (!report) {
      return NextResponse.json({ error: 'Failed to create report' }, { status: 500 })
    }
    
    // Optionally block the user
    if (alsoBlock && reportedType === 'user') {
      await blockUser(session.user.id, reportedId)
    }
    
    return NextResponse.json({ report, blocked: alsoBlock }, { status: 201 })
  } catch (error) {
    console.error('Error creating report:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
