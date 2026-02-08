-- Allow messages to be sent via interest_matches without requiring a legacy match_id
-- match_id was originally NOT NULL, but interest match messages only use interest_match_id

ALTER TABLE messages ALTER COLUMN match_id DROP NOT NULL;
