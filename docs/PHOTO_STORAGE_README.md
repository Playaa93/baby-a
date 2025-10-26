# Baby Amalia Photo Storage Implementation

Complete Cloudflare R2 photo storage system with client-side compression, multi-size generation, and optimized delivery.

## Overview

This implementation provides a production-ready photo storage solution that maximizes Cloudflare R2's 10GB free tier to store approximately 1,000-1,500 high-quality photos through intelligent compression and multi-size generation.

## Features

- Client-side image compression (90% size reduction)
- Multi-size generation (thumb, medium, full)
- WebP format conversion for optimal compression
- Drag-and-drop upload with progress tracking
- Lazy loading gallery with masonry layout
- Lightbox viewer with download/share
- Timeline and grid views
- Tag-based filtering
- EXIF data preservation
- Responsive design

## Architecture

### Storage Structure

```
R2 Bucket: baby-amalia-photos/
├── babies/
│   └── {baby_id}/
│       └── photos/
│           └── {year}/
│               └── {month}/
│                   ├── {photo_id}_thumb.webp (150px, ~5KB)
│                   ├── {photo_id}_medium.webp (600px, ~50KB)
│                   └── {photo_id}_full.webp (1920px, ~500KB)
```

### Technology Stack

- **Storage:** Cloudflare R2 (S3-compatible)
- **Database:** Cloudflare D1 (SQLite)
- **Processing:** Browser Canvas API (client-side)
- **API:** Cloudflare Workers + Next.js API Routes
- **Format:** WebP (70-75% quality)
- **Framework:** Next.js 14 + React

## File Structure

```
baby-amalia/
├── lib/
│   ├── types/
│   │   └── photo.ts                    # TypeScript types
│   └── storage/
│       ├── r2-client.ts                # R2 upload/download/delete
│       ├── image-processor.ts          # Client-side compression
│       ├── db-schema.sql               # D1 database schema
│       └── env.example                 # Environment variables template
├── workers/
│   └── api/
│       └── photos.ts                   # Cloudflare Workers API
├── app/
│   ├── api/
│   │   └── photos/
│   │       └── upload/
│   │           └── route.ts            # Next.js upload endpoint
│   └── (dashboard)/
│       └── photos/
│           └── page.tsx                # Photo gallery page
├── components/
│   └── photos/
│       ├── photo-uploader.tsx          # Upload component
│       └── photo-gallery.tsx           # Gallery component
├── hooks/
│   └── use-photo-upload.ts             # Upload hook with queue
└── docs/
    ├── storage-optimization-guide.md   # Optimization strategies
    ├── upload-flow-diagram.md          # Complete flow diagram
    └── PHOTO_STORAGE_README.md         # This file
```

## Setup Instructions

### 1. Cloudflare Configuration

#### Create R2 Bucket

```bash
# Via Cloudflare Dashboard
# 1. Go to R2 Object Storage
# 2. Create bucket: "baby-amalia-photos"
# 3. Note the bucket endpoint

# Or via Wrangler CLI
npx wrangler r2 bucket create baby-amalia-photos
```

#### Create R2 API Tokens

```bash
# Cloudflare Dashboard > R2 > Manage R2 API Tokens
# Create token with permissions:
# - Object Read & Write
# Save: Access Key ID and Secret Access Key
```

#### Create D1 Database

```bash
# Create database
npx wrangler d1 create baby-amalia-db

# Run schema
npx wrangler d1 execute baby-amalia-db --file=./lib/storage/db-schema.sql

# Or via Dashboard
# 1. Go to D1 Database
# 2. Create database: "baby-amalia-db"
# 3. Copy schema from lib/storage/db-schema.sql
```

### 2. Environment Variables

Copy `lib/storage/env.example` to `.env.local`:

```bash
cp lib/storage/env.example .env.local
```

Fill in your values:

```env
# Cloudflare Account
CLOUDFLARE_ACCOUNT_ID=your_account_id_here

# R2 Configuration
R2_BUCKET_NAME=baby-amalia-photos
R2_ACCESS_KEY_ID=your_access_key_id
R2_SECRET_ACCESS_KEY=your_secret_access_key
R2_ENDPOINT=https://your-account-id.r2.cloudflarestorage.com

# Workers
CLOUDFLARE_WORKER_ENDPOINT=https://worker.baby-amalia.com

# D1
D1_DATABASE_ID=your_d1_database_id
```

### 3. Deploy Cloudflare Workers

```bash
# Create wrangler.toml
cat > wrangler.toml <<EOF
name = "baby-amalia-worker"
main = "workers/api/photos.ts"
compatibility_date = "2025-01-15"

[[r2_buckets]]
binding = "R2_BUCKET"
bucket_name = "baby-amalia-photos"

[[d1_databases]]
binding = "PHOTOS_DB"
database_name = "baby-amalia-db"
database_id = "your_d1_database_id"
EOF

# Deploy
npx wrangler deploy
```

### 4. Install Dependencies

```bash
npm install nanoid
# or
pnpm add nanoid
```

### 5. Run Development Server

```bash
npm run dev
# Navigate to http://localhost:3000/photos
```

## Usage

### Upload Photos

```tsx
import { usePhotoUpload } from '@/hooks/use-photo-upload';
import { PhotoUploader } from '@/components/photos/photo-uploader';

function MyComponent() {
  const { uploadFiles, queue, cancelUpload, retryUpload } = usePhotoUpload({
    babyId: 'baby-123',
    onSuccess: (photoId) => console.log('Uploaded:', photoId),
    onError: (error) => console.error('Error:', error),
  });

  return (
    <PhotoUploader
      onFilesSelected={(files) => uploadFiles(files)}
      uploadQueue={queue.map(item => item.progress)}
      onCancelUpload={cancelUpload}
      onRetryUpload={retryUpload}
    />
  );
}
```

### Display Gallery

```tsx
import { PhotoGallery } from '@/components/photos/photo-gallery';

function GalleryPage() {
  const [photos, setPhotos] = useState<PhotoMetadata[]>([]);

  useEffect(() => {
    fetch('/api/photos/baby/baby-123')
      .then(res => res.json())
      .then(data => setPhotos(data.photos));
  }, []);

  return (
    <PhotoGallery
      photos={photos}
      onPhotoDelete={(photoId) => deletePhoto(photoId)}
    />
  );
}
```

### Direct API Usage

```typescript
// Upload photo
const formData = new FormData();
formData.append('thumb', thumbBlob);
formData.append('medium', mediumBlob);
formData.append('full', fullBlob);
formData.append('metadata', JSON.stringify(metadata));

const response = await fetch('/api/photos/upload', {
  method: 'POST',
  body: formData,
});

// Get photo
const photo = await fetch('/api/photos/{photoId}').then(r => r.json());

// List photos
const photos = await fetch('/api/photos/baby/{babyId}?year=2025&month=1')
  .then(r => r.json());

// Delete photo
await fetch('/api/photos/{photoId}', { method: 'DELETE' });
```

## Performance Optimization

### Compression Ratios

| Original | Compressed | Ratio | Savings |
|----------|-----------|-------|---------|
| 5MB JPEG | 555KB (all 3 sizes) | 9:1 | 90% |
| 8MB PNG  | 600KB (all 3 sizes) | 13:1 | 92% |
| 3MB HEIC | 400KB (all 3 sizes) | 7.5:1 | 87% |

### Loading Strategy

1. **Thumbnail** (5KB) - Loads immediately in gallery
2. **Medium** (50KB) - Loads when scrolled into viewport
3. **Full** (500KB) - Loads on click (lightbox)

### Storage Capacity

```
10GB Free Tier = ~18,000 theoretical photos
Realistic estimate with metadata: ~1,000-1,500 photos

Per 100 photos:
- Thumbnails: 0.5 MB
- Medium: 5 MB
- Full: 50 MB
- Total: ~55 MB
```

## API Endpoints

### POST /api/photos/upload

Upload a new photo with all three sizes.

**Request:**
```typescript
FormData {
  thumb: Blob,
  medium: Blob,
  full: Blob,
  metadata: JSON string
}
```

**Response:**
```json
{
  "success": true,
  "photo": {
    "photoId": "nY7K3mP9",
    "sizes": {
      "thumb": { "url": "...", "width": 150, "height": 150 },
      "medium": { "url": "...", "width": 600, "height": 600 },
      "full": { "url": "...", "width": 1920, "height": 1920 }
    }
  }
}
```

### GET /api/photos/:photoId

Get a photo with signed URLs.

**Response:**
```json
{
  "success": true,
  "photo": {
    "photoId": "nY7K3mP9",
    "caption": "First smile",
    "tags": ["milestone", "happy"],
    "sizes": { ... }
  }
}
```

### GET /api/photos/baby/:babyId

List photos for a baby with optional filters.

**Query Parameters:**
- `year` - Filter by year (e.g., 2025)
- `month` - Filter by month (1-12)
- `tags` - Filter by tags (comma-separated)
- `limit` - Max results (default: 50)

**Response:**
```json
{
  "photos": [...],
  "nextCursor": "nY7K3mP9",
  "totalCount": 50
}
```

### DELETE /api/photos/:photoId

Delete a photo and all its variants.

**Response:**
```json
{
  "success": true
}
```

## Monitoring

### Storage Usage

```typescript
import { getStorageUsage, estimateRemainingCapacity } from '@/lib/storage/r2-client';

const usage = await getStorageUsage('baby-123');
console.log('Photos:', usage.photoCount);
console.log('Storage:', usage.totalSize / 1024 / 1024, 'MB');

const capacity = estimateRemainingCapacity(usage.totalSize);
console.log('Remaining:', capacity.remainingGB, 'GB');
console.log('Est. photos remaining:', capacity.estimatedPhotosRemaining);
```

### Error Tracking

All errors are logged with context:

```typescript
// Client-side
onError: (error) => {
  console.error('[Photo Upload]', error);
  // Send to error tracking service
  trackError('photo_upload_failed', { error });
}

// Server-side (Workers)
catch (error) {
  console.error('[R2 Upload]', error);
  return new Response(JSON.stringify({ error: error.message }), {
    status: 500
  });
}
```

## Security Considerations

1. **Signed URLs** - All R2 URLs are signed with 1-hour expiry
2. **Authentication** - Verify user owns baby before upload/delete
3. **Rate Limiting** - Implement in Workers to prevent abuse
4. **File Validation** - Check file type, size, and content
5. **CORS** - Configure for your domain only in production

## Future Enhancements

- [ ] AVIF format support (30% better compression)
- [ ] Face detection for smart cropping
- [ ] Automatic tagging with AI
- [ ] Photo albums and collections
- [ ] Shared photo links
- [ ] Automatic backup to Google Photos
- [ ] Print ordering integration
- [ ] Video support
- [ ] Slideshow generation

## Troubleshooting

### Upload Fails

1. Check environment variables are set correctly
2. Verify R2 bucket exists and has correct permissions
3. Check D1 database is accessible
4. Verify Cloudflare Workers is deployed

### Images Not Loading

1. Check signed URLs are not expired (1 hour default)
2. Verify CORS settings on R2 bucket
3. Check browser console for errors
4. Verify R2 bucket is public or URLs are signed

### Slow Compression

1. Reduce max dimensions in image presets
2. Lower quality settings (70% → 60%)
3. Use Web Workers for parallel processing
4. Limit queue size to reduce memory usage

## Support

For issues or questions:
- Check the [Storage Optimization Guide](./storage-optimization-guide.md)
- Review the [Upload Flow Diagram](./upload-flow-diagram.md)
- Check Cloudflare R2 documentation
- File an issue in the repository

## License

This implementation is part of the Baby Amalia project.

---

**Built with:**
- Cloudflare R2 for storage
- Cloudflare D1 for metadata
- Cloudflare Workers for API
- Next.js 14 for UI
- WebP for compression
- TypeScript for type safety
