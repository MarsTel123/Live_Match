-- Migration: Adaptive Recommendation Model
-- Adds tables to support per-user learned preference weights and swipe feature logging

-- ============================================================
-- 1. TENANT PREFERENCE WEIGHTS TABLE
-- Stores per-user learned feature weights that adapt with swipe behavior
-- ============================================================

CREATE TABLE tenant_preference_weights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weights JSONB NOT NULL DEFAULT '{}',
  swipe_count INTEGER NOT NULL DEFAULT 0,
  like_count INTEGER NOT NULL DEFAULT 0,
  pass_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id)
);

-- Indexes
CREATE INDEX idx_tenant_pref_weights_user ON tenant_preference_weights(user_id);

-- Trigger for updated_at
CREATE TRIGGER update_tenant_preference_weights_updated_at
  BEFORE UPDATE ON tenant_preference_weights
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS
ALTER TABLE tenant_preference_weights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own preference weights" ON tenant_preference_weights
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update own preference weights" ON tenant_preference_weights
  FOR UPDATE USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert own preference weights" ON tenant_preference_weights
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Service role full access to tenant_preference_weights" ON tenant_preference_weights
  USING (auth.role() = 'service_role');

-- ============================================================
-- 2. SWIPE FEATURE LOG TABLE
-- Stores feature snapshots at swipe time for accurate learning
-- (houses can change after the swipe, so we log features at the moment)
-- ============================================================

CREATE TABLE swipe_feature_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('like', 'pass')),
  features JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_swipe_feature_log_user ON swipe_feature_log(user_id);
CREATE INDEX idx_swipe_feature_log_house ON swipe_feature_log(house_id);
CREATE INDEX idx_swipe_feature_log_created ON swipe_feature_log(created_at DESC);

-- RLS
ALTER TABLE swipe_feature_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own swipe feature logs" ON swipe_feature_log
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert own swipe feature logs" ON swipe_feature_log
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Service role full access to swipe_feature_log" ON swipe_feature_log
  USING (auth.role() = 'service_role');
