import { createClient } from '@supabase/supabase-js'

// Create Supabase client for verification operations
function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase environment variables')
  }
  
  return createClient(supabaseUrl, supabaseKey)
}

// Generate a 6-digit verification code
export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// Code expires in 10 minutes
const CODE_EXPIRY_MINUTES = 10

export interface SendCodeResult {
  success: boolean
  message: string
  expiresAt?: Date
}

export interface VerifyCodeResult {
  success: boolean
  message: string
}

// Store verification code in database
export async function createVerificationCode(
  type: 'email' | 'phone',
  contact: string,
  userId?: string
): Promise<{ code: string; expiresAt: Date } | null> {
  const supabase = getSupabaseClient()
  const code = generateVerificationCode()
  const expiresAt = new Date(Date.now() + CODE_EXPIRY_MINUTES * 60 * 1000)

  // First, invalidate any existing unused codes for this contact
  await supabase
    .from('verification_codes')
    .update({ used: true })
    .eq(type, contact)
    .eq('verification_type', type)
    .eq('used', false)

  // Create new verification code
  const insertData: Record<string, unknown> = {
    code,
    verification_type: type,
    expires_at: expiresAt.toISOString(),
    [type]: contact,
  }

  if (userId) {
    insertData.user_id = userId
  }

  const { error } = await supabase
    .from('verification_codes')
    .insert(insertData)

  if (error) {
    console.error('Error creating verification code:', error)
    return null
  }

  return { code, expiresAt }
}

// Verify a code
export async function verifyCode(
  type: 'email' | 'phone',
  contact: string,
  code: string
): Promise<VerifyCodeResult> {
  const supabase = getSupabaseClient()

  // Find matching code
  const { data: verificationCode, error } = await supabase
    .from('verification_codes')
    .select('*')
    .eq(type, contact)
    .eq('verification_type', type)
    .eq('code', code)
    .eq('used', false)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error || !verificationCode) {
    return {
      success: false,
      message: 'Invalid or expired verification code. Please request a new one.',
    }
  }

  // Mark code as used
  await supabase
    .from('verification_codes')
    .update({ used: true })
    .eq('id', verificationCode.id)

  return {
    success: true,
    message: 'Verification successful!',
  }
}

// Send verification email using Resend
export async function sendVerificationEmail(
  email: string,
  code: string
): Promise<boolean> {
  const resendApiKey = process.env.RESEND_API_KEY

  if (!resendApiKey) {
    console.log('RESEND_API_KEY not configured. Verification code:', code)
    // Return true in development so the flow continues
    return true
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || 'LiveMatch <noreply@livematch.app>',
        to: email,
        subject: 'Verify your LiveMatch account',
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; padding: 40px 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #a855f7; margin: 0; font-size: 28px;">LiveMatch</h1>
            </div>
            <div style="background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%); border-radius: 16px; padding: 32px; text-align: center;">
              <h2 style="color: #e2e8f0; margin: 0 0 16px; font-size: 22px;">Verify your email</h2>
              <p style="color: #94a3b8; margin: 0 0 24px; font-size: 16px;">
                Enter this code to verify your email address:
              </p>
              <div style="background: #0f0d1a; border-radius: 12px; padding: 20px; margin: 0 0 24px;">
                <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #a855f7;">
                  ${code}
                </span>
              </div>
              <p style="color: #64748b; margin: 0; font-size: 14px;">
                This code expires in ${CODE_EXPIRY_MINUTES} minutes.
              </p>
            </div>
            <p style="color: #64748b; font-size: 12px; text-align: center; margin-top: 24px;">
              If you didn't request this code, you can safely ignore this email.
            </p>
          </div>
        `,
      }),
    })

    return response.ok
  } catch (error) {
    console.error('Error sending verification email:', error)
    return false
  }
}

// Send verification SMS using Twilio
export async function sendVerificationSMS(
  phone: string,
  code: string
): Promise<boolean> {
  const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID
  const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN
  const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER

  if (!twilioAccountSid || !twilioAuthToken || !twilioPhoneNumber) {
    console.log('Twilio not configured. Verification code for', phone, ':', code)
    // Return true in development so the flow continues
    return true
  }

  // Format phone number (ensure it starts with +1 for US)
  const formattedPhone = phone.startsWith('+') ? phone : `+1${phone.replace(/\D/g, '')}`

  try {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${Buffer.from(`${twilioAccountSid}:${twilioAuthToken}`).toString('base64')}`,
        },
        body: new URLSearchParams({
          From: twilioPhoneNumber,
          To: formattedPhone,
          Body: `Your LiveMatch verification code is: ${code}. It expires in ${CODE_EXPIRY_MINUTES} minutes.`,
        }),
      }
    )

    return response.ok
  } catch (error) {
    console.error('Error sending verification SMS:', error)
    return false
  }
}

// Update user verification status
export async function markUserVerified(
  userId: string,
  type: 'email' | 'phone' | 'edu_email'
): Promise<boolean> {
  const supabase = getSupabaseClient()

  const fieldMap: Record<string, string> = {
    email: 'email_verified',
    phone: 'phone_verified',
    edu_email: 'edu_email_verified',
  }
  const updateField = fieldMap[type]

  const { error } = await supabase
    .from('users')
    .update({ [updateField]: true })
    .eq('id', userId)

  if (error) {
    console.error('Error updating user verification status:', error)
    return false
  }

  return true
}

// Check if user is verified
export async function getUserVerificationStatus(userId: string): Promise<{
  emailVerified: boolean
  phoneVerified: boolean
  eduEmailVerified: boolean
} | null> {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('users')
    .select('email_verified, phone_verified, edu_email_verified')
    .eq('id', userId)
    .single()

  if (error) {
    console.error('Error fetching verification status:', error)
    return null
  }

  return {
    emailVerified: data?.email_verified ?? false,
    phoneVerified: data?.phone_verified ?? false,
    eduEmailVerified: data?.edu_email_verified ?? false,
  }
}

// Get swipe limit for a user based on verification level
export function getSwipeLimitForUser(verification: {
  phoneVerified: boolean
  eduEmailVerified: boolean
}): number {
  if (verification.eduEmailVerified && verification.phoneVerified) return 50
  if (verification.phoneVerified) return 20
  return 10
}
