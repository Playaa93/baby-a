# Yjs CRDT Quick Start Guide

## 1. Install Dependencies (1 minute)

```bash
npm install yjs y-indexeddb
```

## 2. Initialize in Your App (2 minutes)

```typescript
// app/providers.tsx
import { useEffect } from 'react';
import { initializeYjsDocument } from '@/lib/crdt/yjs-config';
import { getSyncManager } from '@/lib/crdt/sync-manager';

export function AppProviders({ children }) {
  useEffect(() => {
    const init = async () => {
      // Initialize Yjs with IndexedDB
      await initializeYjsDocument();

      // Start sync manager
      getSyncManager({
        serverUrl: '/api/sync',
        autoSync: true,
        syncInterval: 30000, // 30 seconds
      });

      console.log('✅ Offline-first sync ready!');
    };

    init();
  }, []);

  return <>{children}</>;
}
```

## 3. Use in Components (3 minutes)

```typescript
// components/baby-tracker.tsx
import { useYjsSync } from '@/hooks/use-yjs-sync';

export function BabyTracker() {
  const {
    babies,
    trackingEntries,
    addBaby,
    addTrackingEntry,
    isOnline,
    isSyncing,
  } = useYjsSync();

  const handleAddBaby = () => {
    addBaby({
      name: 'Emma',
      birthDate: Date.now(),
      parentIds: ['user-123'],
    });
  };

  const handleAddFeeding = () => {
    addTrackingEntry({
      type: 'bottle',
      babyId: babies[0]?.id,
      startTime: Date.now(),
      volumeMl: 120,
      foodType: 'formula',
    });
  };

  return (
    <div>
      {/* Sync Status */}
      <div className="sync-indicator">
        {isSyncing ? '🔄 Syncing...' :
         isOnline ? '🟢 Online' : '🔴 Offline'}
      </div>

      {/* Actions */}
      <button onClick={handleAddBaby}>Add Baby</button>
      <button onClick={handleAddFeeding}>Add Feeding</button>

      {/* Data Display */}
      <ul>
        {trackingEntries.map(entry => (
          <li key={entry.id}>{/* Render entry */}</li>
        ))}
      </ul>
    </div>
  );
}
```

## 4. Common Operations

### Add Baby
```typescript
const { addBaby } = useYjsSync();

const babyId = addBaby({
  name: 'Oliver',
  birthDate: new Date('2024-01-15').getTime(),
  gender: 'male',
  parentIds: ['user-123'],
});
```

### Add Feeding
```typescript
const { addTrackingEntry } = useYjsSync();

addTrackingEntry({
  type: 'bottle',
  babyId: 'baby-123',
  startTime: Date.now(),
  volumeMl: 150,
  foodType: 'breast_milk',
  notes: 'Fed well',
});
```

### Add Diaper Change
```typescript
addTrackingEntry({
  type: 'diaper',
  babyId: 'baby-123',
  timestamp: Date.now(),
  diaperType: 'wet',
  rash: false,
});
```

### Add Sleep Entry
```typescript
addTrackingEntry({
  type: 'sleep',
  babyId: 'baby-123',
  startTime: Date.now(),
  quality: 'good',
  location: 'crib',
});
```

### Update Entry
```typescript
const { updateBaby, updateTrackingEntry } = useYjsSync();

updateBaby('baby-123', {
  photoUrl: 'https://example.com/photo.jpg',
});

updateTrackingEntry('entry-123', {
  endTime: Date.now(),
  notes: 'Finished',
});
```

### Delete Entry
```typescript
const { deleteBaby, deleteTrackingEntry } = useYjsSync();

deleteBaby('baby-123'); // Soft delete
deleteTrackingEntry('entry-123'); // Soft delete
```

## 5. Specialized Hooks

### Track Only Babies
```typescript
import { useBabies } from '@/hooks/use-yjs-sync';

const { babies, addBaby, updateBaby } = useBabies();
```

### Track Entries for Specific Baby
```typescript
import { useTrackingEntries } from '@/hooks/use-yjs-sync';

const { trackingEntries, addTrackingEntry } = useTrackingEntries('baby-123');
```

### Monitor Sync Status
```typescript
import { useSyncStatus } from '@/hooks/use-yjs-sync';

const { syncStatus, isOnline, forceSync } = useSyncStatus();
```

## 6. Sync Status Component

```typescript
import { useSyncStatus } from '@/hooks/use-yjs-sync';

export function SyncIndicator() {
  const { syncStatus, isOnline, isSyncing, forceSync } = useSyncStatus();

  return (
    <div className="flex items-center gap-2 p-2 bg-gray-100 rounded">
      <div className={`w-2 h-2 rounded-full ${
        isOnline ? 'bg-green-500' : 'bg-red-500'
      }`} />

      <span className="text-sm">
        {isSyncing ? 'Syncing...' :
         isOnline ? 'Online' : 'Offline'}
      </span>

      {syncStatus.pendingChanges > 0 && (
        <span className="text-xs text-gray-500">
          {syncStatus.pendingChanges} pending
        </span>
      )}

      {!isOnline && (
        <button
          onClick={forceSync}
          className="text-xs text-blue-500 hover:underline"
        >
          Retry
        </button>
      )}
    </div>
  );
}
```

## 7. Setup Cloudflare Worker (Backend)

```typescript
// workers/sync.ts
export default {
  async fetch(request: Request, env: Env) {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    // Get room name from URL
    const url = new URL(request.url);
    const roomName = url.pathname.split('/').pop();

    // Receive update from client
    const update = await request.arrayBuffer();

    // Store in KV or Durable Objects
    await env.YJS_STORE.put(
      `${roomName}:latest`,
      new Uint8Array(update)
    );

    // Send back server state (if any)
    const serverState = await env.YJS_STORE.get(
      `${roomName}:latest`,
      'arrayBuffer'
    );

    return new Response(serverState || new Uint8Array(0), {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Access-Control-Allow-Origin': '*',
      },
    });
  },
};
```

## 8. Test Offline Functionality

1. Open Chrome DevTools
2. Go to Network tab
3. Set to "Offline"
4. Add entries (they still work!)
5. Set back to "Online"
6. Watch automatic sync happen

## 9. Environment Variables

```env
# .env.local
NEXT_PUBLIC_SYNC_URL=/api/sync
NEXT_PUBLIC_SYNC_INTERVAL=30000
NEXT_PUBLIC_AUTO_SYNC=true
```

## 10. File Structure

```
baby-amalia/
├── lib/
│   └── crdt/
│       ├── types.ts          # TypeScript types
│       ├── yjs-config.ts     # Yjs initialization
│       └── sync-manager.ts   # Sync logic
├── hooks/
│   └── use-yjs-sync.ts       # React hooks
└── docs/
    ├── yjs-crdt-usage.md     # Full guide
    └── package-dependencies.md
```

## Key Features

✅ **Offline-First**: Works without internet
✅ **Auto-Sync**: Syncs when online
✅ **Conflict-Free**: CRDT handles conflicts
✅ **Type-Safe**: Full TypeScript support
✅ **Real-Time**: Live updates across devices
✅ **Optimistic UI**: Instant feedback

## Troubleshooting

### Data not syncing?
```typescript
import { getSyncManager } from '@/lib/crdt/sync-manager';

const syncManager = getSyncManager();
console.log('Status:', syncManager.getStatus());
console.log('Network:', syncManager.getNetworkStatus());
console.log('Pending:', syncManager.getPendingChangesCount());

// Force sync
await syncManager.forceSyncNow();
```

### UI not updating?
- Check if hooks are used correctly
- Verify Yjs document is initialized
- Check browser console for errors

### IndexedDB issues?
```typescript
import { getIndexedDBStatus } from '@/lib/crdt/yjs-config';

const status = getIndexedDBStatus();
console.log('IndexedDB synced:', status.synced);
```

## Next Steps

1. ✅ Install dependencies
2. ✅ Initialize in app
3. ✅ Create baby tracker component
4. ✅ Add sync status indicator
5. ✅ Deploy Cloudflare Worker
6. ✅ Test offline functionality
7. ✅ Test multi-device sync

## Resources

- 📖 [Full Usage Guide](./yjs-crdt-usage.md)
- 📦 [Package Dependencies](./package-dependencies.md)
- 📋 [Implementation Summary](./CRDT_IMPLEMENTATION_SUMMARY.md)
- 🌐 [Yjs Docs](https://docs.yjs.dev/)
- ⚡ [Cloudflare Workers](https://workers.cloudflare.com/)

---

**That's it!** You now have offline-first sync in Baby Amalia. 🎉
