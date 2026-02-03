import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { verifyCode, markUserVerified } from '@/lib/verification'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const body = await request.json()

    const { type, contact, code } = body as {
      type: 'email' | 'phone'
      contact: string
      code: string
    }

    if (!type || !contact || !code) {
      return NextResponse.json(
        { error: 'Type, contact, and code are required' },
        { status: 400 }
      )
    }

    if (type !== 'email' && type !== 'phone') {
      return NextResponse.json(
        { error: 'Type must be either "email" or "phone"' },
        { status: 400 }
      )
    }

    // Validate code format (6 digits)
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: 'Invalid code format. Must be 6 digits.' },
        { status: 400 }
      )
    }

    // Normalize the contact (strip phone formatting)
    const normalizedContact = type === 'phone' 
      ? contact.replace(/\D/g, '') 
      : contact.toLowerCase()

    // Verify the code
    const result = await verifyCode(type, normalizedContact, code)

    if (!result.success) {
      return NextResponse.json(
        { error: result.message },
        { status: 400 }
      )
    }

    // If user is logged in, update their verification status
    if (session?.user?.id) {
      await markUserVerified(session.user.id, type)
    }

    return NextResponse.json({
      success: true,
      message: result.message,
    })
  } catch (error) {
    console.error('Error verifying code:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
