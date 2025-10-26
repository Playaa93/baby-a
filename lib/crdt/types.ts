/**
 * TypeScript types for Yjs CRDT synced data structures
 *
 * These types define the shape of data stored in the Yjs document
 * and synced across devices using CRDT (Conflict-free Replicated Data Types)
 */

/**
 * Base interface for all tracked entities
 */
export interface BaseEntity {
  id: string;
  createdAt: number; // Unix timestamp
  updatedAt: number; // Unix timestamp
  deletedAt?: number; // Soft delete timestamp
  babyId: string; // Associated baby
  syncStatus?: 'synced' | 'pending' | 'error';
}

/**
 * Baby profile information
 */
export interface Baby {
  id: string;
  name: string;
  birthDate: number; // Unix timestamp
  gender?: 'male' | 'female' | 'other';
  photoUrl?: string;
  parentIds: string[]; // Array of user IDs with access
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

/**
 * User profile information
 */
export interface UserProfile {
  id: string;
  email: string;
  name: string;
  photoUrl?: string;
  babyIds: string[]; // Array of baby IDs they have access to
  preferences: UserPreferences;
  createdAt: number;
  updatedAt: number;
}

/**
 * User preferences and settings
 */
export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  notifications: {
    enabled: boolean;
    feedingReminder: boolean;
    diaperReminder: boolean;
    sleepReminder: boolean;
  };
  units: {
    volume: 'ml' | 'oz';
    weight: 'kg' | 'lb';
    temperature: 'celsius' | 'fahrenheit';
  };
}

/**
 * Bottle feeding tracking
 */
export interface BottleFeeding extends BaseEntity {
  type: 'bottle';
  startTime: number;
  endTime?: number;
  volumeMl: number;
  foodType: 'breast_milk' | 'formula' | 'mixed';
  notes?: string;
  temperature?: number; // In celsius
}

/**
 * Breastfeeding tracking
 */
export interface Breastfeeding extends BaseEntity {
  type: 'breastfeeding';
  startTime: number;
  endTime?: number;
  side: 'left' | 'right' | 'both';
  durationMinutes?: number;
  notes?: string;
}

/**
 * Combined feeding entry type
 */
export type FeedingEntry = BottleFeeding | Breastfeeding;

/**
 * Diaper change tracking
 */
export interface DiaperChange extends BaseEntity {
  type: 'diaper';
  timestamp: number;
  diaperType: 'wet' | 'dirty' | 'both' | 'dry';
  rash?: boolean;
  notes?: string;
}

/**
 * Sleep tracking
 */
export interface SleepEntry extends BaseEntity {
  type: 'sleep';
  startTime: number;
  endTime?: number;
  quality?: 'excellent' | 'good' | 'fair' | 'poor';
  location?: 'crib' | 'bed' | 'carrier' | 'car_seat' | 'other';
  notes?: string;
}

/**
 * Growth tracking (weight, height, head circumference)
 */
export interface GrowthEntry extends BaseEntity {
  type: 'growth';
  timestamp: number;
  weightKg?: number;
  heightCm?: number;
  headCircumferenceCm?: number;
  notes?: string;
}

/**
 * Temperature/health tracking
 */
export interface HealthEntry extends BaseEntity {
  type: 'health';
  timestamp: number;
  temperatureCelsius?: number;
  symptoms?: string[];
  medications?: {
    name: string;
    dosage: string;
    time: number;
  }[];
  notes?: string;
}

/**
 * Milestone tracking
 */
export interface Milestone extends BaseEntity {
  type: 'milestone';
  timestamp: number;
  category: 'physical' | 'cognitive' | 'social' | 'language';
  title: string;
  description: string;
  photoUrl?: string;
}

/**
 * Combined tracking entry type (discriminated union)
 */
export type TrackingEntry =
  | FeedingEntry
  | DiaperChange
  | SleepEntry
  | GrowthEntry
  | HealthEntry
  | Milestone;

/**
 * Yjs document structure
 * Maps to Y.Doc shared types
 */
export interface YjsDocumentSchema {
  // Y.Map<string, Baby>
  babies: Map<string, Baby>;

  // Y.Map<string, UserProfile>
  users: Map<string, UserProfile>;

  // Y.Array<TrackingEntry>
  trackingEntries: TrackingEntry[];

  // Y.Map<string, any> for metadata
  metadata: {
    lastSyncTime: number;
    deviceId: string;
    version: string;
  };
}

/**
 * Sync status for UI feedback
 */
export interface SyncStatus {
  status: 'online' | 'offline' | 'syncing' | 'error';
  lastSyncTime?: number;
  pendingChanges: number;
  error?: string;
}

/**
 * Sync event types for real-time updates
 */
export type SyncEventType =
  | 'connected'
  | 'disconnected'
  | 'syncing'
  | 'synced'
  | 'error'
  | 'change';

/**
 * Sync event data
 */
export interface SyncEvent {
  type: SyncEventType;
  timestamp: number;
  data?: any;
  error?: Error;
}

/**
 * Network status
 */
export interface NetworkStatus {
  online: boolean;
  effectiveType?: string; // '4g', '3g', '2g', 'slow-2g'
  downlink?: number; // Mbps
  rtt?: number; // Round-trip time in ms
}

/**
 * Conflict resolution strategy
 */
export type ConflictResolutionStrategy =
  | 'last-write-wins' // Use most recent timestamp
  | 'manual' // Require user intervention
  | 'auto-merge'; // CRDT automatic merge (default)

/**
 * Sync configuration
 */
export interface SyncConfig {
  serverUrl: string;
  roomName: string;
  autoSync: boolean;
  syncInterval: number; // milliseconds
  retryAttempts: number;
  retryDelay: number; // milliseconds
  conflictResolution: ConflictResolutionStrategy;
}

/**
 * IndexedDB configuration
 */
export interface IndexedDBConfig {
  databaseName: string;
  version: number;
  storeName: string;
}

/**
 * Update payload for optimistic updates
 */
export interface UpdatePayload<T> {
  id: string;
  changes: Partial<T>;
  timestamp: number;
  optimistic: boolean;
}

/**
 * Batch update for multiple entries
 */
export interface BatchUpdate {
  operations: Array<{
    type: 'create' | 'update' | 'delete';
    collection: keyof YjsDocumentSchema;
    id: string;
    data?: any;
  }>;
  timestamp: number;
}
