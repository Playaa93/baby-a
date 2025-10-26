-- Baby Amalia D1 Database Indexes
-- Migration: 0002_indexes
-- Created: 2025-10-26
-- Description: Performance indexes for query optimization

-- =====================================================
-- USER & AUTHENTICATION INDEXES
-- =====================================================

-- Fast email lookup for login
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Lookup users by name for search
CREATE INDEX IF NOT EXISTS idx_users_name ON users(last_name, first_name);

-- =====================================================
-- BABY PROFILE INDEXES
-- =====================================================

-- Find babies created by specific user
CREATE INDEX IF NOT EXISTS idx_babies_created_by ON babies(created_by);

-- Sort babies by creation date
CREATE INDEX IF NOT EXISTS idx_babies_created_at ON babies(created_at DESC);

-- =====================================================
-- FAMILY MEMBERS INDEXES
-- =====================================================

-- Find all babies for a user (main app query)
CREATE INDEX IF NOT EXISTS idx_family_members_user_id ON family_members(user_id);

-- Find all family members for a baby
CREATE INDEX IF NOT EXISTS idx_family_members_baby_id ON family_members(baby_id);

-- Filter by role (e.g., find all admins)
CREATE INDEX IF NOT EXISTS idx_family_members_role ON family_members(role);

-- Find pending invitations
CREATE INDEX IF NOT EXISTS idx_family_members_accepted ON family_members(accepted_at);

-- Composite index for permission checks (most common query)
CREATE INDEX IF NOT EXISTS idx_family_members_user_baby ON family_members(user_id, baby_id, role);

-- =====================================================
-- TRACKING TABLES: COMMON QUERY PATTERNS
-- =====================================================

-- All tracking tables share similar query patterns:
-- 1. Filter by baby_id (show all activities for a baby)
-- 2. Filter by datetime range (daily/weekly views)
-- 3. Sort by datetime DESC (most recent first)

-- Bottle Feeding Indexes
CREATE INDEX IF NOT EXISTS idx_tracking_bottles_baby_datetime ON tracking_bottles(baby_id, datetime DESC);
CREATE INDEX IF NOT EXISTS idx_tracking_bottles_user ON tracking_bottles(user_id);
CREATE INDEX IF NOT EXISTS idx_tracking_bottles_milk_type ON tracking_bottles(milk_type);

-- Breastfeeding Indexes
CREATE INDEX IF NOT EXISTS idx_tracking_breastfeeding_baby_datetime ON tracking_breastfeeding(baby_id, datetime DESC);
CREATE INDEX IF NOT EXISTS idx_tracking_breastfeeding_user ON tracking_breastfeeding(user_id);
CREATE INDEX IF NOT EXISTS idx_tracking_breastfeeding_side ON tracking_breastfeeding(side);

-- Diaper Changes Indexes
CREATE INDEX IF NOT EXISTS idx_tracking_diapers_baby_datetime ON tracking_diapers(baby_id, datetime DESC);
CREATE INDEX IF NOT EXISTS idx_tracking_diapers_user ON tracking_diapers(user_id);
CREATE INDEX IF NOT EXISTS idx_tracking_diapers_type ON tracking_diapers(type);

-- Sleep Tracking Indexes
CREATE INDEX IF NOT EXISTS idx_tracking_sleep_baby_datetime ON tracking_sleep(baby_id, start_time DESC);
CREATE INDEX IF NOT EXISTS idx_tracking_sleep_user ON tracking_sleep(user_id);
CREATE INDEX IF NOT EXISTS idx_tracking_sleep_type ON tracking_sleep(sleep_type);
-- Find active sleep sessions (end_time is NULL)
CREATE INDEX IF NOT EXISTS idx_tracking_sleep_active ON tracking_sleep(baby_id, end_time) WHERE end_time IS NULL;

-- Medications Indexes
CREATE INDEX IF NOT EXISTS idx_tracking_medications_baby_datetime ON tracking_medications(baby_id, datetime DESC);
CREATE INDEX IF NOT EXISTS idx_tracking_medications_user ON tracking_medications(user_id);
CREATE INDEX IF NOT EXISTS idx_tracking_medications_name ON tracking_medications(medication_name);

-- Measurements Indexes
CREATE INDEX IF NOT EXISTS idx_tracking_measurements_baby_datetime ON tracking_measurements(baby_id, datetime DESC);
CREATE INDEX IF NOT EXISTS idx_tracking_measurements_user ON tracking_measurements(user_id);
-- Composite index for filtering by type (e.g., show all weight measurements)
CREATE INDEX IF NOT EXISTS idx_tracking_measurements_type ON tracking_measurements(baby_id, measurement_type, datetime DESC);

-- Milestones Indexes
CREATE INDEX IF NOT EXISTS idx_tracking_milestones_baby_datetime ON tracking_milestones(baby_id, datetime DESC);
CREATE INDEX IF NOT EXISTS idx_tracking_milestones_user ON tracking_milestones(user_id);
CREATE INDEX IF NOT EXISTS idx_tracking_milestones_type ON tracking_milestones(milestone_type);

-- =====================================================
-- PHOTOS INDEXES
-- =====================================================

-- Gallery view: show photos for a baby, most recent first
CREATE INDEX IF NOT EXISTS idx_photos_baby_datetime ON photos(baby_id, datetime DESC);

-- Filter by uploader
CREATE INDEX IF NOT EXISTS idx_photos_user ON photos(user_id);

-- Search by tags (for full-text search on tags field)
CREATE INDEX IF NOT EXISTS idx_photos_tags ON photos(tags);

-- =====================================================
-- AI CONVERSATIONS INDEXES
-- =====================================================

-- Chat history for a baby, most recent first
CREATE INDEX IF NOT EXISTS idx_ai_conversations_baby_created ON ai_conversations(baby_id, created_at DESC);

-- Filter by user (who asked the question)
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON ai_conversations(user_id);

-- Search conversations (for full-text search on questions/answers)
CREATE INDEX IF NOT EXISTS idx_ai_conversations_question ON ai_conversations(question);

-- =====================================================
-- COMPOSITE INDEXES FOR ANALYTICS QUERIES
-- =====================================================

-- Daily feeding summary (bottles + breastfeeding in date range)
CREATE INDEX IF NOT EXISTS idx_bottles_daily_stats ON tracking_bottles(baby_id, datetime, milk_type);
CREATE INDEX IF NOT EXISTS idx_breastfeeding_daily_stats ON tracking_breastfeeding(baby_id, datetime, side);

-- Diaper frequency analysis
CREATE INDEX IF NOT EXISTS idx_diapers_frequency ON tracking_diapers(baby_id, datetime, type);

-- Sleep pattern analysis
CREATE INDEX IF NOT EXISTS idx_sleep_patterns ON tracking_sleep(baby_id, start_time, end_time, sleep_type);

-- Growth tracking (weight/height over time)
CREATE INDEX IF NOT EXISTS idx_measurements_growth ON tracking_measurements(baby_id, measurement_type, datetime);

-- =====================================================
-- PERFORMANCE NOTES
-- =====================================================

-- QUERY OPTIMIZATION TIPS:
-- 1. Always filter by baby_id first (highest selectivity)
-- 2. Use datetime ranges for time-based queries
-- 3. Composite indexes support both exact matches and range queries
-- 4. Indexes on baby_id + datetime DESC support ORDER BY without filesort
-- 5. Foreign key columns automatically benefit from indexes

-- OFFLINE-FIRST CONSIDERATIONS:
-- 1. created_at indexes support sync conflict resolution
-- 2. User indexes support "who changed what" tracking
-- 3. Datetime indexes optimize merge operations during sync

-- D1 SPECIFIC NOTES:
-- 1. D1 is SQLite-based, supports standard SQLite indexes
-- 2. Covering indexes reduce table lookups
-- 3. Partial indexes (WHERE clauses) save space and improve performance
-- 4. Consider index size vs. query performance tradeoffs
