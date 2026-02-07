-- College Housing Platform Redesign Migration
-- Transforms LiveMatch from generic housing to college-specific off-campus rental platform

-- ============================================================
-- 1. NEW ENUM TYPES
-- ============================================================

CREATE TYPE student_type AS ENUM ('undergraduate', 'graduate', 'postdoc', 'other');
CREATE TYPE funding_source AS ENUM ('job', 'parents', 'savings', 'financial_aid', 'loans', 'other');
CREATE TYPE landlord_priority AS ENUM ('stability', 'quiet', 'maximize_rent');
CREATE TYPE landlord_dealbreaker AS ENUM ('parties', 'pets', 'occupancy_over_limit', 'smoking', 'short_term');
CREATE TYPE verification_requirement AS ENUM ('job_proof', 'guarantor', 'bank_statements', 'student_id');
CREATE TYPE match_stage AS ENUM ('interest_expressed', 'landlord_approved', 'call_scheduled', 'tour_completed', 'application_submitted', 'documents_signed', 'declined');
CREATE TYPE academic_term AS ENUM ('fall', 'winter', 'spring', 'summer');

-- ============================================================
-- 2. SCHOOLS TABLE
-- ============================================================

CREATE TABLE schools (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  full_name TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  default_neighborhoods TEXT[] DEFAULT '{}',
  academic_terms JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed UCLA and USC
INSERT INTO schools (name, full_name, city, state, latitude, longitude, default_neighborhoods, academic_terms) VALUES
(
  'UCLA',
  'University of California, Los Angeles',
  'Los Angeles',
  'CA',
  34.0689,
  -118.4452,
  ARRAY['Westwood', 'Brentwood', 'Santa Monica', 'West LA', 'Culver City', 'Mar Vista', 'Palms', 'Sawtelle'],
  '{
    "2026": {
      "fall": {"start": "2026-09-24", "end": "2026-12-11"},
      "winter": {"start": "2027-01-05", "end": "2027-03-19"},
      "spring": {"start": "2027-03-29", "end": "2027-06-11"},
      "summer": {"start": "2027-06-23", "end": "2027-09-10"}
    }
  }'::jsonb
),
(
  'USC',
  'University of Southern California',
  'Los Angeles',
  'CA',
  34.0224,
  -118.2851,
  ARRAY['University Park', 'Downtown LA', 'Exposition Park', 'Adams-Normandie', 'West Adams', 'Jefferson Park', 'Koreatown', 'Mid-City'],
  '{
    "2026": {
      "fall": {"start": "2026-08-24", "end": "2026-12-04"},
      "spring": {"start": "2027-01-11", "end": "2027-05-07"},
      "summer": {"start": "2027-05-19", "end": "2027-08-08"}
    }
  }'::jsonb
);

-- Index for schools
CREATE INDEX idx_schools_active ON schools(is_active);
CREATE INDEX idx_schools_name ON schools(name);

-- Trigger for schools updated_at
CREATE TRIGGER update_schools_updated_at
  BEFORE UPDATE ON schools
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS for schools
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active schools" ON schools
  FOR SELECT USING (is_active = true);

CREATE POLICY "Service role full access to schools" ON schools
  USING (auth.role() = 'service_role');

-- ============================================================
-- 3. ALTER USERS TABLE - Add college-specific columns
-- ============================================================

-- Student-specific fields
ALTER TABLE users ADD COLUMN school_id UUID REFERENCES schools(id);
ALTER TABLE users ADD COLUMN student_type student_type;
ALTER TABLE users ADD COLUMN graduation_year INTEGER;
ALTER TABLE users ADD COLUMN funding_sources funding_source[] DEFAULT '{}';
ALTER TABLE users ADD COLUMN academic_term_start DATE;
ALTER TABLE users ADD COLUMN academic_term_end DATE;
ALTER TABLE users ADD COLUMN lease_duration_months INTEGER;
ALTER TABLE users ADD COLUMN edu_email TEXT;
ALTER TABLE users ADD COLUMN edu_email_verified BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN student_id_verified BOOLEAN DEFAULT false;

-- Landlord-specific fields
ALTER TABLE users ADD COLUMN target_school_ids UUID[] DEFAULT '{}';
ALTER TABLE users ADD COLUMN preferred_student_types student_type[] DEFAULT '{}';
ALTER TABLE users ADD COLUMN verification_requirements verification_requirement[] DEFAULT '{}';
ALTER TABLE users ADD COLUMN landlord_priorities landlord_priority[] DEFAULT '{}';
ALTER TABLE users ADD COLUMN landlord_dealbreakers landlord_dealbreaker[] DEFAULT '{}';
ALTER TABLE users ADD COLUMN min_lease_months INTEGER;
ALTER TABLE users ADD COLUMN max_lease_months INTEGER;

-- Add indexes for new user columns
CREATE INDEX idx_users_school ON users(school_id);
CREATE INDEX idx_users_user_type ON users(user_type);
CREATE INDEX idx_users_student_type ON users(student_type);

-- ============================================================
-- 4. ALTER HOUSES TABLE - Add campus-aware columns
-- ============================================================

ALTER TABLE houses ADD COLUMN school_id UUID REFERENCES schools(id);
ALTER TABLE houses ADD COLUMN distance_to_campus NUMERIC(5, 2);
ALTER TABLE houses ADD COLUMN available_term academic_term;
ALTER TABLE houses ADD COLUMN available_year INTEGER;
ALTER TABLE houses ADD COLUMN min_lease_months INTEGER;
ALTER TABLE houses ADD COLUMN max_lease_months INTEGER;
ALTER TABLE houses ADD COLUMN student_types_accepted student_type[] DEFAULT '{}';
ALTER TABLE houses ADD COLUMN verification_required verification_requirement[] DEFAULT '{}';
ALTER TABLE houses ADD COLUMN landlord_dealbreakers landlord_dealbreaker[] DEFAULT '{}';
ALTER TABLE houses ADD COLUMN max_occupants INTEGER;

-- Add indexes for new house columns
CREATE INDEX idx_houses_school ON houses(school_id);
CREATE INDEX idx_houses_available_term ON houses(available_term, available_year);
CREATE INDEX idx_houses_distance ON houses(distance_to_campus);

-- ============================================================
-- 5. INTEREST MATCHES TABLE (Asymmetric matching funnel)
-- ============================================================

CREATE TABLE interest_matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  stage match_stage NOT NULL DEFAULT 'interest_expressed',
  student_swiped_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  landlord_responded_at TIMESTAMPTZ,
  call_scheduled_at TIMESTAMPTZ,
  call_notes TEXT,
  tour_completed_at TIMESTAMPTZ,
  tour_type TEXT, -- 'virtual', '3d', 'in_person'
  application_submitted_at TIMESTAMPTZ,
  documents_signed_at TIMESTAMPTZ,
  declined_reason TEXT,
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(student_id, house_id)
);

-- Indexes for interest_matches
CREATE INDEX idx_interest_matches_student ON interest_matches(student_id);
CREATE INDEX idx_interest_matches_landlord ON interest_matches(landlord_id);
CREATE INDEX idx_interest_matches_house ON interest_matches(house_id);
CREATE INDEX idx_interest_matches_stage ON interest_matches(stage);
CREATE INDEX idx_interest_matches_last_message ON interest_matches(last_message_at DESC NULLS LAST);

-- Trigger for interest_matches updated_at
CREATE TRIGGER update_interest_matches_updated_at
  BEFORE UPDATE ON interest_matches
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS for interest_matches
ALTER TABLE interest_matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own interest matches" ON interest_matches
  FOR SELECT USING (auth.uid()::text = student_id::text);

CREATE POLICY "Landlords can view interest matches for their properties" ON interest_matches
  FOR SELECT USING (auth.uid()::text = landlord_id::text);

CREATE POLICY "Students can create interest matches" ON interest_matches
  FOR INSERT WITH CHECK (auth.uid()::text = student_id::text);

CREATE POLICY "Landlords can update interest matches" ON interest_matches
  FOR UPDATE USING (auth.uid()::text = landlord_id::text OR auth.uid()::text = student_id::text);

CREATE POLICY "Service role full access to interest_matches" ON interest_matches
  USING (auth.role() = 'service_role');

-- ============================================================
-- 6. SWIPE LIMITS TABLE (Anti-spam)
-- ============================================================

CREATE TABLE swipe_limits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  swipe_count INTEGER DEFAULT 0,
  UNIQUE(user_id, date)
);

-- Index for swipe_limits
CREATE INDEX idx_swipe_limits_user_date ON swipe_limits(user_id, date);

-- RLS for swipe_limits
ALTER TABLE swipe_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own swipe limits" ON swipe_limits
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Service role full access to swipe_limits" ON swipe_limits
  USING (auth.role() = 'service_role');

-- ============================================================
-- 7. UPDATE MESSAGES TABLE - support interest_matches
-- ============================================================

-- Add interest_match_id column to messages (nullable, for backward compat)
ALTER TABLE messages ADD COLUMN interest_match_id UUID REFERENCES interest_matches(id) ON DELETE CASCADE;

-- Index for messages by interest_match
CREATE INDEX idx_messages_interest_match ON messages(interest_match_id);

-- Enable realtime for interest_matches
ALTER PUBLICATION supabase_realtime ADD TABLE interest_matches;
