# Cloudflare R2 Storage Optimization Guide

## Overview

This guide explains the photo storage optimization strategy for Baby Amalia, maximizing the 10GB free tier to store approximately 1,000 high-quality photos.

## Storage Architecture

### Folder Structure

```
baby-amalia-photos/ (R2 Bucket)
├── babies/
│   ├── {baby_id_1}/
│   │   ├── photos/
│   │   │   ├── 2025/
│   │   │   │   ├── 01/
│   │   │   │   │   ├── abc123_thumb.webp (150px, ~5KB)
│   │   │   │   │   ├── abc123_medium.webp (600px, ~50KB)
│   │   │   │   │   └── abc123_full.webp (1920px, ~500KB)
│   │   │   │   ├── 02/...
│   │   │   │   └── 03/...
│   │   │   └── 2024/...
│   │   └── profile.webp
│   └── {baby_id_2}/...
```

### Size Strategy

| Size   | Max Dimensions | Quality | Avg Size | Use Case                |
|--------|---------------|---------|----------|-------------------------|
| Thumb  | 150x150px     | 75%     | ~5KB     | Gallery thumbnails      |
| Medium | 600x600px     | 75%     | ~50KB    | Mobile/tablet viewing   |
| Full   | 1920x1920px   | 70%     | ~500KB   | Desktop/download        |

**Total per photo:** ~555KB (compressed from ~5MB original)
**Compression ratio:** ~9:1 (90% reduction)

## Optimization Techniques

### 1. Client-Side Compression

**Why:** Reduces bandwidth usage and Worker CPU time.

**Implementation:**
- Browser Canvas API compresses images before upload
- WebP format provides 30-50% better compression than JPEG
- Progressive quality: thumb (75%), medium (75%), full (70%)

**Benefits:**
- Faster uploads (smaller files)
- Lower Worker costs (no server-side processing)
- Better user experience (instant feedback)

### 2. Multi-Size Generation

**Why:** Serve appropriate size for each device.

**Implementation:**
- Gallery view: Load thumbnails first (5KB each)
- Mobile view: Load medium size (50KB)
- Desktop/lightbox: Load full size (500KB)
- Download: Full size with original quality

**Benefits:**
- 90% bandwidth savings on gallery view
- Faster page loads
- Better mobile experience

### 3. Lazy Loading

**Why:** Load images only when needed.

**Implementation:**
- IntersectionObserver API for viewport detection
- Thumbnail blur placeholder while loading medium size
- Progressive enhancement (thumb → medium → full)

**Benefits:**
- Faster initial page load
- Reduced bandwidth for users who don't scroll
- Better perceived performance

### 4. WebP Format

**Why:** Superior compression and quality.

**Comparison:**
| Format | Size (1920px) | Quality |
|--------|---------------|---------|
| JPEG   | ~800KB        | Good    |
| PNG    | ~2.5MB        | Excellent |
| WebP   | ~500KB        | Excellent |

**Benefits:**
- 40-60% smaller than JPEG
- Better quality at same file size
- Supported by 95%+ browsers

## Storage Capacity Estimates

### 10GB Free Tier Breakdown

```
Total: 10GB
Average per photo (all 3 sizes): ~555KB

Maximum photos: 10,240 MB / 0.555 MB = ~18,450 photos
Realistic estimate: ~1,000-1,500 photos (accounting for metadata, overhead)
```

### Monthly Breakdown

```
Estimated photos per month: 50-100
Storage per month: 27-55 MB
Estimated lifespan: 5-10 years on free tier
```

### Cost Projection (if exceeding free tier)

| Storage | Monthly Cost (R2) | Notes                    |
|---------|-------------------|--------------------------|
| 10GB    | $0.00             | Free tier                |
| 50GB    | $0.60             | $0.015/GB                |
| 100GB   | $1.35             | Bulk discount            |
| 500GB   | $6.00             | ~5,000 photos            |

## Performance Optimization

### 1. CDN Caching

**Setup:**
```javascript
// Cloudflare Workers - Set cache headers
headers: {
  'Cache-Control': 'public, max-age=31536000, immutable',
  'CDN-Cache-Control': 'max-age=31536000'
}
```

**Benefits:**
- Photos cached at edge locations worldwide
- 95%+ cache hit rate after first load
- Near-instant load times globally

### 2. Image Loading Strategy

**Progressive Enhancement:**
```
1. Show blur placeholder (LQIP)
2. Load thumbnail (5KB) - instant
3. Swap to medium (50KB) - smooth transition
4. Full size on-demand (500KB) - user-triggered
```

**Code Example:**
```tsx
<img
  src={photo.sizes.thumb.url} // Load first
  data-medium={photo.sizes.medium.url} // Load when in viewport
  data-full={photo.sizes.full.url} // Load on click
  loading="lazy"
/>
```

### 3. Upload Optimization

**Batch Processing:**
- Process multiple photos in parallel
- Show progress for each photo
- Continue on failure (resilient queue)

**Upload Flow:**
```
User selects photos (10MB each)
↓
Client-side compression (90% reduction)
↓
Generate 3 sizes in parallel (~555KB total)
↓
Upload to Next.js API
↓
Forward to Cloudflare Workers
↓
Store in R2 + metadata in D1
↓
Return signed URLs
```

## Monitoring and Analytics

### Storage Usage Tracking

```typescript
// Check storage usage
const usage = await getStorageUsage(babyId);

{
  totalSize: 5242880000, // 5GB
  photoCount: 945,
  byYear: {
    2025: { size: 2621440000, count: 472 },
    2024: { size: 2621440000, count: 473 }
  }
}
```

### Capacity Alerts

```typescript
// Alert when 80% full
if (usage.percentUsed > 80) {
  showAlert('Storage almost full! Consider archiving old photos.');
}
```

## Best Practices

### 1. Compression Quality

- **Thumb:** 75% quality (small size, less critical)
- **Medium:** 75% quality (balance of size/quality)
- **Full:** 70% quality (best compression for archival)

### 2. File Naming

```
Format: {photoId}_{size}.webp
Example: nY7K3mP9_full.webp

Benefits:
- Unique identifiers prevent collisions
- Size suffix enables easy filtering
- WebP extension ensures proper handling
```

### 3. Metadata Storage

**Store in D1 (not R2 metadata):**
- Caption, tags, dates
- EXIF data (camera, location)
- Upload information
- Relationships (baby, album)

**Why:**
- Faster queries
- Relational data support
- Lower costs for metadata-heavy operations

### 4. Deletion Strategy

**Always delete all sizes:**
```typescript
// Delete all 3 variants
await Promise.all([
  deleteFromR2('thumb.webp'),
  deleteFromR2('medium.webp'),
  deleteFromR2('full.webp'),
]);
```

## Future Enhancements

### 1. AVIF Format Support

- Next-gen format (30% better than WebP)
- Fallback to WebP for unsupported browsers
- Estimated additional 30% savings

### 2. Image CDN Integration

- Cloudflare Images for on-the-fly resizing
- Automatic format selection (AVIF/WebP/JPEG)
- Dynamic quality adjustment

### 3. Intelligent Compression

- AI-powered quality optimization
- Face detection for selective quality
- Scene-aware compression

### 4. Archive Strategy

- Automatic archiving of old photos
- Glacier-style storage for rarely accessed photos
- On-demand restoration

## Troubleshooting

### Large File Uploads

**Problem:** Original photo is >10MB
**Solution:**
- Reject at client (show error)
- Suggest compression before upload
- Provide resize tool

### Slow Compression

**Problem:** Compression takes too long on mobile
**Solution:**
- Use Web Workers for parallel processing
- Show progress indicator
- Allow background processing

### Storage Full

**Problem:** Approaching 10GB limit
**Solution:**
- Show warning at 80%
- Suggest archival options
- Offer upgrade path

## Conclusion

This optimization strategy enables Baby Amalia to store 1,000+ high-quality photos within the 10GB free tier, with room for growth. By leveraging client-side compression, smart sizing, and WebP format, we achieve:

- **90% storage savings** vs. original files
- **Fast upload times** (client-side processing)
- **Instant gallery loads** (lazy loading + thumbnails)
- **Excellent image quality** (WebP compression)
- **Low operational costs** (R2 free tier)

The system is designed to scale beyond the free tier with minimal cost increases, making it sustainable for long-term use.
