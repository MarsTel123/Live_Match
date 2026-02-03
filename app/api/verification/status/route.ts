import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getUserVerificationStatus } from '@/lib/verification'

export async function GET() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const status = await getUserVerificationStatus(session.user.id)

    if (!status) {
      return NextResponse.json({
        emailVerified: false,
        phoneVerified: false,
      })
    }

    return NextResponse.json(status)
  } catch (error) {
    console.error('Error fetching verification status:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
