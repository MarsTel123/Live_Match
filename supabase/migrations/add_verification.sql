-- Migration: Add Email/Phone Verification
-- Run this in your Supabase SQL Editor to add verification support

-- Add verification type enum
CREATE TYPE verification_type AS ENUM ('email', 'phone');

-- Add verification status columns to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN DEFAULT false;

-- Create verification codes table
CREATE TABLE IF NOT EXISTS verification_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  email TEXT,
  phone TEXT,
  code TEXT NOT NULL,
  verification_type verification_type NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Each user can only have one active code per type
  CONSTRAINT valid_contact CHECK (
    (verification_type = 'email' AND email IS NOT NULL) OR
    (verification_type = 'phone' AND phone IS NOT NULL)
  )
);

-- Create indexes for looking up codes
CREATE INDEX IF NOT EXISTS idx_verification_codes_email ON verification_codes(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_verification_codes_phone ON verification_codes(phone) WHERE phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_verification_codes_user ON verification_codes(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_verification_codes_expires ON verification_codes(expires_at);

-- Enable RLS on verification_codes table
ALTER TABLE verification_codes ENABLE ROW LEVEL SECURITY;

-- Allow service role full access to verification_codes
CREATE POLICY "Service role full access to verification_codes" ON verification_codes
  USING (auth.role() = 'service_role');

-- Optional: Create a function to automatically clean up expired codes
-- You can schedule this with pg_cron or call it periodically
CREATE OR REPLACE FUNCTION cleanup_expired_verification_codes()
RETURNS void AS $$
BEGIN
  DELETE FROM verification_codes 
  WHERE expires_at < NOW() OR used = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
