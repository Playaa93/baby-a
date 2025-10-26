/**
 * Baby Amalia - Database Type Definitions
 * TypeScript interfaces for D1 database schema
 * Generated: 2025-10-26
 */

// =====================================================
// CORE TABLES
// =====================================================

/**
 * User account and authentication
 */
export interface User {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  created_at: number; // Unix timestamp
  updated_at: number; // Unix timestamp
}

/**
 * User input for registration (without auto-generated fields)
 */
export interface UserInsert {
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
}

/**
 * Baby profile
 */
export interface Baby {
  id: string;
  name: string;
  birth_date: string; // ISO 8601 date (YYYY-MM-DD)
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  photo_url: string | null;
  created_by: string; // Foreign key to users.id
  created_at: number; // Unix timestamp
  updated_at: number; // Unix timestamp
}

/**
 * Baby input for creation (without auto-generated fields)
 */
export interface BabyInsert {
  name: string;
  birth_date: string;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  photo_url?: string | null;
  created_by: string;
}

/**
 * User role for a specific baby
 */
export type FamilyRole = 'admin' | 'caregiver' | 'viewer';

/**
 * User-Baby relationship with permissions
 */
export interface FamilyMember {
  id: string;
  user_id: string; // Foreign key to users.id
  baby_id: string; // Foreign key to babies.id
  role: FamilyRole;
  created_at: number; // Unix timestamp
  accepted_at: number | null; // Unix timestamp or NULL if pending
}

/**
 * Family member input for invitation
 */
export interface FamilyMemberInsert {
  user_id: string;
  baby_id: string;
  role: FamilyRole;
  accepted_at?: number | null;
}

// =====================================================
// TRACKING TABLES
// =====================================================

/**
 * Milk type for bottle feeding
 */
export type MilkType = 'breast' | 'formula' | 'mixed';

/**
 * Temperature range for bottle
 */
export type BottleTemperature = 'cold' | 'room' | 'warm' | 'hot';

/**
 * Bottle feeding record
 */
export interface TrackingBottle {
  id: string;
  baby_id: string; // Foreign key to babies.id
  user_id: string; // Foreign key to users.id
  datetime: number; // Unix timestamp
  milk_type: MilkType;
  quantity_ml: number | null; // Milliliters
  duration_min: number | null; // Minutes
  temperature: BottleTemperature | null;
  regurgitation: 0 | 1; // Boolean: 0=no, 1=yes
  notes: string | null;
  created_at: number; // Unix timestamp
}

/**
 * Bottle feeding input
 */
export interface TrackingBottleInsert {
  baby_id: string;
  user_id: string;
  datetime: number;
  milk_type: MilkType;
  quantity_ml?: number | null;
  duration_min?: number | null;
  temperature?: BottleTemperature | null;
  regurgitation?: 0 | 1;
  notes?: string | null;
}

/**
 * Breastfeeding side
 */
export type BreastSide = 'left' | 'right' | 'both';

/**
 * Quality rating (used for breastfeeding and sleep)
 */
export type Quality = 'good' | 'medium' | 'poor';

/**
 * Breastfeeding session record
 */
export interface TrackingBreastfeeding {
  id: string;
  baby_id: string; // Foreign key to babies.id
  user_id: string; // Foreign key to users.id
  datetime: number; // Unix timestamp
  side: BreastSide;
  duration_min: number | null; // Minutes
  quality: Quality | null;
  notes: string | null;
  created_at: number; // Unix timestamp
}

/**
 * Breastfeeding input
 */
export interface TrackingBreastfeedingInsert {
  baby_id: string;
  user_id: string;
  datetime: number;
  side: BreastSide;
  duration_min?: number | null;
  quality?: Quality | null;
  notes?: string | null;
}

/**
 * Diaper type
 */
export type DiaperType = 'wet' | 'dirty' | 'mixed';

/**
 * Diaper change record
 */
export interface TrackingDiaper {
  id: string;
  baby_id: string; // Foreign key to babies.id
  user_id: string; // Foreign key to users.id
  datetime: number; // Unix timestamp
  type: DiaperType;
  color: string | null; // e.g., 'yellow', 'green', 'brown'
  consistency: string | null; // e.g., 'soft', 'hard', 'liquid'
  notes: string | null;
  created_at: number; // Unix timestamp
}

/**
 * Diaper change input
 */
export interface TrackingDiaperInsert {
  baby_id: string;
  user_id: string;
  datetime: number;
  type: DiaperType;
  color?: string | null;
  consistency?: string | null;
  notes?: string | null;
}

/**
 * Sleep type
 */
export type SleepType = 'nap' | 'night';

/**
 * Sleep session record
 */
export interface TrackingSleep {
  id: string;
  baby_id: string; // Foreign key to babies.id
  user_id: string; // Foreign key to users.id
  start_time: number; // Unix timestamp
  end_time: number | null; // NULL if currently sleeping
  sleep_type: SleepType;
  quality: Quality | null;
  location: string | null; // e.g., 'crib', 'bed', 'stroller'
  notes: string | null;
  created_at: number; // Unix timestamp
}

/**
 * Sleep session input
 */
export interface TrackingSleepInsert {
  baby_id: string;
  user_id: string;
  start_time: number;
  end_time?: number | null;
  sleep_type: SleepType;
  quality?: Quality | null;
  location?: string | null;
  notes?: string | null;
}

/**
 * Medication record
 */
export interface TrackingMedication {
  id: string;
  baby_id: string; // Foreign key to babies.id
  user_id: string; // Foreign key to users.id
  datetime: number; // Unix timestamp
  medication_name: string;
  dosage: string; // e.g., '5ml', '1 tablet'
  reason: string | null; // e.g., 'fever', 'pain'
  notes: string | null;
  created_at: number; // Unix timestamp
}

/**
 * Medication input
 */
export interface TrackingMedicationInsert {
  baby_id: string;
  user_id: string;
  datetime: number;
  medication_name: string;
  dosage: string;
  reason?: string | null;
  notes?: string | null;
}

/**
 * Measurement type
 */
export type MeasurementType = 'weight' | 'height' | 'temperature' | 'head_circumference';

/**
 * Measurement record (weight, height, temperature, etc.)
 */
export interface TrackingMeasurement {
  id: string;
  baby_id: string; // Foreign key to babies.id
  user_id: string; // Foreign key to users.id
  datetime: number; // Unix timestamp
  measurement_type: MeasurementType;
  value: number; // Numeric value
  unit: string; // e.g., 'kg', 'cm', 'C', 'F'
  percentile: number | null; // Growth percentile (0-100)
  notes: string | null;
  created_at: number; // Unix timestamp
}

/**
 * Measurement input
 */
export interface TrackingMeasurementInsert {
  baby_id: string;
  user_id: string;
  datetime: number;
  measurement_type: MeasurementType;
  value: number;
  unit: string;
  percentile?: number | null;
  notes?: string | null;
}

/**
 * Development milestone record
 */
export interface TrackingMilestone {
  id: string;
  baby_id: string; // Foreign key to babies.id
  user_id: string; // Foreign key to users.id
  datetime: number; // Unix timestamp
  milestone_type: string; // e.g., 'motor', 'social', 'cognitive', 'language'
  description: string; // e.g., 'First smile', 'Rolled over'
  notes: string | null;
  created_at: number; // Unix timestamp
}

/**
 * Milestone input
 */
export interface TrackingMilestoneInsert {
  baby_id: string;
  user_id: string;
  datetime: number;
  milestone_type: string;
  description: string;
  notes?: string | null;
}

// =====================================================
// MEDIA AND AI FEATURES
// =====================================================

/**
 * Photo gallery item
 */
export interface Photo {
  id: string;
  baby_id: string; // Foreign key to babies.id
  user_id: string; // Foreign key to users.id
  url: string; // Full-size image URL
  thumbnail_url: string | null; // Optimized thumbnail URL
  caption: string | null;
  tags: string | null; // Comma-separated or JSON array
  datetime: number; // Unix timestamp when photo was taken
  created_at: number; // Unix timestamp
}

/**
 * Photo input
 */
export interface PhotoInsert {
  baby_id: string;
  user_id: string;
  url: string;
  thumbnail_url?: string | null;
  caption?: string | null;
  tags?: string | null;
  datetime: number;
}

/**
 * AI conversation context (structured data used for AI response)
 */
export interface AIContext {
  recentFeedings?: number;
  recentDiapers?: number;
  lastSleep?: {
    start: number;
    duration: number;
  };
  babyAge?: {
    months: number;
    days: number;
  };
  [key: string]: any; // Allow additional context fields
}

/**
 * AI conversation record (Gemini chat history)
 */
export interface AIConversation {
  id: string;
  baby_id: string; // Foreign key to babies.id
  user_id: string; // Foreign key to users.id
  question: string; // User's question
  answer: string; // AI's response
  context_used: string | null; // JSON string of AIContext
  created_at: number; // Unix timestamp
}

/**
 * AI conversation input
 */
export interface AIConversationInsert {
  baby_id: string;
  user_id: string;
  question: string;
  answer: string;
  context_used?: string | null;
}

// =====================================================
// DATABASE QUERY RESULT TYPES
// =====================================================

/**
 * Baby with creator information (JOIN result)
 */
export interface BabyWithCreator extends Baby {
  creator_first_name: string;
  creator_last_name: string;
  creator_email: string;
}

/**
 * Family member with user and baby details (JOIN result)
 */
export interface FamilyMemberWithDetails extends FamilyMember {
  user_first_name: string;
  user_last_name: string;
  user_email: string;
  baby_name: string;
  baby_birth_date: string;
}

/**
 * Tracking record with user information (generic JOIN result)
 */
export interface TrackingWithUser<T> extends T {
  user_first_name: string;
  user_last_name: string;
}

// =====================================================
// UTILITY TYPES
// =====================================================

/**
 * Pagination parameters
 */
export interface PaginationParams {
  limit?: number;
  offset?: number;
}

/**
 * Date range filter
 */
export interface DateRangeFilter {
  start_date: number; // Unix timestamp
  end_date: number; // Unix timestamp
}

/**
 * Database query result wrapper
 */
export interface QueryResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Batch query result
 */
export interface BatchQueryResult<T> {
  success: boolean;
  data?: T[];
  count?: number;
  error?: string;
}

// =====================================================
// D1 DATABASE TYPE
// =====================================================

/**
 * Cloudflare D1 Database binding type
 * Use this for type-safe database operations in Workers
 */
export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  dump(): Promise<ArrayBuffer>;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<D1ExecResult>;
}

export interface D1PreparedStatement {
  bind(...values: any[]): D1PreparedStatement;
  first<T = unknown>(colName?: string): Promise<T | null>;
  run(): Promise<D1Result>;
  all<T = unknown>(): Promise<D1Result<T>>;
  raw<T = unknown>(): Promise<T[]>;
}

export interface D1Result<T = unknown> {
  results?: T[];
  success: boolean;
  error?: string;
  meta: {
    duration: number;
    rows_read: number;
    rows_written: number;
  };
}

export interface D1ExecResult {
  count: number;
  duration: number;
}

// =====================================================
// ENVIRONMENT BINDINGS
// =====================================================

/**
 * Cloudflare Worker environment bindings
 */
export interface Env {
  DB: D1Database; // D1 database binding
  // Add other bindings as needed (KV, R2, etc.)
}

// =====================================================
// EXPORTS
// =====================================================

export type {
  // Core types
  User, UserInsert,
  Baby, BabyInsert,
  FamilyMember, FamilyMemberInsert, FamilyRole,

  // Tracking types
  TrackingBottle, TrackingBottleInsert,
  TrackingBreastfeeding, TrackingBreastfeedingInsert,
  TrackingDiaper, TrackingDiaperInsert,
  TrackingSleep, TrackingSleepInsert,
  TrackingMedication, TrackingMedicationInsert,
  TrackingMeasurement, TrackingMeasurementInsert,
  TrackingMilestone, TrackingMilestoneInsert,

  // Media & AI types
  Photo, PhotoInsert,
  AIConversation, AIConversationInsert, AIContext,

  // Enum types
  MilkType, BottleTemperature,
  BreastSide, Quality,
  DiaperType, SleepType,
  MeasurementType,

  // Query result types
  BabyWithCreator, FamilyMemberWithDetails, TrackingWithUser,

  // Utility types
  PaginationParams, DateRangeFilter,
  QueryResult, BatchQueryResult,

  // D1 types
  D1Database, D1PreparedStatement, D1Result, D1ExecResult,
  Env,
};
