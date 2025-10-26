# Baby Amalia Photo Storage - Quick Start Guide

Get up and running with the photo storage system in 10 minutes.

## Prerequisites

- Cloudflare account (free tier)
- Node.js 18+ installed
- Baby Amalia project cloned

## Step 1: Create Cloudflare Resources (5 minutes)

### A. Create R2 Bucket

1. Login to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Navigate to **R2 Object Storage**
3. Click **Create bucket**
4. Name: `baby-amalia-photos`
5. Click **Create bucket**

### B. Get R2 API Credentials

1. In R2 section, click **Manage R2 API Tokens**
2. Click **Create API token**
3. Permissions: **Object Read & Write**
4. Copy and save:
   - Access Key ID
   - Secret Access Key

### C. Create D1 Database

1. Navigate to **D1 SQL Database**
2. Click **Create database**
3. Name: `baby-amalia-db`
4. Click **Create**
5. Copy the Database ID

## Step 2: Configure Environment (2 minutes)

Create `.env.local` in project root:

```env
# Copy these values from Cloudflare Dashboard

CLOUDFLARE_ACCOUNT_ID=abc123def456  # From R2 dashboard
R2_BUCKET_NAME=baby-amalia-photos
R2_ACCESS_KEY_ID=your_access_key_id_here
R2_SECRET_ACCESS_KEY=your_secret_access_key_here
R2_ENDPOINT=https://abc123def456.r2.cloudflarestorage.com

# This will be updated after Worker deployment
CLOUDFLARE_WORKER_ENDPOINT=https://baby-amalia-worker.your-subdomain.workers.dev

D1_DATABASE_ID=your_d1_database_id_here
```

## Step 3: Setup Database Schema (1 minute)

```bash
# Navigate to project directory
cd baby-amalia

# Initialize D1 database with schema
npx wrangler d1 execute baby-amalia-db --file=./lib/storage/db-schema.sql
```

Expected output:
```
🌀 Executing on baby-amalia-db (xxxxx-xxxx-xxxx):
🌀 To execute on your remote database, add a --remote flag
✅ Successfully executed SQL
```

## Step 4: Deploy Cloudflare Worker (2 minutes)

### A. Create `wrangler.toml`

Create this file in project root:

```toml
name = "baby-amalia-worker"
main = "workers/api/photos.ts"
compatibility_date = "2025-01-15"

[[r2_buckets]]
binding = "R2_BUCKET"
bucket_name = "baby-amalia-photos"

[[d1_databases]]
binding = "PHOTOS_DB"
database_name = "baby-amalia-db"
database_id = "your_d1_database_id_here"  # Replace with your DB ID
```

### B. Deploy Worker

```bash
npx wrangler deploy
```

Expected output:
```
⛅️ wrangler 3.x.x
------------------
Uploaded baby-amalia-worker
Published baby-amalia-worker
  https://baby-amalia-worker.your-subdomain.workers.dev
```

### C. Update Environment

Copy the Worker URL and update `.env.local`:

```env
CLOUDFLARE_WORKER_ENDPOINT=https://baby-amalia-worker.your-subdomain.workers.dev
```

## Step 5: Install Dependencies & Run (1 minute)

```bash
# Install required packages
npm install nanoid

# Start development server
npm run dev
```

Navigate to: `http://localhost:3000/photos`

## Verify Installation

### Test Upload

1. Open `http://localhost:3000/photos`
2. Click **Upload Photos**
3. Select a photo
4. Watch the compression progress
5. Photo should appear in gallery

### Check Storage

```bash
# View R2 bucket contents
npx wrangler r2 object list baby-amalia-photos

# View D1 data
npx wrangler d1 execute baby-amalia-db --command "SELECT * FROM photos"
```

## Common Issues & Fixes

### Issue: "R2 bucket not found"

**Fix:** Verify bucket name in `.env.local` matches exactly:
```bash
npx wrangler r2 bucket list
```

### Issue: "D1 database not accessible"

**Fix:** Check database ID is correct:
```bash
npx wrangler d1 list
```

### Issue: "Upload fails with 500 error"

**Fix:** Check Worker logs:
```bash
npx wrangler tail baby-amalia-worker
```

Then try uploading again to see real-time logs.

### Issue: "CORS error in browser"

**Fix:** Add CORS headers to Worker (already in code) or check R2 bucket settings.

### Issue: "Images not loading"

**Fix:** Verify Worker endpoint in `.env.local`:
```bash
curl https://your-worker.workers.dev/api/photos/test
```

## Next Steps

### 1. Customize Image Sizes

Edit `lib/storage/image-processor.ts`:

```typescript
export const IMAGE_PRESETS = {
  thumb: { maxWidth: 200, maxHeight: 200, quality: 0.8 },  // Increase size
  medium: { maxWidth: 800, maxHeight: 800, quality: 0.8 }, // Higher quality
  full: { maxWidth: 2400, maxHeight: 2400, quality: 0.75 },// Larger full size
};
```

### 2. Add Authentication

Protect routes in `app/api/photos/upload/route.ts`:

```typescript
import { auth } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  // ... rest of upload logic
}
```

### 3. Enable Custom Domain

Configure custom domain for R2 in Cloudflare Dashboard:

1. R2 > Settings > Public Access
2. Add custom domain: `photos.yourdomain.com`
3. Update `.env.local`:
   ```env
   R2_PUBLIC_DOMAIN=https://photos.yourdomain.com
   ```

### 4. Monitor Usage

Create a storage dashboard:

```typescript
import { getStorageUsage, estimateRemainingCapacity } from '@/lib/storage/r2-client';

// In your component
const usage = await getStorageUsage(babyId);
const capacity = estimateRemainingCapacity(usage.totalSize);

console.log(`Used: ${capacity.usedGB} GB / ${capacity.totalGB} GB`);
console.log(`Photos remaining: ${capacity.estimatedPhotosRemaining}`);
```

### 5. Add Rate Limiting

In `workers/api/photos.ts`:

```typescript
// Simple rate limiting (1000 uploads per hour per IP)
const rateLimitKey = `upload:${clientIp}`;
const count = await env.RATE_LIMITER.get(rateLimitKey);

if (count && parseInt(count) > 1000) {
  return new Response('Rate limit exceeded', { status: 429 });
}

await env.RATE_LIMITER.put(rateLimitKey,
  String((count ? parseInt(count) : 0) + 1),
  { expirationTtl: 3600 }
);
```

## Testing Checklist

- [ ] Upload single photo successfully
- [ ] Upload multiple photos (5+)
- [ ] View photos in gallery
- [ ] Click photo to open lightbox
- [ ] Download photo from lightbox
- [ ] Delete photo
- [ ] Filter by year/month
- [ ] Filter by tags
- [ ] Check mobile responsive design
- [ ] Verify compression (check file sizes in R2)
- [ ] Test slow network (throttle in DevTools)
- [ ] Test error handling (disconnect internet mid-upload)

## Performance Benchmarks

Expected performance on good connection:

| Operation | Time | Notes |
|-----------|------|-------|
| Compress 5MB photo | 1.5-2s | Client-side |
| Upload 555KB | 1-3s | Depends on connection |
| Gallery load (50 photos) | <1s | Thumbnails only |
| Full photo load | 0.5-1s | 500KB full size |

## Resources

- [Storage Optimization Guide](./storage-optimization-guide.md)
- [Upload Flow Diagram](./upload-flow-diagram.md)
- [Complete README](./PHOTO_STORAGE_README.md)
- [Cloudflare R2 Docs](https://developers.cloudflare.com/r2/)
- [Cloudflare D1 Docs](https://developers.cloudflare.com/d1/)
- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)

## Support

Stuck? Check these in order:

1. **Browser Console** - Check for JavaScript errors
2. **Network Tab** - Look for failed requests
3. **Worker Logs** - Run `npx wrangler tail`
4. **R2 Dashboard** - Verify files are uploading
5. **D1 Dashboard** - Check metadata is stored

Still stuck? File an issue with:
- Error message
- Browser console screenshot
- Worker logs (if available)
- Steps to reproduce

---

**Congratulations!** You now have a production-ready photo storage system. Upload your first baby photo and watch the magic happen!
