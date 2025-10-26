/**
 * React Hook for Yjs Synchronization
 *
 * Provides real-time data access with optimistic updates,
 * automatic sync, and error handling
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import * as Y from 'yjs';
import type {
  Baby,
  UserProfile,
  TrackingEntry,
  SyncStatus,
  SyncEvent,
  UpdatePayload,
} from '../lib/crdt/types';
import {
  getBabiesMap,
  getUsersMap,
  getTrackingEntriesArray,
  getMetadataMap,
  getYjsDocument,
} from '../lib/crdt/yjs-config';
import { getSyncManager } from '../lib/crdt/sync-manager';

/**
 * Hook options
 */
interface UseYjsSyncOptions {
  autoSync?: boolean;
  optimisticUpdates?: boolean;
}

/**
 * Hook return type
 */
interface UseYjsSyncReturn {
  // Data
  babies: Baby[];
  users: UserProfile[];
  trackingEntries: TrackingEntry[];

  // Sync status
  syncStatus: SyncStatus;
  isOnline: boolean;
  isSyncing: boolean;

  // CRUD operations
  addBaby: (baby: Omit<Baby, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateBaby: (id: string, changes: Partial<Baby>) => void;
  deleteBaby: (id: string) => void;

  addUser: (user: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateUser: (id: string, changes: Partial<UserProfile>) => void;

  addTrackingEntry: (entry: Omit<TrackingEntry, 'id' | 'createdAt' | 'updatedAt' | 'syncStatus'>) => string;
  updateTrackingEntry: (id: string, changes: Partial<TrackingEntry>) => void;
  deleteTrackingEntry: (id: string) => void;

  // Sync controls
  forceSync: () => Promise<void>;
  clearAllData: () => void;

  // Error
  error: Error | null;
}

/**
 * Main Yjs sync hook
 *
 * @param options - Hook options
 * @returns Hook state and methods
 */
export function useYjsSync(options: UseYjsSyncOptions = {}): UseYjsSyncReturn {
  const { autoSync = false, optimisticUpdates = true } = options;

  // State
  const [babies, setBabies] = useState<Baby[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [trackingEntries, setTrackingEntries] = useState<TrackingEntry[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    status: 'offline',
    pendingChanges: 0,
  });
  const [error, setError] = useState<Error | null>(null);

  // Refs to avoid stale closures
  const syncManagerRef = useRef(getSyncManager({ autoSync }));
  const docRef = useRef(getYjsDocument());

  /**
   * Load data from Yjs document
   */
  const loadData = useCallback(() => {
    try {
      // Load babies
      const babiesMap = getBabiesMap();
      const babiesArray: Baby[] = [];
      babiesMap.forEach((baby) => {
        if (!baby.deletedAt) {
          babiesArray.push(baby);
        }
      });
      setBabies(babiesArray);

      // Load users
      const usersMap = getUsersMap();
      const usersArray: UserProfile[] = [];
      usersMap.forEach((user) => {
        usersArray.push(user);
      });
      setUsers(usersArray);

      // Load tracking entries
      const entriesArray = getTrackingEntriesArray();
      const entries = entriesArray
        .toArray()
        .filter((entry) => !entry.deletedAt);
      setTrackingEntries(entries);

      setError(null);
    } catch (err) {
      console.error('[useYjsSync] Error loading data:', err);
      setError(err as Error);
    }
  }, []);

  /**
   * Setup Yjs observers
   */
  useEffect(() => {
    const doc = docRef.current;

    // Observe babies map
    const babiesMap = getBabiesMap();
    const babiesObserver = () => loadData();
    babiesMap.observe(babiesObserver);

    // Observe users map
    const usersMap = getUsersMap();
    const usersObserver = () => loadData();
    usersMap.observe(usersObserver);

    // Observe tracking entries array
    const entriesArray = getTrackingEntriesArray();
    const entriesObserver = () => loadData();
    entriesArray.observe(entriesObserver);

    // Initial load
    loadData();

    // Cleanup
    return () => {
      babiesMap.unobserve(babiesObserver);
      usersMap.unobserve(usersObserver);
      entriesArray.unobserve(entriesObserver);
    };
  }, [loadData]);

  /**
   * Setup sync manager listeners
   */
  useEffect(() => {
    const syncManager = syncManagerRef.current;

    // Update sync status
    const updateSyncStatus = () => {
      setSyncStatus(syncManager.getStatus());
    };

    // Listen to sync events
    const unsubscribers = [
      syncManager.on('connected', updateSyncStatus),
      syncManager.on('disconnected', updateSyncStatus),
      syncManager.on('syncing', updateSyncStatus),
      syncManager.on('synced', updateSyncStatus),
      syncManager.on('error', (event: SyncEvent) => {
        updateSyncStatus();
        if (event.error) {
          setError(event.error);
        }
      }),
      syncManager.on('change', updateSyncStatus),
    ];

    // Initial status
    updateSyncStatus();

    // Cleanup
    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  /**
   * Generate unique ID
   */
  const generateId = useCallback(() => {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }, []);

  /**
   * Add a baby
   */
  const addBaby = useCallback(
    (babyData: Omit<Baby, 'id' | 'createdAt' | 'updatedAt'>): string => {
      const id = generateId();
      const now = Date.now();

      const baby: Baby = {
        ...babyData,
        id,
        createdAt: now,
        updatedAt: now,
      };

      const babiesMap = getBabiesMap();
      babiesMap.set(id, baby);

      // Optimistic update
      if (optimisticUpdates) {
        setBabies((prev) => [...prev, baby]);
      }

      return id;
    },
    [generateId, optimisticUpdates]
  );

  /**
   * Update a baby
   */
  const updateBaby = useCallback(
    (id: string, changes: Partial<Baby>): void => {
      const babiesMap = getBabiesMap();
      const existing = babiesMap.get(id);

      if (!existing) {
        console.warn(`[useYjsSync] Baby ${id} not found`);
        return;
      }

      const updated: Baby = {
        ...existing,
        ...changes,
        id, // Prevent ID change
        updatedAt: Date.now(),
      };

      babiesMap.set(id, updated);

      // Optimistic update
      if (optimisticUpdates) {
        setBabies((prev) =>
          prev.map((baby) => (baby.id === id ? updated : baby))
        );
      }
    },
    [optimisticUpdates]
  );

  /**
   * Delete a baby (soft delete)
   */
  const deleteBaby = useCallback(
    (id: string): void => {
      const babiesMap = getBabiesMap();
      const existing = babiesMap.get(id);

      if (!existing) {
        console.warn(`[useYjsSync] Baby ${id} not found`);
        return;
      }

      const deleted: Baby = {
        ...existing,
        deletedAt: Date.now(),
        updatedAt: Date.now(),
      };

      babiesMap.set(id, deleted);

      // Optimistic update
      if (optimisticUpdates) {
        setBabies((prev) => prev.filter((baby) => baby.id !== id));
      }
    },
    [optimisticUpdates]
  );

  /**
   * Add a user
   */
  const addUser = useCallback(
    (userData: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>): string => {
      const id = generateId();
      const now = Date.now();

      const user: UserProfile = {
        ...userData,
        id,
        createdAt: now,
        updatedAt: now,
      };

      const usersMap = getUsersMap();
      usersMap.set(id, user);

      // Optimistic update
      if (optimisticUpdates) {
        setUsers((prev) => [...prev, user]);
      }

      return id;
    },
    [generateId, optimisticUpdates]
  );

  /**
   * Update a user
   */
  const updateUser = useCallback(
    (id: string, changes: Partial<UserProfile>): void => {
      const usersMap = getUsersMap();
      const existing = usersMap.get(id);

      if (!existing) {
        console.warn(`[useYjsSync] User ${id} not found`);
        return;
      }

      const updated: UserProfile = {
        ...existing,
        ...changes,
        id, // Prevent ID change
        updatedAt: Date.now(),
      };

      usersMap.set(id, updated);

      // Optimistic update
      if (optimisticUpdates) {
        setUsers((prev) =>
          prev.map((user) => (user.id === id ? updated : user))
        );
      }
    },
    [optimisticUpdates]
  );

  /**
   * Add a tracking entry
   */
  const addTrackingEntry = useCallback(
    (
      entryData: Omit<
        TrackingEntry,
        'id' | 'createdAt' | 'updatedAt' | 'syncStatus'
      >
    ): string => {
      const id = generateId();
      const now = Date.now();

      const entry: TrackingEntry = {
        ...entryData,
        id,
        createdAt: now,
        updatedAt: now,
        syncStatus: 'pending',
      } as TrackingEntry;

      const entriesArray = getTrackingEntriesArray();
      entriesArray.push([entry]);

      // Optimistic update
      if (optimisticUpdates) {
        setTrackingEntries((prev) => [...prev, entry]);
      }

      return id;
    },
    [generateId, optimisticUpdates]
  );

  /**
   * Update a tracking entry
   */
  const updateTrackingEntry = useCallback(
    (id: string, changes: Partial<TrackingEntry>): void => {
      const entriesArray = getTrackingEntriesArray();
      const entries = entriesArray.toArray();
      const index = entries.findIndex((entry) => entry.id === id);

      if (index === -1) {
        console.warn(`[useYjsSync] Entry ${id} not found`);
        return;
      }

      const existing = entries[index];
      const updated: TrackingEntry = {
        ...existing,
        ...changes,
        id, // Prevent ID change
        updatedAt: Date.now(),
      } as TrackingEntry;

      // Replace in array
      entriesArray.delete(index, 1);
      entriesArray.insert(index, [updated]);

      // Optimistic update
      if (optimisticUpdates) {
        setTrackingEntries((prev) =>
          prev.map((entry) => (entry.id === id ? updated : entry))
        );
      }
    },
    [optimisticUpdates]
  );

  /**
   * Delete a tracking entry (soft delete)
   */
  const deleteTrackingEntry = useCallback(
    (id: string): void => {
      const entriesArray = getTrackingEntriesArray();
      const entries = entriesArray.toArray();
      const index = entries.findIndex((entry) => entry.id === id);

      if (index === -1) {
        console.warn(`[useYjsSync] Entry ${id} not found`);
        return;
      }

      const existing = entries[index];
      const deleted: TrackingEntry = {
        ...existing,
        deletedAt: Date.now(),
        updatedAt: Date.now(),
      } as TrackingEntry;

      // Replace in array
      entriesArray.delete(index, 1);
      entriesArray.insert(index, [deleted]);

      // Optimistic update
      if (optimisticUpdates) {
        setTrackingEntries((prev) => prev.filter((entry) => entry.id !== id));
      }
    },
    [optimisticUpdates]
  );

  /**
   * Force sync now
   */
  const forceSync = useCallback(async (): Promise<void> => {
    try {
      await syncManagerRef.current.forceSyncNow();
    } catch (err) {
      console.error('[useYjsSync] Force sync failed:', err);
      setError(err as Error);
      throw err;
    }
  }, []);

  /**
   * Clear all data (USE WITH CAUTION)
   */
  const clearAllData = useCallback((): void => {
    getBabiesMap().clear();
    getUsersMap().clear();
    const entriesArray = getTrackingEntriesArray();
    entriesArray.delete(0, entriesArray.length);

    setBabies([]);
    setUsers([]);
    setTrackingEntries([]);
  }, []);

  return {
    // Data
    babies,
    users,
    trackingEntries,

    // Sync status
    syncStatus,
    isOnline: syncStatus.status === 'online' || syncStatus.status === 'syncing',
    isSyncing: syncStatus.status === 'syncing',

    // CRUD operations
    addBaby,
    updateBaby,
    deleteBaby,
    addUser,
    updateUser,
    addTrackingEntry,
    updateTrackingEntry,
    deleteTrackingEntry,

    // Sync controls
    forceSync,
    clearAllData,

    // Error
    error,
  };
}

/**
 * Hook to access only babies
 */
export function useBabies() {
  const { babies, addBaby, updateBaby, deleteBaby } = useYjsSync();
  return { babies, addBaby, updateBaby, deleteBaby };
}

/**
 * Hook to access only tracking entries for a specific baby
 */
export function useTrackingEntries(babyId: string) {
  const { trackingEntries, addTrackingEntry, updateTrackingEntry, deleteTrackingEntry } =
    useYjsSync();

  const filteredEntries = trackingEntries.filter(
    (entry) => entry.babyId === babyId
  );

  return {
    trackingEntries: filteredEntries,
    addTrackingEntry,
    updateTrackingEntry,
    deleteTrackingEntry,
  };
}

/**
 * Hook to access sync status only
 */
export function useSyncStatus() {
  const { syncStatus, isOnline, isSyncing, forceSync } = useYjsSync();
  return { syncStatus, isOnline, isSyncing, forceSync };
}
