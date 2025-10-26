/**
 * Yjs CRDT Configuration
 *
 * Initializes Yjs document with IndexedDB persistence
 * Provides typed access to shared data structures
 */

import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import type {
  YjsDocumentSchema,
  Baby,
  UserProfile,
  TrackingEntry,
  IndexedDBConfig,
} from './types';

/**
 * Configuration constants
 */
const DEFAULT_CONFIG = {
  DATABASE_NAME: 'baby-amalia-db',
  DATABASE_VERSION: 1,
  STORE_NAME: 'yjs-documents',
  DOC_NAME: 'baby-amalia-main',
} as const;

/**
 * Global Yjs document instance (singleton)
 */
let yjsDocument: Y.Doc | null = null;
let indexedDBProvider: IndexeddbPersistence | null = null;

/**
 * Initialize Yjs document with IndexedDB persistence
 *
 * @param config - Optional IndexedDB configuration
 * @returns Initialized Y.Doc instance
 */
export async function initializeYjsDocument(
  config?: Partial<IndexedDBConfig>
): Promise<Y.Doc> {
  // Skip initialization during SSR
  if (typeof window === 'undefined') {
    return new Y.Doc();
  }

  // Return existing document if already initialized
  if (yjsDocument) {
    return yjsDocument;
  }

  const dbConfig = {
    databaseName: config?.databaseName || DEFAULT_CONFIG.DATABASE_NAME,
    version: config?.version || DEFAULT_CONFIG.DATABASE_VERSION,
    storeName: config?.storeName || DEFAULT_CONFIG.STORE_NAME,
  };

  // Create new Yjs document
  yjsDocument = new Y.Doc();

  // Setup IndexedDB persistence
  indexedDBProvider = new IndexeddbPersistence(
    DEFAULT_CONFIG.DOC_NAME,
    yjsDocument
  );

  // Wait for initial sync from IndexedDB
  await new Promise<void>((resolve, reject) => {
    if (!indexedDBProvider) {
      reject(new Error('IndexedDB provider not initialized'));
      return;
    }

    indexedDBProvider.on('synced', () => {
      console.log('[Yjs] Document synced from IndexedDB');
      resolve();
    });

    // Timeout after 5 seconds
    setTimeout(() => {
      console.warn('[Yjs] IndexedDB sync timeout, continuing anyway');
      resolve();
    }, 5000);
  });

  // Initialize document structure if empty
  initializeDocumentStructure(yjsDocument);

  console.log('[Yjs] Document initialized successfully');
  return yjsDocument;
}

/**
 * Initialize document structure with default collections
 *
 * @param doc - Yjs document
 */
function initializeDocumentStructure(doc: Y.Doc): void {
  // Initialize Maps for babies and users if they don't exist
  const babies = doc.getMap<Baby>('babies');
  const users = doc.getMap<UserProfile>('users');
  const trackingEntries = doc.getArray<TrackingEntry>('trackingEntries');
  const metadata = doc.getMap('metadata');

  // Set initial metadata if not present
  if (!metadata.get('version')) {
    metadata.set('version', '1.0.0');
    metadata.set('deviceId', generateDeviceId());
    metadata.set('lastSyncTime', Date.now());
  }

  console.log('[Yjs] Document structure initialized:', {
    babies: babies.size,
    users: users.size,
    entries: trackingEntries.length,
  });
}

/**
 * Get the initialized Yjs document
 * Throws error if not initialized
 *
 * @returns Y.Doc instance
 */
export function getYjsDocument(): Y.Doc {
  // Return dummy document during SSR
  if (typeof window === 'undefined') {
    return new Y.Doc();
  }

  if (!yjsDocument) {
    throw new Error(
      'Yjs document not initialized. Call initializeYjsDocument() first.'
    );
  }
  return yjsDocument;
}

/**
 * Get typed access to babies collection
 *
 * @returns Y.Map of babies
 */
export function getBabiesMap(): Y.Map<Baby> {
  const doc = getYjsDocument();
  return doc.getMap<Baby>('babies');
}

/**
 * Get typed access to users collection
 *
 * @returns Y.Map of users
 */
export function getUsersMap(): Y.Map<UserProfile> {
  const doc = getYjsDocument();
  return doc.getMap<UserProfile>('users');
}

/**
 * Get typed access to tracking entries array
 *
 * @returns Y.Array of tracking entries
 */
export function getTrackingEntriesArray(): Y.Array<TrackingEntry> {
  const doc = getYjsDocument();
  return doc.getArray<TrackingEntry>('trackingEntries');
}

/**
 * Get typed access to metadata
 *
 * @returns Y.Map of metadata
 */
export function getMetadataMap(): Y.Map<any> {
  const doc = getYjsDocument();
  return doc.getMap('metadata');
}

/**
 * Clear all data from the document
 * USE WITH CAUTION - This will delete all local data
 */
export function clearYjsDocument(): void {
  const doc = getYjsDocument();

  // Clear all collections
  getBabiesMap().clear();
  getUsersMap().clear();
  getTrackingEntriesArray().delete(0, getTrackingEntriesArray().length);

  // Reset metadata
  const metadata = getMetadataMap();
  metadata.set('lastSyncTime', Date.now());

  console.warn('[Yjs] Document cleared');
}

/**
 * Destroy the Yjs document and cleanup
 * Call this when unmounting the app or cleaning up
 */
export function destroyYjsDocument(): void {
  if (indexedDBProvider) {
    indexedDBProvider.destroy();
    indexedDBProvider = null;
  }

  if (yjsDocument) {
    yjsDocument.destroy();
    yjsDocument = null;
  }

  console.log('[Yjs] Document destroyed');
}

/**
 * Get document statistics
 *
 * @returns Document stats
 */
export function getDocumentStats() {
  const doc = getYjsDocument();

  return {
    babies: getBabiesMap().size,
    users: getUsersMap().size,
    trackingEntries: getTrackingEntriesArray().length,
    documentSize: Y.encodeStateAsUpdate(doc).length,
    lastSyncTime: getMetadataMap().get('lastSyncTime'),
  };
}

/**
 * Export document state as JSON (for debugging)
 *
 * @returns Document state as plain objects
 */
export function exportDocumentState(): {
  babies: Record<string, Baby>;
  users: Record<string, UserProfile>;
  trackingEntries: TrackingEntry[];
  metadata: Record<string, any>;
} {
  const babies: Record<string, Baby> = {};
  const users: Record<string, UserProfile> = {};

  getBabiesMap().forEach((baby, id) => {
    babies[id] = baby;
  });

  getUsersMap().forEach((user, id) => {
    users[id] = user;
  });

  const trackingEntries = getTrackingEntriesArray().toArray();

  const metadata: Record<string, any> = {};
  getMetadataMap().forEach((value, key) => {
    metadata[key] = value;
  });

  return { babies, users, trackingEntries, metadata };
}

/**
 * Import document state from JSON
 * USE WITH CAUTION - This will overwrite existing data
 *
 * @param state - Document state to import
 */
export function importDocumentState(state: {
  babies?: Record<string, Baby>;
  users?: Record<string, UserProfile>;
  trackingEntries?: TrackingEntry[];
  metadata?: Record<string, any>;
}): void {
  const doc = getYjsDocument();

  doc.transact(() => {
    // Import babies
    if (state.babies) {
      const babiesMap = getBabiesMap();
      Object.entries(state.babies).forEach(([id, baby]) => {
        babiesMap.set(id, baby);
      });
    }

    // Import users
    if (state.users) {
      const usersMap = getUsersMap();
      Object.entries(state.users).forEach(([id, user]) => {
        usersMap.set(id, user);
      });
    }

    // Import tracking entries
    if (state.trackingEntries) {
      const entriesArray = getTrackingEntriesArray();
      entriesArray.delete(0, entriesArray.length);
      entriesArray.push(state.trackingEntries);
    }

    // Import metadata
    if (state.metadata) {
      const metadataMap = getMetadataMap();
      Object.entries(state.metadata).forEach(([key, value]) => {
        metadataMap.set(key, value);
      });
    }
  });

  console.log('[Yjs] Document state imported');
}

/**
 * Generate a unique device ID
 *
 * @returns Device ID string
 */
function generateDeviceId(): string {
  // Return temporary ID during SSR
  if (typeof window === 'undefined') {
    return `ssr-device-${Date.now()}`;
  }

  // Try to get existing device ID from localStorage
  const stored = localStorage.getItem('baby-amalia-device-id');
  if (stored) return stored;

  // Generate new device ID
  const deviceId = `device-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  localStorage.setItem('baby-amalia-device-id', deviceId);

  return deviceId;
}

/**
 * Subscribe to document changes
 *
 * @param callback - Function to call on document update
 * @returns Unsubscribe function
 */
export function subscribeToDocumentChanges(
  callback: (update: Uint8Array, origin: any) => void
): () => void {
  const doc = getYjsDocument();
  doc.on('update', callback);

  return () => {
    doc.off('update', callback);
  };
}

/**
 * Get IndexedDB persistence status
 *
 * @returns Whether IndexedDB is synced
 */
export function getIndexedDBStatus(): {
  synced: boolean;
  provider: IndexeddbPersistence | null;
} {
  return {
    synced: indexedDBProvider?.synced || false,
    provider: indexedDBProvider,
  };
}
