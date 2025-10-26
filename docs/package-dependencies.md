# Package Dependencies for Yjs CRDT

## Required Dependencies

Add these to your `package.json`:

```json
{
  "dependencies": {
    "yjs": "^13.6.10",
    "y-indexeddb": "^9.0.12"
  }
}
```

## Installation Commands

### Using npm

```bash
npm install yjs y-indexeddb
```

### Using yarn

```bash
yarn add yjs y-indexeddb
```

### Using pnpm

```bash
pnpm add yjs y-indexeddb
```

## Peer Dependencies

These are likely already in your Next.js project:

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "next": "^14.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0"
  }
}
```

## Optional Dependencies (for Enhanced Features)

### WebSocket Provider (Real-time Sync)

If you want WebSocket-based real-time sync instead of HTTP polling:

```bash
npm install y-websocket
```

```json
{
  "dependencies": {
    "y-websocket": "^1.5.0"
  }
}
```

### WebRTC Provider (P2P Sync)

For peer-to-peer synchronization:

```bash
npm install y-webrtc
```

```json
{
  "dependencies": {
    "y-webrtc": "^10.2.5"
  }
}
```

### Protocols (for Server-side)

For Node.js server or Cloudflare Workers with WebSocket:

```bash
npm install y-protocols
```

```json
{
  "dependencies": {
    "y-protocols": "^1.0.6"
  }
}
```

## Complete package.json Example

```json
{
  "name": "baby-amalia",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "next": "^14.0.0",
    "yjs": "^13.6.10",
    "y-indexeddb": "^9.0.12"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0",
    "eslint": "^8.0.0",
    "eslint-config-next": "^14.0.0"
  }
}
```

## TypeScript Configuration

Ensure your `tsconfig.json` includes:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

## Browser Compatibility

Yjs and IndexedDB work in all modern browsers:

- Chrome/Edge: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Full support (iOS 10+)
- Opera: ✅ Full support

### Required Browser APIs

- **IndexedDB**: For local persistence
- **WebSocket** (optional): For real-time sync
- **Uint8Array**: For binary data
- **localStorage**: For device ID

## Bundle Size

Approximate sizes (gzipped):

- `yjs`: ~50 KB
- `y-indexeddb`: ~5 KB
- **Total**: ~55 KB

This is quite small for offline-first sync capabilities!

## CDN Usage (Not Recommended for Production)

For quick prototyping:

```html
<script src="https://cdn.jsdelivr.net/npm/yjs@13/dist/yjs.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/y-indexeddb@9/dist/y-indexeddb.min.js"></script>
```

However, use npm packages for production builds with Next.js.

## Verification

After installation, verify the packages:

```bash
npm list yjs y-indexeddb
```

Expected output:

```
baby-amalia@0.1.0
├── y-indexeddb@9.0.12
└── yjs@13.6.10
```

## Troubleshooting Installation

### Issue: Module not found

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Issue: Type errors

```bash
# Install type definitions
npm install --save-dev @types/node
```

### Issue: Build errors in Next.js

Add to `next.config.js`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    };
    return config;
  },
};

module.exports = nextConfig;
```

## Upgrading Packages

```bash
# Check for updates
npm outdated

# Update specific package
npm update yjs
npm update y-indexeddb

# Or update all
npm update
```

## Development vs Production

### Development

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
npm start
```

The production build will:
- Tree-shake unused code
- Minify JavaScript
- Optimize bundle size

## Environment Variables

Create `.env.local` for sync configuration:

```env
# Sync server URL
NEXT_PUBLIC_SYNC_URL=https://your-worker.workers.dev/api/sync

# Sync configuration
NEXT_PUBLIC_SYNC_INTERVAL=30000
NEXT_PUBLIC_AUTO_SYNC=true
```

Use in code:

```typescript
const syncConfig = {
  serverUrl: process.env.NEXT_PUBLIC_SYNC_URL || '/api/sync',
  syncInterval: parseInt(process.env.NEXT_PUBLIC_SYNC_INTERVAL || '30000'),
  autoSync: process.env.NEXT_PUBLIC_AUTO_SYNC === 'true',
};
```

## License Information

Both packages are MIT licensed:

- **yjs**: MIT License
- **y-indexeddb**: MIT License

Compatible with commercial use, modification, and distribution.
