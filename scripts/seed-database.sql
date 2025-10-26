-- Baby Amalia - Development Seed Data
-- Purpose: Populate database with sample data for testing
-- WARNING: Only use in development environment!

-- =====================================================
-- SEED DATA CONFIGURATION
-- =====================================================

-- This script creates:
-- - 3 test users (Admin, Caregiver, Viewer)
-- - 2 baby profiles
-- - Sample tracking data for the last 7 days
-- - Photo gallery entries
-- - AI conversation history

-- =====================================================
-- USERS
-- =====================================================

-- User 1: Admin (password: Admin123!)
-- bcrypt hash for 'Admin123!' (use proper hashing in production)
INSERT INTO users (id, email, password_hash, first_name, last_name, created_at, updated_at)
VALUES
  ('admin-user-001', 'admin@babyamalia.com', '$2b$10$YourHashedPasswordHere', 'John', 'Doe', unixepoch(), unixepoch()),
  ('caregiver-user-002', 'caregiver@babyamalia.com', '$2b$10$YourHashedPasswordHere', 'Jane', 'Smith', unixepoch(), unixepoch()),
  ('viewer-user-003', 'viewer@babyamalia.com', '$2b$10$YourHashedPasswordHere', 'Bob', 'Johnson', unixepoch(), unixepoch());

-- =====================================================
-- BABIES
-- =====================================================

INSERT INTO babies (id, name, birth_date, gender, photo_url, created_by, created_at, updated_at)
VALUES
  ('baby-amalia-001', 'Amalia', '2025-01-15', 'female', 'https://example.com/photos/amalia.jpg', 'admin-user-001', unixepoch(), unixepoch()),
  ('baby-lucas-002', 'Lucas', '2025-03-10', 'male', 'https://example.com/photos/lucas.jpg', 'admin-user-001', unixepoch(), unixepoch());

-- =====================================================
-- FAMILY MEMBERS (Permissions)
-- =====================================================

-- Admin has full access to both babies
INSERT INTO family_members (id, user_id, baby_id, role, created_at, accepted_at)
VALUES
  ('family-001', 'admin-user-001', 'baby-amalia-001', 'admin', unixepoch(), unixepoch()),
  ('family-002', 'admin-user-001', 'baby-lucas-002', 'admin', unixepoch(), unixepoch());

-- Caregiver has access to Amalia
INSERT INTO family_members (id, user_id, baby_id, role, created_at, accepted_at)
VALUES
  ('family-003', 'caregiver-user-002', 'baby-amalia-001', 'caregiver', unixepoch(), unixepoch());

-- Viewer has read-only access to Lucas
INSERT INTO family_members (id, user_id, baby_id, role, created_at, accepted_at)
VALUES
  ('family-004', 'viewer-user-003', 'baby-lucas-002', 'viewer', unixepoch(), unixepoch());

-- Pending invitation (not accepted yet)
INSERT INTO family_members (id, user_id, baby_id, role, created_at, accepted_at)
VALUES
  ('family-005', 'viewer-user-003', 'baby-amalia-001', 'viewer', unixepoch(), NULL);

-- =====================================================
-- TRACKING DATA: Last 7 Days for Baby Amalia
-- =====================================================

-- Helper: Calculate timestamp for N days ago
-- unixepoch() - (N * 86400) = N days ago

-- BOTTLE FEEDING (3 times per day for last 7 days)
INSERT INTO tracking_bottles (id, baby_id, user_id, datetime, milk_type, quantity_ml, duration_min, temperature, regurgitation, notes, created_at)
VALUES
  -- Day 1 (today)
  ('bottle-001', 'baby-amalia-001', 'admin-user-001', unixepoch() - 7200, 'formula', 120, 15, 'warm', 0, 'Fed well', unixepoch()),
  ('bottle-002', 'baby-amalia-001', 'caregiver-user-002', unixepoch() - 21600, 'formula', 110, 12, 'warm', 0, NULL, unixepoch()),
  ('bottle-003', 'baby-amalia-001', 'admin-user-001', unixepoch() - 36000, 'breast', 100, 20, 'room', 1, 'Some regurgitation', unixepoch()),

  -- Day 2
  ('bottle-004', 'baby-amalia-001', 'admin-user-001', unixepoch() - 93600, 'formula', 115, 14, 'warm', 0, NULL, unixepoch()),
  ('bottle-005', 'baby-amalia-001', 'caregiver-user-002', unixepoch() - 108000, 'formula', 120, 15, 'warm', 0, NULL, unixepoch()),

  -- Day 3
  ('bottle-006', 'baby-amalia-001', 'admin-user-001', unixepoch() - 180000, 'mixed', 125, 16, 'warm', 0, 'Mixed feeding', unixepoch());

-- BREASTFEEDING (2 times per day)
INSERT INTO tracking_breastfeeding (id, baby_id, user_id, datetime, side, duration_min, quality, notes, created_at)
VALUES
  ('breast-001', 'baby-amalia-001', 'admin-user-001', unixepoch() - 10800, 'left', 15, 'good', NULL, unixepoch()),
  ('breast-002', 'baby-amalia-001', 'admin-user-001', unixepoch() - 32400, 'both', 20, 'good', 'Great session', unixepoch()),
  ('breast-003', 'baby-amalia-001', 'admin-user-001', unixepoch() - 97200, 'right', 12, 'medium', 'Baby was sleepy', unixepoch());

-- DIAPER CHANGES (6 times per day for last 3 days)
INSERT INTO tracking_diapers (id, baby_id, user_id, datetime, type, color, consistency, notes, created_at)
VALUES
  -- Today
  ('diaper-001', 'baby-amalia-001', 'admin-user-001', unixepoch() - 3600, 'wet', NULL, NULL, NULL, unixepoch()),
  ('diaper-002', 'baby-amalia-001', 'caregiver-user-002', unixepoch() - 10800, 'dirty', 'yellow', 'soft', 'Normal', unixepoch()),
  ('diaper-003', 'baby-amalia-001', 'admin-user-001', unixepoch() - 18000, 'mixed', 'yellow', 'soft', NULL, unixepoch()),

  -- Yesterday
  ('diaper-004', 'baby-amalia-001', 'admin-user-001', unixepoch() - 90000, 'wet', NULL, NULL, NULL, unixepoch()),
  ('diaper-005', 'baby-amalia-001', 'caregiver-user-002', unixepoch() - 97200, 'dirty', 'brown', 'soft', NULL, unixepoch()),

  -- Day before
  ('diaper-006', 'baby-amalia-001', 'admin-user-001', unixepoch() - 176400, 'mixed', 'green', 'liquid', 'Unusual color, monitor', unixepoch());

-- SLEEP TRACKING (4 naps + 1 night per day)
INSERT INTO tracking_sleep (id, baby_id, user_id, start_time, end_time, sleep_type, quality, location, notes, created_at)
VALUES
  -- Today
  ('sleep-001', 'baby-amalia-001', 'admin-user-001', unixepoch() - 28800, unixepoch() - 21600, 'night', 'good', 'crib', 'Slept through the night', unixepoch()),
  ('sleep-002', 'baby-amalia-001', 'caregiver-user-002', unixepoch() - 14400, unixepoch() - 10800, 'nap', 'medium', 'stroller', 'Short nap', unixepoch()),
  ('sleep-003', 'baby-amalia-001', 'admin-user-001', unixepoch() - 7200, NULL, 'nap', NULL, 'crib', 'Currently sleeping', unixepoch()),

  -- Yesterday
  ('sleep-004', 'baby-amalia-001', 'admin-user-001', unixepoch() - 115200, unixepoch() - 86400, 'night', 'good', 'crib', NULL, unixepoch()),
  ('sleep-005', 'baby-amalia-001', 'caregiver-user-002', unixepoch() - 100800, unixepoch() - 93600, 'nap', 'good', 'bed', NULL, unixepoch());

-- MEDICATIONS
INSERT INTO tracking_medications (id, baby_id, user_id, datetime, medication_name, dosage, reason, notes, created_at)
VALUES
  ('med-001', 'baby-amalia-001', 'admin-user-001', unixepoch() - 43200, 'Infant Tylenol', '2.5ml', 'fever', 'Temperature was 38.2C', unixepoch()),
  ('med-002', 'baby-amalia-001', 'admin-user-001', unixepoch() - 129600, 'Vitamin D', '1ml', 'daily supplement', 'Daily dose', unixepoch());

-- MEASUREMENTS
INSERT INTO tracking_measurements (id, baby_id, user_id, datetime, measurement_type, value, unit, percentile, notes, created_at)
VALUES
  -- Weight tracking (weekly)
  ('measure-001', 'baby-amalia-001', 'admin-user-001', unixepoch(), 'weight', 4.2, 'kg', 50, 'Doctor visit', unixepoch()),
  ('measure-002', 'baby-amalia-001', 'admin-user-001', unixepoch() - 604800, 'weight', 4.0, 'kg', 48, NULL, unixepoch()),

  -- Height tracking
  ('measure-003', 'baby-amalia-001', 'admin-user-001', unixepoch(), 'height', 55, 'cm', 52, 'Doctor visit', unixepoch()),

  -- Temperature (recent fever)
  ('measure-004', 'baby-amalia-001', 'admin-user-001', unixepoch() - 43200, 'temperature', 38.2, 'C', NULL, 'Fever detected', unixepoch()),
  ('measure-005', 'baby-amalia-001', 'admin-user-001', unixepoch() - 39600, 'temperature', 37.8, 'C', NULL, 'After medication', unixepoch()),
  ('measure-006', 'baby-amalia-001', 'admin-user-001', unixepoch() - 7200, 'temperature', 37.1, 'C', NULL, 'Back to normal', unixepoch());

-- MILESTONES
INSERT INTO tracking_milestones (id, baby_id, user_id, datetime, milestone_type, description, notes, created_at)
VALUES
  ('milestone-001', 'baby-amalia-001', 'admin-user-001', unixepoch() - 432000, 'social', 'First smile', 'What a beautiful moment!', unixepoch()),
  ('milestone-002', 'baby-amalia-001', 'admin-user-001', unixepoch() - 864000, 'motor', 'Holds head up', 'Strong neck control', unixepoch()),
  ('milestone-003', 'baby-amalia-001', 'admin-user-001', unixepoch() - 1296000, 'sensory', 'Follows objects with eyes', NULL, unixepoch());

-- =====================================================
-- PHOTOS
-- =====================================================

INSERT INTO photos (id, baby_id, user_id, url, thumbnail_url, caption, tags, datetime, created_at)
VALUES
  ('photo-001', 'baby-amalia-001', 'admin-user-001',
   'https://example.com/photos/amalia-smile.jpg',
   'https://example.com/photos/thumbs/amalia-smile.jpg',
   'First smile!', 'milestone,smile,happy', unixepoch() - 432000, unixepoch()),

  ('photo-002', 'baby-amalia-001', 'caregiver-user-002',
   'https://example.com/photos/amalia-sleeping.jpg',
   'https://example.com/photos/thumbs/amalia-sleeping.jpg',
   'Sleeping peacefully', 'sleep,peaceful', unixepoch() - 86400, unixepoch()),

  ('photo-003', 'baby-amalia-001', 'admin-user-001',
   'https://example.com/photos/amalia-bath.jpg',
   'https://example.com/photos/thumbs/amalia-bath.jpg',
   'Bath time fun!', 'bath,fun,happy', unixepoch() - 172800, unixepoch());

-- =====================================================
-- AI CONVERSATIONS
-- =====================================================

INSERT INTO ai_conversations (id, baby_id, user_id, question, answer, context_used, created_at)
VALUES
  ('ai-001', 'baby-amalia-001', 'admin-user-001',
   'Why is my baby fussy after feeding?',
   'Based on your tracking data, Amalia had some regurgitation after the last feeding. Fussiness could be due to gas or reflux. Try burping her more frequently during feeding and keeping her upright for 20-30 minutes after feeding.',
   '{"recentFeedings": 3, "regurgitation": true, "lastFeedingTime": "2 hours ago"}',
   unixepoch() - 7200),

  ('ai-002', 'baby-amalia-001', 'admin-user-001',
   'Is her weight gain normal?',
   'Amalia has gained 200g in the past week, which is excellent! For a baby at this age, typical weight gain is 150-200g per week. She is at the 50th percentile, indicating healthy, average growth.',
   '{"currentWeight": 4.2, "previousWeight": 4.0, "weeklyGain": 0.2, "percentile": 50}',
   unixepoch() - 172800),

  ('ai-003', 'baby-amalia-001', 'caregiver-user-002',
   'How many diapers should she have per day?',
   'Based on your tracking, Amalia has had 6 diaper changes today, which is within the normal range. Newborns typically need 6-8 diaper changes per day. You are doing great!',
   '{"dailyDiapers": 6, "wetDiapers": 3, "dirtyDiapers": 3}',
   unixepoch() - 259200);

-- =====================================================
-- TRACKING DATA FOR BABY LUCAS (Limited)
-- =====================================================

INSERT INTO tracking_bottles (id, baby_id, user_id, datetime, milk_type, quantity_ml, duration_min, temperature, regurgitation, notes, created_at)
VALUES
  ('bottle-lucas-001', 'baby-lucas-002', 'admin-user-001', unixepoch() - 7200, 'formula', 150, 18, 'warm', 0, NULL, unixepoch());

INSERT INTO tracking_diapers (id, baby_id, user_id, datetime, type, color, consistency, notes, created_at)
VALUES
  ('diaper-lucas-001', 'baby-lucas-002', 'admin-user-001', unixepoch() - 10800, 'wet', NULL, NULL, NULL, unixepoch());

INSERT INTO tracking_sleep (id, baby_id, user_id, start_time, end_time, sleep_type, quality, location, notes, created_at)
VALUES
  ('sleep-lucas-001', 'baby-lucas-002', 'admin-user-001', unixepoch() - 14400, unixepoch() - 7200, 'nap', 'good', 'crib', NULL, unixepoch());

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Uncomment these queries to verify seed data after import:

-- SELECT COUNT(*) as user_count FROM users;
-- SELECT COUNT(*) as baby_count FROM babies;
-- SELECT COUNT(*) as family_count FROM family_members;
-- SELECT COUNT(*) as bottle_count FROM tracking_bottles;
-- SELECT COUNT(*) as breast_count FROM tracking_breastfeeding;
-- SELECT COUNT(*) as diaper_count FROM tracking_diapers;
-- SELECT COUNT(*) as sleep_count FROM tracking_sleep;
-- SELECT COUNT(*) as medication_count FROM tracking_medications;
-- SELECT COUNT(*) as measurement_count FROM tracking_measurements;
-- SELECT COUNT(*) as milestone_count FROM tracking_milestones;
-- SELECT COUNT(*) as photo_count FROM photos;
-- SELECT COUNT(*) as ai_count FROM ai_conversations;

-- =====================================================
-- NOTES
-- =====================================================

-- 1. Password hashes are placeholders. Use bcrypt in production!
-- 2. Photo URLs are examples. Replace with real R2/S3 URLs.
-- 3. Timestamps use unixepoch() for SQLite compatibility.
-- 4. This data creates realistic patterns for testing:
--    - Multiple users with different roles
--    - Overlapping tracking data
--    - Recent + historical data
--    - Active sleep session (no end_time)
--    - Pending family invitation
--    - AI conversation context

-- To run this seed script:
-- npx wrangler d1 execute baby-amalia-db --local --file=scripts/seed-database.sql
