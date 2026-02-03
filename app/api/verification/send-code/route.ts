import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import {
  createVerificationCode,
  sendVerificationEmail,
  sendVerificationSMS,
} from '@/lib/verification'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const body = await request.json()

    const { type, contact } = body as { type: 'email' | 'phone'; contact: string }

    if (!type || !contact) {
      return NextResponse.json(
        { error: 'Type and contact are required' },
        { status: 400 }
      )
    }

    if (type !== 'email' && type !== 'phone') {
      return NextResponse.json(
        { error: 'Type must be either "email" or "phone"' },
        { status: 400 }
      )
    }

    // Validate email format
    if (type === 'email' && !contact.includes('@')) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 }
      )
    }

    // Validate phone format (10 digits)
    if (type === 'phone') {
      const digits = contact.replace(/\D/g, '')
      if (digits.length !== 10) {
        return NextResponse.json(
          { error: 'Invalid phone number. Must be 10 digits.' },
          { status: 400 }
        )
      }
    }

    // Normalize the contact (strip phone formatting)
    const normalizedContact = type === 'phone' 
      ? contact.replace(/\D/g, '') 
      : contact.toLowerCase()

    // Create verification code
    const result = await createVerificationCode(
      type,
      normalizedContact,
      session?.user?.id
    )

    if (!result) {
      return NextResponse.json(
        { error: 'Failed to create verification code' },
        { status: 500 }
      )
    }

    // Send the code
    let sent = false
    if (type === 'email') {
      sent = await sendVerificationEmail(normalizedContact, result.code)
    } else {
      sent = await sendVerificationSMS(normalizedContact, result.code)
    }

    if (!sent) {
      return NextResponse.json(
        { error: `Failed to send verification ${type === 'email' ? 'email' : 'SMS'}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: `Verification code sent to your ${type}`,
      expiresAt: result.expiresAt,
    })
  } catch (error) {
    console.error('Error sending verification code:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
