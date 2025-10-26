-- Baby Amalia D1 Database Schema
-- Migration: 0001_initial_schema
-- Created: 2025-10-26
-- Description: Initial database schema with all tracking tables

-- =====================================================
-- CORE TABLES: Users and Baby Profiles
-- =====================================================

-- Users table: User accounts and authentication
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Babies table: Baby profiles
CREATE TABLE IF NOT EXISTS babies (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    name TEXT NOT NULL,
    birth_date TEXT NOT NULL, -- ISO 8601 date format (YYYY-MM-DD)
    gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
    photo_url TEXT,
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- Family Members table: User-Baby relationships with role-based permissions
CREATE TABLE IF NOT EXISTS family_members (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,
    baby_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'caregiver', 'viewer')),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    accepted_at INTEGER, -- NULL until invitation accepted
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    UNIQUE(user_id, baby_id) -- One role per user per baby
);

-- =====================================================
-- TRACKING TABLES: Baby Activities and Health
-- =====================================================

-- Bottle Feeding Tracking
CREATE TABLE IF NOT EXISTS tracking_bottles (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    baby_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    datetime INTEGER NOT NULL, -- Unix timestamp
    milk_type TEXT NOT NULL CHECK (milk_type IN ('breast', 'formula', 'mixed')),
    quantity_ml REAL, -- Milliliters
    duration_min INTEGER, -- Minutes
    temperature TEXT CHECK (temperature IN ('cold', 'room', 'warm', 'hot')),
    regurgitation INTEGER CHECK (regurgitation IN (0, 1)), -- Boolean: 0=no, 1=yes
    notes TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Breastfeeding Tracking
CREATE TABLE IF NOT EXISTS tracking_breastfeeding (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    baby_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    datetime INTEGER NOT NULL, -- Unix timestamp
    side TEXT NOT NULL CHECK (side IN ('left', 'right', 'both')),
    duration_min INTEGER, -- Minutes
    quality TEXT CHECK (quality IN ('good', 'medium', 'poor')),
    notes TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Diaper Changes Tracking
CREATE TABLE IF NOT EXISTS tracking_diapers (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    baby_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    datetime INTEGER NOT NULL, -- Unix timestamp
    type TEXT NOT NULL CHECK (type IN ('wet', 'dirty', 'mixed')),
    color TEXT, -- e.g., 'yellow', 'green', 'brown'
    consistency TEXT, -- e.g., 'soft', 'hard', 'liquid'
    notes TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Sleep Tracking
CREATE TABLE IF NOT EXISTS tracking_sleep (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    baby_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    start_time INTEGER NOT NULL, -- Unix timestamp
    end_time INTEGER, -- NULL if currently sleeping
    sleep_type TEXT NOT NULL CHECK (sleep_type IN ('nap', 'night')),
    quality TEXT CHECK (quality IN ('good', 'medium', 'poor')),
    location TEXT, -- e.g., 'crib', 'bed', 'stroller'
    notes TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Medications Tracking
CREATE TABLE IF NOT EXISTS tracking_medications (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    baby_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    datetime INTEGER NOT NULL, -- Unix timestamp
    medication_name TEXT NOT NULL,
    dosage TEXT NOT NULL, -- e.g., '5ml', '1 tablet'
    reason TEXT, -- e.g., 'fever', 'pain'
    notes TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Measurements Tracking (Weight, Height, Temperature)
CREATE TABLE IF NOT EXISTS tracking_measurements (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    baby_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    datetime INTEGER NOT NULL, -- Unix timestamp
    measurement_type TEXT NOT NULL CHECK (measurement_type IN ('weight', 'height', 'temperature', 'head_circumference')),
    value REAL NOT NULL, -- Numeric value
    unit TEXT NOT NULL, -- e.g., 'kg', 'cm', 'C', 'F'
    percentile REAL, -- Growth percentile (0-100)
    notes TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Development Milestones Tracking
CREATE TABLE IF NOT EXISTS tracking_milestones (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    baby_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    datetime INTEGER NOT NULL, -- Unix timestamp
    milestone_type TEXT NOT NULL, -- e.g., 'motor', 'social', 'cognitive', 'language'
    description TEXT NOT NULL, -- e.g., 'First smile', 'Rolled over'
    notes TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- =====================================================
-- MEDIA AND AI FEATURES
-- =====================================================

-- Photos Gallery
CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    baby_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    url TEXT NOT NULL, -- Full-size image URL
    thumbnail_url TEXT, -- Optimized thumbnail URL
    caption TEXT,
    tags TEXT, -- Comma-separated or JSON array
    datetime INTEGER NOT NULL, -- Unix timestamp when photo was taken
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- AI Conversations (Gemini Chat History)
CREATE TABLE IF NOT EXISTS ai_conversations (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    baby_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    question TEXT NOT NULL, -- User's question
    answer TEXT NOT NULL, -- AI's response
    context_used TEXT, -- JSON object with relevant baby data used for context
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (baby_id) REFERENCES babies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- =====================================================
-- TRIGGERS: Auto-update timestamps
-- =====================================================

-- Update users.updated_at on modification
CREATE TRIGGER IF NOT EXISTS update_users_timestamp
AFTER UPDATE ON users
BEGIN
    UPDATE users SET updated_at = unixepoch() WHERE id = NEW.id;
END;

-- Update babies.updated_at on modification
CREATE TRIGGER IF NOT EXISTS update_babies_timestamp
AFTER UPDATE ON babies
BEGIN
    UPDATE babies SET updated_at = unixepoch() WHERE id = NEW.id;
END;
