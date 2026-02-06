-- LiveMatch Database Schema
-- Run this in your Supabase SQL Editor to set up the database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom enum types
CREATE TYPE looking_for AS ENUM ('house', 'roommate', 'both');
CREATE TYPE cleanliness AS ENUM ('very_clean', 'clean', 'moderate', 'relaxed');
CREATE TYPE sleep_schedule AS ENUM ('early_bird', 'night_owl', 'flexible');
CREATE TYPE guest_frequency AS ENUM ('often', 'sometimes', 'rarely', 'never');
CREATE TYPE pet_preference AS ENUM ('have_pets', 'love_pets', 'no_pets');
CREATE TYPE smoking_preference AS ENUM ('smoker', 'outside_only', 'non_smoker');
CREATE TYPE work_from_home AS ENUM ('always', 'sometimes', 'never');
CREATE TYPE noise_level AS ENUM ('quiet', 'moderate', 'lively');
CREATE TYPE property_type AS ENUM ('apartment', 'house', 'condo', 'townhouse', 'studio');
CREATE TYPE cooling_type AS ENUM ('central', 'window', 'none');
CREATE TYPE heating_type AS ENUM ('central', 'radiator', 'none');
CREATE TYPE laundry_type AS ENUM ('in_unit', 'in_building', 'nearby', 'none');
CREATE TYPE utilities_type AS ENUM ('included', 'partial', 'not_included');
CREATE TYPE swipe_action_type AS ENUM ('like', 'pass');
CREATE TYPE target_type AS ENUM ('house', 'roommate');
CREATE TYPE reported_type AS ENUM ('user', 'house');
CREATE TYPE hoa_frequency AS ENUM ('monthly', 'yearly');
CREATE TYPE verification_type AS ENUM ('email', 'phone');
CREATE TYPE user_type AS ENUM ('landlord', 'tenant');
CREATE TYPE lease_status AS ENUM ('draft', 'pending_signature', 'signed', 'active', 'expired');
CREATE TYPE residence_type AS ENUM ('apartment', 'house', 'condo', 'other');
CREATE TYPE late_fee_type AS ENUM ('fixed', 'interest');
CREATE TYPE late_fee_per AS ENUM ('occurrence', 'day');
CREATE TYPE subletting_policy AS ENUM ('not_allowed', 'with_consent');
CREATE TYPE flood_area_status AS ENUM ('no_knowledge', 'aware');
CREATE TYPE meth_fentanyl_status AS ENUM ('contaminated_decontaminating', 'contaminated_safe', 'no_knowledge');
CREATE TYPE water_billing AS ENUM ('included', 'separately_charged');

-- Verification codes table
CREATE TABLE verification_codes (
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

-- Index for looking up codes
CREATE INDEX idx_verification_codes_email ON verification_codes(email) WHERE email IS NOT NULL;
CREATE INDEX idx_verification_codes_phone ON verification_codes(phone) WHERE phone IS NOT NULL;
CREATE INDEX idx_verification_codes_user ON verification_codes(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_verification_codes_expires ON verification_codes(expires_at);

-- Clean up expired codes automatically (run this periodically or use pg_cron)
-- DELETE FROM verification_codes WHERE expires_at < NOW();

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT, -- For email/password auth (nullable for OAuth users)
  phone TEXT,
  name TEXT NOT NULL,
  age INTEGER CHECK (age >= 18 AND age <= 120),
  bio TEXT,
  photos TEXT[] DEFAULT '{}',
  
  -- User type
  user_type user_type DEFAULT 'tenant',
  
  -- Landlord-specific fields
  property_address TEXT, -- For landlords: address of property for rent
  
  -- Preferences (for tenants)
  looking_for looking_for DEFAULT 'both',
  budget_min INTEGER DEFAULT 0,
  budget_max INTEGER DEFAULT 10000,
  location_radius INTEGER DEFAULT 25,
  move_in_date DATE,
  must_haves TEXT[] DEFAULT '{}',
  nice_to_haves TEXT[] DEFAULT '{}',
  preferred_neighborhoods TEXT[] DEFAULT '{}',
  
  -- Lifestyle
  cleanliness cleanliness,
  sleep_schedule sleep_schedule,
  guests guest_frequency,
  pets pet_preference,
  smoking smoking_preference,
  work_from_home work_from_home,
  noise_level noise_level,
  occupation TEXT,
  
  -- Status
  onboarding_complete BOOLEAN DEFAULT false,
  email_verified BOOLEAN DEFAULT false,
  phone_verified BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Houses table (matching app/types/index.ts House interface)
CREATE TABLE houses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  photos TEXT[] DEFAULT '{}',
  
  -- Address & Location
  formatted_address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  zip_code TEXT NOT NULL,
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  
  -- Property Details
  property_type property_type NOT NULL,
  bedrooms INTEGER NOT NULL,
  bathrooms NUMERIC(3, 1) NOT NULL,
  square_footage INTEGER,
  year_built INTEGER,
  lot_size INTEGER, -- in sqft
  subdivision TEXT,
  
  -- Features
  pool BOOLEAN DEFAULT false,
  garage BOOLEAN DEFAULT false,
  garage_spaces INTEGER,
  cooling_type cooling_type,
  heating_type heating_type,
  pet_friendly BOOLEAN DEFAULT false,
  parking BOOLEAN DEFAULT false,
  laundry laundry_type DEFAULT 'none',
  furnished BOOLEAN DEFAULT false,
  
  -- Pricing
  rent INTEGER NOT NULL,
  deposit INTEGER,
  utilities utilities_type DEFAULT 'not_included',
  hoa_fee INTEGER,
  hoa_frequency hoa_frequency,
  
  -- Listing Info
  available_date DATE NOT NULL,
  description TEXT,
  lister_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lister_name TEXT,
  lister_email TEXT,
  lister_phone TEXT,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Lease contracts table (for landlords)
CREATE TABLE lease_contracts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status lease_status DEFAULT 'draft',
  
  -- Section 1: Parties
  landlord_name TEXT NOT NULL,
  landlord_mailing_address TEXT NOT NULL,
  tenant_names TEXT[] DEFAULT '{}',
  additional_occupants TEXT[] DEFAULT '{}',
  
  -- Section 2: Property Details
  property_address TEXT NOT NULL,
  residence_type residence_type NOT NULL,
  residence_type_other TEXT,
  bedrooms INTEGER NOT NULL,
  bathrooms NUMERIC(3, 1) NOT NULL,
  
  -- Section 3: Lease Term
  lease_start_date DATE NOT NULL,
  lease_end_date DATE NOT NULL,
  
  -- Section 4: Rent
  monthly_rent INTEGER NOT NULL,
  rent_due_day INTEGER NOT NULL CHECK (rent_due_day >= 1 AND rent_due_day <= 31),
  
  -- Section 5: Security Deposit
  has_security_deposit BOOLEAN DEFAULT false,
  security_deposit_amount INTEGER,
  deposit_return_days INTEGER,
  
  -- Section 6: Late Fee
  has_late_fee BOOLEAN DEFAULT false,
  late_fee_type late_fee_type,
  late_fee_fixed_amount INTEGER,
  late_fee_fixed_per late_fee_per,
  late_fee_interest_rate NUMERIC(5, 2),
  
  -- Section 7: NSF Fee
  has_nsf_fee BOOLEAN DEFAULT false,
  nsf_fee_amount INTEGER,
  
  -- Section 8: Early Move-in
  allow_early_move_in BOOLEAN DEFAULT false,
  early_move_in_date DATE,
  early_move_in_prorated INTEGER,
  
  -- Section 9: Pre-payment
  requires_pre_payment BOOLEAN DEFAULT false,
  pre_payment_amount INTEGER,
  pre_payment_start_date DATE,
  pre_payment_end_date DATE,
  
  -- Section 10: Payment Methods
  payment_methods TEXT[] DEFAULT '{}',
  paypal_email TEXT,
  venmo_username TEXT,
  zelle_contact TEXT,
  other_payment_method TEXT,
  
  -- Section 11: Pets
  pets_allowed BOOLEAN DEFAULT false,
  pet_count INTEGER,
  pet_types TEXT,
  pet_max_weight INTEGER,
  pet_deposit INTEGER,
  pet_deposit_refundable BOOLEAN,
  
  -- Section 12: Smoking
  smoking_allowed BOOLEAN DEFAULT false,
  
  -- Section 13: Parking
  parking_provided BOOLEAN DEFAULT false,
  parking_spaces INTEGER,
  parking_fee INTEGER,
  parking_fee_description TEXT,
  
  -- Section 14: Furniture
  is_furnished BOOLEAN DEFAULT false,
  furnished_areas TEXT[] DEFAULT '{}',
  furnished_areas_other TEXT,
  
  -- Section 15: Appliances
  has_appliances BOOLEAN DEFAULT false,
  appliances TEXT[] DEFAULT '{}',
  appliances_other TEXT,
  
  -- Section 16: Utilities & Services
  landlord_covers_utilities BOOLEAN DEFAULT false,
  covered_utilities TEXT[] DEFAULT '{}',
  covered_utilities_other TEXT,
  
  -- Section 17: Renters Insurance
  requires_renters_insurance BOOLEAN DEFAULT false,
  min_coverage_amount INTEGER,
  
  -- Section 18: Move-in Inspection
  requires_move_in_inspection BOOLEAN DEFAULT false,
  
  -- Section 19: Subletting
  subletting_policy subletting_policy DEFAULT 'not_allowed',
  
  -- Section 20: Notice Addresses
  landlord_notice_address TEXT,
  use_landlord_address_for_notice BOOLEAN DEFAULT true,
  tenant_notice_address TEXT,
  use_property_address_for_tenant_notice BOOLEAN DEFAULT true,
  
  -- Section 21: Additional Terms
  additional_terms TEXT,
  
  -- Section 22: Disclosures
  provides_lead_paint_disclosure BOOLEAN DEFAULT false,
  provides_epa_pamphlet BOOLEAN DEFAULT false,
  provides_move_in_checklist BOOLEAN DEFAULT false,
  additional_disclosures TEXT[] DEFAULT '{}',
  
  -- California-specific Disclosures
  ab1482_exempt BOOLEAN DEFAULT false,
  bed_bug_acknowledgment BOOLEAN DEFAULT false,
  smoke_co_detectors_battery_operated BOOLEAN DEFAULT false,
  prop65_applicable BOOLEAN DEFAULT false,
  prop65_description TEXT,
  has_demolition_permit BOOLEAN DEFAULT false,
  demolition_permit_description TEXT,
  has_death_in_property BOOLEAN DEFAULT false,
  death_description TEXT,
  flood_area_status flood_area_status DEFAULT 'no_knowledge',
  flood_area_reason TEXT,
  built_before_1978 BOOLEAN DEFAULT false,
  previously_treated_for_mold BOOLEAN DEFAULT false,
  near_ordnance_location BOOLEAN DEFAULT false,
  ordnance_description TEXT,
  uses_pest_control BOOLEAN DEFAULT false,
  pest_control_description TEXT,
  has_shared_metered_utilities BOOLEAN DEFAULT false,
  shared_utilities_billing_description TEXT,
  meth_fentanyl_status meth_fentanyl_status DEFAULT 'no_knowledge',
  water_billing water_billing DEFAULT 'included',
  
  -- Signature Info
  landlord_signature_date DATE,
  tenant_signature_dates JSONB DEFAULT '[]',
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for lease contracts
CREATE INDEX idx_lease_contracts_landlord ON lease_contracts(landlord_id);
CREATE INDEX idx_lease_contracts_status ON lease_contracts(status);

-- Trigger for lease_contracts updated_at
CREATE TRIGGER update_lease_contracts_updated_at
  BEFORE UPDATE ON lease_contracts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Swipe actions table
CREATE TABLE swipe_actions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  swiper_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id UUID NOT NULL,
  target_type target_type NOT NULL,
  action swipe_action_type NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Prevent duplicate swipes
  UNIQUE(swiper_id, target_id, target_type)
);

-- Saved homes table
CREATE TABLE saved_homes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ DEFAULT NOW(),
  contacted BOOLEAN DEFAULT false,
  notes TEXT,
  
  -- Prevent duplicate saves
  UNIQUE(user_id, house_id)
);

-- Matches table (mutual likes between roommates)
CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user1_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user2_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ,
  
  -- Ensure user1_id < user2_id to prevent duplicates
  CHECK (user1_id < user2_id),
  UNIQUE(user1_id, user2_id)
);

-- Messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  read BOOLEAN DEFAULT false
);

-- Reports table
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reported_id UUID NOT NULL,
  reported_type reported_type NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved BOOLEAN DEFAULT false
);

-- Blocked users table
CREATE TABLE blocked_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  blocker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Prevent duplicate blocks
  UNIQUE(blocker_id, blocked_id)
);

-- Create indexes for better query performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_looking_for ON users(looking_for);
CREATE INDEX idx_users_onboarding ON users(onboarding_complete);

CREATE INDEX idx_houses_lister ON houses(lister_id);
CREATE INDEX idx_houses_active ON houses(is_active);
CREATE INDEX idx_houses_rent ON houses(rent);
CREATE INDEX idx_houses_city ON houses(city);
CREATE INDEX idx_houses_state ON houses(state);
CREATE INDEX idx_houses_zip ON houses(zip_code);
CREATE INDEX idx_houses_bedrooms ON houses(bedrooms);
CREATE INDEX idx_houses_property_type ON houses(property_type);

CREATE INDEX idx_swipe_actions_swiper ON swipe_actions(swiper_id);
CREATE INDEX idx_swipe_actions_target ON swipe_actions(target_id, target_type);

CREATE INDEX idx_saved_homes_user ON saved_homes(user_id);
CREATE INDEX idx_saved_homes_house ON saved_homes(house_id);

CREATE INDEX idx_matches_user1 ON matches(user1_id);
CREATE INDEX idx_matches_user2 ON matches(user2_id);
CREATE INDEX idx_matches_last_message ON matches(last_message_at DESC NULLS LAST);

CREATE INDEX idx_messages_match ON messages(match_id);
CREATE INDEX idx_messages_created ON messages(created_at);

CREATE INDEX idx_blocked_blocker ON blocked_users(blocker_id);
CREATE INDEX idx_blocked_blocked ON blocked_users(blocked_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_houses_updated_at
  BEFORE UPDATE ON houses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE swipe_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_homes ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_users ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view other users" ON users
  FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid()::text = id::text);

CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid()::text = id::text);

-- For service role / server-side operations, create permissive policies
CREATE POLICY "Service role full access to users" ON users
  USING (auth.role() = 'service_role');

-- Houses policies
CREATE POLICY "Anyone can view active houses" ON houses
  FOR SELECT USING (is_active = true);

CREATE POLICY "Users can create houses" ON houses
  FOR INSERT WITH CHECK (auth.uid()::text = lister_id::text);

CREATE POLICY "Users can update own houses" ON houses
  FOR UPDATE USING (auth.uid()::text = lister_id::text);

CREATE POLICY "Users can delete own houses" ON houses
  FOR DELETE USING (auth.uid()::text = lister_id::text);

CREATE POLICY "Service role full access to houses" ON houses
  USING (auth.role() = 'service_role');

-- Swipe actions policies
CREATE POLICY "Users can view own swipes" ON swipe_actions
  FOR SELECT USING (auth.uid()::text = swiper_id::text);

CREATE POLICY "Users can create own swipes" ON swipe_actions
  FOR INSERT WITH CHECK (auth.uid()::text = swiper_id::text);

CREATE POLICY "Service role full access to swipe_actions" ON swipe_actions
  USING (auth.role() = 'service_role');

-- Saved homes policies
CREATE POLICY "Users can view own saved homes" ON saved_homes
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can manage own saved homes" ON saved_homes
  FOR ALL USING (auth.uid()::text = user_id::text);

CREATE POLICY "Service role full access to saved_homes" ON saved_homes
  USING (auth.role() = 'service_role');

-- Matches policies
CREATE POLICY "Users can view own matches" ON matches
  FOR SELECT USING (
    auth.uid()::text = user1_id::text OR 
    auth.uid()::text = user2_id::text
  );

CREATE POLICY "Service role full access to matches" ON matches
  USING (auth.role() = 'service_role');

-- Messages policies
CREATE POLICY "Users can view messages in their matches" ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM matches 
      WHERE matches.id = messages.match_id 
      AND (matches.user1_id::text = auth.uid()::text OR matches.user2_id::text = auth.uid()::text)
    )
  );

CREATE POLICY "Users can send messages in their matches" ON messages
  FOR INSERT WITH CHECK (
    auth.uid()::text = sender_id::text AND
    EXISTS (
      SELECT 1 FROM matches 
      WHERE matches.id = match_id 
      AND (matches.user1_id::text = auth.uid()::text OR matches.user2_id::text = auth.uid()::text)
    )
  );

CREATE POLICY "Service role full access to messages" ON messages
  USING (auth.role() = 'service_role');

-- Reports policies
CREATE POLICY "Users can create reports" ON reports
  FOR INSERT WITH CHECK (auth.uid()::text = reporter_id::text);

CREATE POLICY "Users can view own reports" ON reports
  FOR SELECT USING (auth.uid()::text = reporter_id::text);

CREATE POLICY "Service role full access to reports" ON reports
  USING (auth.role() = 'service_role');

-- Blocked users policies
CREATE POLICY "Users can manage own blocks" ON blocked_users
  FOR ALL USING (auth.uid()::text = blocker_id::text);

CREATE POLICY "Service role full access to blocked_users" ON blocked_users
  USING (auth.role() = 'service_role');

-- Function to check for mutual match
CREATE OR REPLACE FUNCTION check_mutual_match(swiper UUID, target UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM swipe_actions
    WHERE swiper_id = target
    AND target_id = swiper
    AND target_type = 'roommate'
    AND action = 'like'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verification codes policies
ALTER TABLE verification_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to verification_codes" ON verification_codes
  USING (auth.role() = 'service_role');

-- Enable realtime for messages (for live chat)
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
