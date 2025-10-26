# Yjs CRDT Implementation - Usage Guide

## Overview

Baby Amalia uses Yjs (a CRDT framework) with IndexedDB for offline-first, multi-device synchronization. This implementation provides:

- **Offline-first**: All data stored locally in IndexedDB
- **Conflict-free**: Automatic conflict resolution using CRDTs
- **Real-time sync**: Bidirectional sync with Cloudflare Workers
- **Optimistic updates**: Instant UI feedback
- **Auto-retry**: Exponential backoff for failed syncs

## Installation

Install required dependencies:

```bash
npm install yjs y-indexeddb
# or
yarn add yjs y-indexeddb
```

## Architecture

```
┌─────────────────┐
│  React Components │
└────────┬────────┘
         │ useYjsSync()
┌────────▼────────┐
│  Yjs Document   │ ◄──► IndexedDB (Local)
│   (In-Memory)   │
└────────┬────────┘
         │
┌────────▼────────┐
│  Sync Manager   │ ◄──► Cloudflare Workers
└─────────────────┘      (Remote Server)
```

## Quick Start

### 1. Initialize Yjs in Your App

```typescript
// app/layout.tsx or app/providers.tsx
import { useEffect } from 'react';
import { initializeYjsDocument } from '@/lib/crdt/yjs-config';
import { getSyncManager } from '@/lib/crdt/sync-manager';

export function AppProviders({ children }) {
  useEffect(() => {
    // Initialize Yjs document on app startup
    const initialize = async () => {
      try {
        await initializeYjsDocument();

        // Start sync manager
        const syncManager = getSyncManager({
          serverUrl: '/api/sync',
          autoSync: true,
          syncInterval: 30000, // 30 seconds
        });

        console.log('Yjs initialized successfully');
      } catch (error) {
        console.error('Failed to initialize Yjs:', error);
      }
    };

    initialize();
  }, []);

  return <>{children}</>;
}
```

### 2. Use in Components

```typescript
// components/baby-tracker.tsx
import { useYjsSync } from '@/hooks/use-yjs-sync';

export function BabyTracker() {
  const {
    babies,
    trackingEntries,
    addBaby,
    addTrackingEntry,
    syncStatus,
    isOnline,
    isSyncing,
  } = useYjsSync();

  const handleAddFeeding = () => {
    addTrackingEntry({
      type: 'bottle',
      babyId: babies[0].id,
      startTime: Date.now(),
      volumeMl: 120,
      foodType: 'formula',
    });
  };

  return (
    <div>
      <div className="sync-status">
        {isSyncing ? '🔄 Syncing...' : isOnline ? '✅ Online' : '⚠️ Offline'}
        {syncStatus.pendingChanges > 0 && (
          <span>{syncStatus.pendingChanges} pending</span>
        )}
      </div>

      <button onClick={handleAddFeeding}>Add Feeding</button>

      <ul>
        {trackingEntries.map((entry) => (
          <li key={entry.id}>{/* Render entry */}</li>
        ))}
      </ul>
    </div>
  );
}
```

### 3. Specialized Hooks

#### Track Only Babies

```typescript
import { useBabies } from '@/hooks/use-yjs-sync';

export function BabySelector() {
  const { babies, addBaby, updateBaby, deleteBaby } = useBabies();

  const handleAddBaby = () => {
    addBaby({
      name: 'Emma',
      birthDate: Date.now(),
      gender: 'female',
      parentIds: ['user-123'],
    });
  };

  return (
    <select>
      {babies.map((baby) => (
        <option key={baby.id} value={baby.id}>
          {baby.name}
        </option>
      ))}
    </select>
  );
}
```

#### Track Entries for Specific Baby

```typescript
import { useTrackingEntries } from '@/hooks/use-yjs-sync';

export function BabyTimeline({ babyId }: { babyId: string }) {
  const { trackingEntries, addTrackingEntry } = useTrackingEntries(babyId);

  const feedingEntries = trackingEntries.filter(
    (entry) => entry.type === 'bottle' || entry.type === 'breastfeeding'
  );

  return (
    <div>
      <h2>Feeding History</h2>
      {feedingEntries.map((entry) => (
        <div key={entry.id}>{/* Render feeding entry */}</div>
      ))}
    </div>
  );
}
```

#### Monitor Sync Status Only

```typescript
import { useSyncStatus } from '@/hooks/use-yjs-sync';

export function SyncIndicator() {
  const { syncStatus, isOnline, isSyncing, forceSync } = useSyncStatus();

  return (
    <div className="sync-indicator">
      <span className={isOnline ? 'online' : 'offline'}>
        {isOnline ? '🟢' : '🔴'} {syncStatus.status}
      </span>

      {isSyncing && <span>Syncing...</span>}

      {syncStatus.pendingChanges > 0 && (
        <span>{syncStatus.pendingChanges} changes pending</span>
      )}

      <button onClick={forceSync}>Force Sync</button>
    </div>
  );
}
```

## CRUD Operations

### Adding Entries

```typescript
// Add a baby
const babyId = addBaby({
  name: 'Oliver',
  birthDate: new Date('2024-01-15').getTime(),
  gender: 'male',
  parentIds: ['user-123'],
});

// Add bottle feeding
const feedingId = addTrackingEntry({
  type: 'bottle',
  babyId: babyId,
  startTime: Date.now(),
  endTime: Date.now() + 600000, // 10 minutes
  volumeMl: 150,
  foodType: 'breast_milk',
  notes: 'Fed well',
});

// Add diaper change
const diaperId = addTrackingEntry({
  type: 'diaper',
  babyId: babyId,
  timestamp: Date.now(),
  diaperType: 'both',
  rash: false,
});

// Add sleep entry
const sleepId = addTrackingEntry({
  type: 'sleep',
  babyId: babyId,
  startTime: Date.now(),
  quality: 'good',
  location: 'crib',
});
```

### Updating Entries

```typescript
// Update baby info
updateBaby(babyId, {
  photoUrl: 'https://example.com/photo.jpg',
});

// Update feeding entry (e.g., mark as complete)
updateTrackingEntry(feedingId, {
  endTime: Date.now(),
  notes: 'Finished entire bottle',
});

// Update sleep entry (mark as ended)
updateTrackingEntry(sleepId, {
  endTime: Date.now(),
  quality: 'excellent',
});
```

### Deleting Entries

```typescript
// Soft delete (recommended - maintains history)
deleteBaby(babyId);
deleteTrackingEntry(feedingId);
```

## Advanced Features

### Manual Sync Control

```typescript
import { getSyncManager } from '@/lib/crdt/sync-manager';

// Get sync manager
const syncManager = getSyncManager();

// Force sync immediately
await syncManager.forceSyncNow();

// Enable/disable auto-sync
syncManager.enableAutoSync();
syncManager.disableAutoSync();

// Get status
const status = syncManager.getStatus();
console.log('Pending changes:', status.pendingChanges);

// Get network status
const network = syncManager.getNetworkStatus();
console.log('Connection:', network.effectiveType, network.downlink);
```

### Listen to Sync Events

```typescript
import { getSyncManager } from '@/lib/crdt/sync-manager';

const syncManager = getSyncManager();

// Listen to sync events
const unsubscribe = syncManager.on('synced', (event) => {
  console.log('Sync completed at:', event.timestamp);
});

syncManager.on('error', (event) => {
  console.error('Sync error:', event.error);
  // Show user notification
});

syncManager.on('connected', () => {
  console.log('Back online!');
});

syncManager.on('disconnected', () => {
  console.log('Gone offline');
});

// Cleanup
unsubscribe();
```

### Export/Import Data

```typescript
import {
  exportDocumentState,
  importDocumentState,
} from '@/lib/crdt/yjs-config';

// Export for backup
const state = exportDocumentState();
const json = JSON.stringify(state);
localStorage.setItem('backup', json);

// Import from backup
const backup = JSON.parse(localStorage.getItem('backup'));
importDocumentState(backup);
```

### Clear All Data

```typescript
import { clearYjsDocument } from '@/lib/crdt/yjs-config';

// USE WITH CAUTION - deletes all local data
clearYjsDocument();
```

## Cloudflare Workers Backend

Create a Cloudflare Worker to handle sync:

```typescript
// workers/sync.ts
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const roomName = url.pathname.split('/').pop();

    if (request.method === 'POST') {
      // Receive updates from client
      const update = await request.arrayBuffer();

      // Store in Durable Objects or KV
      await env.YJS_STORE.put(
        `${roomName}:latest`,
        new Uint8Array(update)
      );

      // Send back any server updates
      const serverUpdate = await env.YJS_STORE.get(
        `${roomName}:latest`,
        'arrayBuffer'
      );

      return new Response(serverUpdate, {
        headers: {
          'Content-Type': 'application/octet-stream',
        },
      });
    }

    return new Response('Method not allowed', { status: 405 });
  },
};
```

## Data Flow

### Adding an Entry (Offline)

```
User clicks "Add Feeding"
    ↓
addTrackingEntry() called
    ↓
Entry added to Yjs Array (in-memory)
    ↓
Yjs triggers update event
    ↓
IndexedDB persists change (local)
    ↓
SyncManager queues update
    ↓
UI updates immediately (optimistic)
    ↓
[Waiting for network...]
```

### Syncing When Online

```
Network comes online
    ↓
SyncManager detects online event
    ↓
Merges all pending updates
    ↓
Sends to Cloudflare Workers
    ↓
Receives server updates
    ↓
Applies server updates to Yjs Doc
    ↓
CRDT automatically resolves conflicts
    ↓
UI updates if needed
    ↓
IndexedDB persists merged state
```

## Conflict Resolution

Yjs automatically handles conflicts using CRDT algorithms:

### Example: Two Devices Edit Same Baby

**Device A (Offline):**
```typescript
updateBaby('baby-1', { name: 'Emma Rose' });
```

**Device B (Offline):**
```typescript
updateBaby('baby-1', { photoUrl: 'photo.jpg' });
```

**When Both Sync:**
```typescript
// Final state (automatically merged):
{
  id: 'baby-1',
  name: 'Emma Rose',      // From Device A
  photoUrl: 'photo.jpg',  // From Device B
  updatedAt: [latest timestamp]
}
```

### Example: Concurrent Array Insertions

**Device A:**
```typescript
addTrackingEntry({ type: 'bottle', startTime: 100 });
```

**Device B:**
```typescript
addTrackingEntry({ type: 'diaper', timestamp: 105 });
```

**After Sync:**
Both entries exist in the array, no data loss.

## Best Practices

1. **Always use the hooks** - Don't access Yjs directly in components
2. **Enable optimistic updates** - For better UX
3. **Handle errors gracefully** - Network issues are common
4. **Show sync status** - Let users know when offline
5. **Test offline scenarios** - Use Chrome DevTools Network tab
6. **Backup data periodically** - Use export functionality
7. **Monitor pending changes** - Warn users before closing app

## Troubleshooting

### Sync Not Working

```typescript
// Check sync manager status
const syncManager = getSyncManager();
console.log('Status:', syncManager.getStatus());
console.log('Network:', syncManager.getNetworkStatus());
console.log('Pending:', syncManager.getPendingChangesCount());

// Force sync
await syncManager.forceSyncNow();
```

### IndexedDB Not Persisting

```typescript
// Check IndexedDB status
import { getIndexedDBStatus } from '@/lib/crdt/yjs-config';

const status = getIndexedDBStatus();
console.log('IndexedDB synced:', status.synced);
```

### Data Not Updating in UI

```typescript
// Verify observers are working
import { getDocumentStats } from '@/lib/crdt/yjs-config';

const stats = getDocumentStats();
console.log('Document stats:', stats);
```

## Performance Tips

1. **Batch operations** - Use `doc.transact()` for multiple updates
2. **Filter in queries** - Don't load all data if you only need some
3. **Debounce sync** - Already built-in (1 second)
4. **Limit array size** - Archive old entries periodically
5. **Use soft deletes** - Better for sync than hard deletes

## Security Considerations

1. **Authenticate sync requests** - Add auth tokens to sync API
2. **Validate data** - Server should validate all updates
3. **Encrypt sensitive data** - Before storing in IndexedDB
4. **Rate limit sync** - Prevent abuse
5. **Audit logs** - Track who changed what

## Migration from Non-CRDT System

```typescript
// Import existing data
import { importDocumentState } from '@/lib/crdt/yjs-config';

const legacyData = await fetch('/api/legacy-data').then(r => r.json());

const yjsState = {
  babies: legacyData.babies.reduce((acc, baby) => {
    acc[baby.id] = {
      ...baby,
      createdAt: new Date(baby.createdAt).getTime(),
      updatedAt: new Date(baby.updatedAt).getTime(),
    };
    return acc;
  }, {}),
  trackingEntries: legacyData.entries.map(entry => ({
    ...entry,
    createdAt: new Date(entry.createdAt).getTime(),
    updatedAt: new Date(entry.updatedAt).getTime(),
  })),
};

importDocumentState(yjsState);
```

## Testing

```typescript
// Mock in tests
jest.mock('@/lib/crdt/yjs-config', () => ({
  initializeYjsDocument: jest.fn(),
  getYjsDocument: jest.fn(),
  getBabiesMap: jest.fn(() => new Map()),
  getTrackingEntriesArray: jest.fn(() => []),
}));

// Test component
import { render, fireEvent } from '@testing-library/react';
import { BabyTracker } from './baby-tracker';

test('adds feeding entry', () => {
  const { getByText } = render(<BabyTracker />);
  fireEvent.click(getByText('Add Feeding'));
  // Assert...
});
```

## Resources

- [Yjs Documentation](https://docs.yjs.dev/)
- [CRDT Explained](https://crdt.tech/)
- [IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [Cloudflare Workers](https://workers.cloudflare.com/)
