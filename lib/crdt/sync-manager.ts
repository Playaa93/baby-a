/**
 * Sync Manager for Yjs CRDT
 *
 * Handles bidirectional synchronization between local Yjs document
 * and Cloudflare Workers backend with conflict resolution, retry logic,
 * and network status detection
 */

import * as Y from 'yjs';
import type {
  SyncStatus,
  SyncEvent,
  SyncEventType,
  NetworkStatus,
  SyncConfig,
} from './types';
import { getYjsDocument, getMetadataMap } from './yjs-config';

/**
 * Event listener type
 */
type EventListener = (event: SyncEvent) => void;

/**
 * Default sync configuration
 */
const DEFAULT_SYNC_CONFIG: SyncConfig = {
  serverUrl: '/api/sync', // Cloudflare Workers endpoint
  roomName: 'baby-amalia',
  autoSync: false, // Temporarily disabled until backend is implemented
  syncInterval: 30000, // 30 seconds
  retryAttempts: 5,
  retryDelay: 1000, // 1 second initial delay
  conflictResolution: 'auto-merge', // CRDT handles this automatically
};

/**
 * Sync Manager Class
 *
 * Manages synchronization between local Yjs document and server
 */
export class SyncManager {
  private config: SyncConfig;
  private doc: Y.Doc;
  private syncStatus: SyncStatus;
  private listeners: Map<SyncEventType, Set<EventListener>>;
  private syncTimer: NodeJS.Timeout | null = null;
  private retryTimer: NodeJS.Timeout | null = null;
  private retryCount = 0;
  private pendingUpdates: Uint8Array[] = [];
  private networkStatus: NetworkStatus;
  private isDestroyed = false;

  constructor(config?: Partial<SyncConfig>) {
    this.config = { ...DEFAULT_SYNC_CONFIG, ...config };
    this.doc = getYjsDocument();
    this.listeners = new Map();
    this.networkStatus = {
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    };

    // Initialize sync status
    this.syncStatus = {
      status: this.networkStatus.online ? 'online' : 'offline',
      pendingChanges: 0,
    };

    this.initialize();
  }

  /**
   * Initialize sync manager
   */
  private initialize(): void {
    // Listen to document updates
    this.doc.on('update', this.handleDocumentUpdate.bind(this));

    // Listen to network status changes
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline.bind(this));
      window.addEventListener('offline', this.handleOffline.bind(this));

      // Listen to connection type changes (if supported)
      if ('connection' in navigator) {
        const connection = (navigator as any).connection;
        connection?.addEventListener('change', this.handleConnectionChange.bind(this));
        this.updateNetworkStatus();
      }
    }

    // Start auto-sync if enabled
    if (this.config.autoSync && this.networkStatus.online) {
      this.startAutoSync();
    }

    console.log('[SyncManager] Initialized', {
      config: this.config,
      online: this.networkStatus.online,
    });
  }

  /**
   * Handle document updates
   */
  private handleDocumentUpdate(update: Uint8Array, origin: any): void {
    // Ignore updates from sync (to prevent loops)
    if (origin === 'sync') return;

    // Add to pending updates queue
    this.pendingUpdates.push(update);
    this.syncStatus.pendingChanges = this.pendingUpdates.length;

    console.log('[SyncManager] Document updated, pending:', this.pendingUpdates.length);

    // Emit change event
    this.emit({
      type: 'change',
      timestamp: Date.now(),
      data: { pendingChanges: this.pendingUpdates.length },
    });

    // Trigger sync if online
    if (this.networkStatus.online && this.config.autoSync) {
      this.scheduleSync();
    }
  }

  /**
   * Schedule a sync (debounced)
   */
  private scheduleSync(): void {
    if (this.syncTimer) {
      clearTimeout(this.syncTimer);
    }

    this.syncTimer = setTimeout(() => {
      this.sync();
    }, 1000); // Debounce for 1 second
  }

  /**
   * Start automatic syncing
   */
  private startAutoSync(): void {
    if (this.syncTimer) return;

    this.syncTimer = setInterval(() => {
      if (this.networkStatus.online && this.pendingUpdates.length > 0) {
        this.sync();
      }
    }, this.config.syncInterval);

    console.log('[SyncManager] Auto-sync started');
  }

  /**
   * Stop automatic syncing
   */
  private stopAutoSync(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }

    console.log('[SyncManager] Auto-sync stopped');
  }

  /**
   * Perform synchronization with server
   */
  public async sync(): Promise<void> {
    // TEMPORARY: Skip sync until backend endpoint is implemented
    if (!this.config.autoSync) {
      console.log('[SyncManager] Sync disabled - backend endpoint not ready');
      return;
    }

    if (!this.networkStatus.online) {
      console.log('[SyncManager] Offline, skipping sync');
      return;
    }

    if (this.pendingUpdates.length === 0) {
      console.log('[SyncManager] No pending updates');
      return;
    }

    this.updateStatus('syncing');
    this.emit({ type: 'syncing', timestamp: Date.now() });

    try {
      // Merge all pending updates
      const mergedUpdate = this.mergePendingUpdates();

      // Send to server
      const response = await this.sendToServer(mergedUpdate);

      // Apply server updates if any
      if (response.updates && response.updates.length > 0) {
        Y.applyUpdate(this.doc, new Uint8Array(response.updates), 'sync');
      }

      // Clear pending updates
      this.pendingUpdates = [];
      this.syncStatus.pendingChanges = 0;
      this.syncStatus.lastSyncTime = Date.now();
      this.retryCount = 0;

      // Update metadata
      const metadata = getMetadataMap();
      metadata.set('lastSyncTime', Date.now());

      this.updateStatus('online');
      this.emit({ type: 'synced', timestamp: Date.now() });

      console.log('[SyncManager] Sync completed successfully');
    } catch (error) {
      console.error('[SyncManager] Sync failed:', error);
      this.handleSyncError(error as Error);
    }
  }

  /**
   * Merge all pending updates into one
   */
  private mergePendingUpdates(): Uint8Array {
    if (this.pendingUpdates.length === 0) {
      return new Uint8Array(0);
    }

    if (this.pendingUpdates.length === 1) {
      return this.pendingUpdates[0];
    }

    // Merge multiple updates
    return Y.mergeUpdates(this.pendingUpdates);
  }

  /**
   * Send updates to server
   */
  private async sendToServer(update: Uint8Array): Promise<{
    success: boolean;
    updates?: number[];
    error?: string;
  }> {
    const url = `${this.config.serverUrl}/${this.config.roomName}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
      },
      body: update,
    });

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.status} ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type');

    // Handle binary response (Yjs updates)
    if (contentType?.includes('application/octet-stream')) {
      const arrayBuffer = await response.arrayBuffer();
      return {
        success: true,
        updates: Array.from(new Uint8Array(arrayBuffer)),
      };
    }

    // Handle JSON response
    return response.json();
  }

  /**
   * Handle sync errors with retry logic
   */
  private handleSyncError(error: Error): void {
    this.updateStatus('error', error.message);
    this.emit({ type: 'error', timestamp: Date.now(), error });

    // Don't retry if sync is disabled
    if (!this.config.autoSync) {
      console.log('[SyncManager] Sync disabled, not retrying');
      this.retryCount = 0;
      return;
    }

    // Retry with exponential backoff
    if (this.retryCount < this.config.retryAttempts) {
      const delay = this.config.retryDelay * Math.pow(2, this.retryCount);
      this.retryCount++;

      console.log(
        `[SyncManager] Retrying sync in ${delay}ms (attempt ${this.retryCount}/${this.config.retryAttempts})`
      );

      this.retryTimer = setTimeout(() => {
        this.sync();
      }, delay);
    } else {
      console.error('[SyncManager] Max retry attempts reached');
      this.retryCount = 0;
    }
  }

  /**
   * Update network status from navigator.connection
   */
  private updateNetworkStatus(): void {
    if (typeof navigator === 'undefined' || !('connection' in navigator)) {
      return;
    }

    const connection = (navigator as any).connection;
    this.networkStatus = {
      online: navigator.onLine,
      effectiveType: connection?.effectiveType,
      downlink: connection?.downlink,
      rtt: connection?.rtt,
    };

    console.log('[SyncManager] Network status:', this.networkStatus);
  }

  /**
   * Handle online event
   */
  private handleOnline(): void {
    console.log('[SyncManager] Network online');
    this.networkStatus.online = true;
    this.updateStatus('online');
    this.emit({ type: 'connected', timestamp: Date.now() });

    // Resume auto-sync and sync pending changes
    if (this.config.autoSync) {
      this.startAutoSync();
      this.sync();
    }
  }

  /**
   * Handle offline event
   */
  private handleOffline(): void {
    console.log('[SyncManager] Network offline');
    this.networkStatus.online = false;
    this.updateStatus('offline');
    this.emit({ type: 'disconnected', timestamp: Date.now() });
    this.stopAutoSync();
  }

  /**
   * Handle connection type change
   */
  private handleConnectionChange(): void {
    this.updateNetworkStatus();
  }

  /**
   * Update sync status
   */
  private updateStatus(
    status: SyncStatus['status'],
    error?: string
  ): void {
    this.syncStatus.status = status;
    if (error) {
      this.syncStatus.error = error;
    } else {
      delete this.syncStatus.error;
    }
  }

  /**
   * Emit event to listeners
   */
  private emit(event: SyncEvent): void {
    const listeners = this.listeners.get(event.type);
    if (listeners) {
      listeners.forEach((listener) => listener(event));
    }
  }

  /**
   * Subscribe to sync events
   */
  public on(eventType: SyncEventType, listener: EventListener): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }

    this.listeners.get(eventType)!.add(listener);

    // Return unsubscribe function
    return () => {
      this.listeners.get(eventType)?.delete(listener);
    };
  }

  /**
   * Force sync now (bypass debounce)
   */
  public forceSyncNow(): Promise<void> {
    if (this.syncTimer) {
      clearTimeout(this.syncTimer);
      this.syncTimer = null;
    }
    return this.sync();
  }

  /**
   * Get current sync status
   */
  public getStatus(): SyncStatus {
    return { ...this.syncStatus };
  }

  /**
   * Get current network status
   */
  public getNetworkStatus(): NetworkStatus {
    return { ...this.networkStatus };
  }

  /**
   * Get pending changes count
   */
  public getPendingChangesCount(): number {
    return this.pendingUpdates.length;
  }

  /**
   * Enable auto-sync
   */
  public enableAutoSync(): void {
    this.config.autoSync = true;
    if (this.networkStatus.online) {
      this.startAutoSync();
    }
  }

  /**
   * Disable auto-sync
   */
  public disableAutoSync(): void {
    this.config.autoSync = false;
    this.stopAutoSync();

    // Cancel any pending retry timers
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }

    // Reset retry count
    this.retryCount = 0;

    console.log('[SyncManager] Auto-sync and retries disabled');
  }

  /**
   * Destroy sync manager and cleanup
   */
  public destroy(): void {
    if (this.isDestroyed) return;

    this.stopAutoSync();

    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }

    // Remove event listeners
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline.bind(this));
      window.removeEventListener('offline', this.handleOffline.bind(this));

      if ('connection' in navigator) {
        const connection = (navigator as any).connection;
        connection?.removeEventListener('change', this.handleConnectionChange.bind(this));
      }
    }

    // Clear listeners
    this.listeners.clear();

    this.isDestroyed = true;
    console.log('[SyncManager] Destroyed');
  }
}

/**
 * Create a singleton sync manager instance
 */
let syncManagerInstance: SyncManager | null = null;

/**
 * Get or create sync manager instance
 */
export function getSyncManager(config?: Partial<SyncConfig>): SyncManager {
  // During SSR, return a minimal mock sync manager
  if (typeof window === 'undefined' && !syncManagerInstance) {
    // Create a dummy instance that won't actually sync
    return new SyncManager(config);
  }

  // If autoSync config changed, destroy and recreate
  if (syncManagerInstance && config?.autoSync !== undefined &&
      syncManagerInstance.getStatus &&
      config.autoSync !== syncManagerInstance['config'].autoSync) {
    console.log('[getSyncManager] AutoSync config changed, destroying old instance');
    syncManagerInstance.destroy();
    syncManagerInstance = null;
  }

  if (!syncManagerInstance) {
    syncManagerInstance = new SyncManager(config);
  }
  return syncManagerInstance;
}

/**
 * Destroy sync manager singleton
 */
export function destroySyncManager(): void {
  if (syncManagerInstance) {
    syncManagerInstance.destroy();
    syncManagerInstance = null;
  }
}
