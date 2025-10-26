# Photo Upload Flow Diagram

## Complete Upload Process

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER ACTIONS                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                    [Selects Photos]
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      CLIENT VALIDATION                           │
│  • File type check (JPEG/PNG/HEIC/WebP)                         │
│  • File size check (max 10MB)                                   │
│  • Queue limit check (max 10 photos)                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                      [Validation Passes]
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   IMAGE PROCESSING (BROWSER)                     │
│                                                                  │
│  Stage 1: Load Image                                            │
│  ├─ Create object URL                                           │
│  ├─ Load into HTMLImageElement                                  │
│  └─ Progress: 10%                                               │
│                                                                  │
│  Stage 2: Extract EXIF Data                                     │
│  ├─ Read file as ArrayBuffer                                    │
│  ├─ Parse EXIF markers                                          │
│  ├─ Extract: datetime, location, camera                         │
│  └─ Progress: 20%                                               │
│                                                                  │
│  Stage 3: Generate Thumbnail (150px)                            │
│  ├─ Calculate dimensions (maintain aspect ratio)                │
│  ├─ Create canvas (150x150 max)                                 │
│  ├─ Draw scaled image                                           │
│  ├─ Convert to WebP (75% quality)                               │
│  ├─ Result: ~5KB blob                                           │
│  └─ Progress: 40%                                               │
│                                                                  │
│  Stage 4: Generate Medium Size (600px)                          │
│  ├─ Calculate dimensions                                        │
│  ├─ Create canvas (600x600 max)                                 │
│  ├─ Draw scaled image                                           │
│  ├─ Convert to WebP (75% quality)                               │
│  ├─ Result: ~50KB blob                                          │
│  └─ Progress: 70%                                               │
│                                                                  │
│  Stage 5: Generate Full Size (1920px)                           │
│  ├─ Calculate dimensions                                        │
│  ├─ Create canvas (1920x1920 max)                               │
│  ├─ Draw scaled image                                           │
│  ├─ Convert to WebP (70% quality)                               │
│  ├─ Result: ~500KB blob                                         │
│  └─ Progress: 100%                                              │
│                                                                  │
│  Compression Stats:                                             │
│  ├─ Original: ~5MB                                              │
│  ├─ Compressed: ~555KB (all 3 sizes)                            │
│  └─ Ratio: 9:1 (90% reduction)                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                    [Processing Complete]
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   PREPARE UPLOAD REQUEST                         │
│                                                                  │
│  • Generate unique photo ID (nanoid)                            │
│  • Get current date/time                                        │
│  • Calculate folder path (year/month)                           │
│  • Create metadata object:                                      │
│    {                                                             │
│      photoId: "nY7K3mP9",                                       │
│      babyId: "baby-123",                                        │
│      originalName: "photo.jpg",                                 │
│      sizes: {                                                    │
│        thumb: { width, height, size },                          │
│        medium: { width, height, size },                         │
│        full: { width, height, size }                            │
│      },                                                          │
│      exif: { dateTime, location, camera },                      │
│      caption: "First smile",                                    │
│      tags: ["milestone", "happy"],                              │
│      uploadedAt: "2025-01-15T10:30:00Z"                         │
│    }                                                             │
│                                                                  │
│  • Create FormData:                                             │
│    ├─ thumb: Blob (5KB)                                         │
│    ├─ medium: Blob (50KB)                                       │
│    ├─ full: Blob (500KB)                                        │
│    └─ metadata: JSON string                                     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   UPLOAD TO NEXT.JS API                          │
│                                                                  │
│  POST /api/photos/upload                                        │
│  ├─ Headers: multipart/form-data                                │
│  ├─ Body: FormData (555KB total)                                │
│  └─ Track progress with XMLHttpRequest                          │
│                                                                  │
│  Progress Tracking:                                             │
│  ├─ 0-100% upload progress                                      │
│  ├─ Update UI in real-time                                      │
│  └─ Show speed/ETA                                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NEXT.JS API HANDLER                           │
│               (app/api/photos/upload/route.ts)                   │
│                                                                  │
│  1. Parse FormData                                              │
│     ├─ Extract files (thumb, medium, full)                      │
│     ├─ Parse metadata JSON                                      │
│     └─ Validate file sizes                                      │
│                                                                  │
│  2. Generate R2 Keys                                            │
│     ├─ babies/{babyId}/photos/{year}/{month}/{photoId}_thumb    │
│     ├─ babies/{babyId}/photos/{year}/{month}/{photoId}_medium   │
│     └─ babies/{babyId}/photos/{year}/{month}/{photoId}_full     │
│                                                                  │
│  3. Forward to Cloudflare Workers                               │
│     ├─ POST https://worker.baby-amalia.com/api/photos/upload    │
│     ├─ Send FormData with all 3 sizes                           │
│     └─ Include complete metadata                                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   CLOUDFLARE WORKERS API                         │
│                  (workers/api/photos.ts)                         │
│                                                                  │
│  1. Upload to R2 (Parallel)                                     │
│     ┌──────────────────┬──────────────────┬──────────────────┐ │
│     │   Thumbnail      │     Medium       │      Full        │ │
│     ├──────────────────┼──────────────────┼──────────────────┤ │
│     │ PUT to R2        │ PUT to R2        │ PUT to R2        │ │
│     │ Key: *_thumb     │ Key: *_medium    │ Key: *_full      │ │
│     │ Size: 5KB        │ Size: 50KB       │ Size: 500KB      │ │
│     │ Type: image/webp │ Type: image/webp │ Type: image/webp │ │
│     └──────────────────┴──────────────────┴──────────────────┘ │
│                                                                  │
│  2. Store Metadata in D1 Database                               │
│     INSERT INTO photos (                                        │
│       photo_id, baby_id, file_name, original_name,              │
│       caption, tags, taken_at, uploaded_at,                     │
│       thumb_key, thumb_width, thumb_height, thumb_size,         │
│       medium_key, medium_width, medium_height, medium_size,     │
│       full_key, full_width, full_height, full_size,             │
│       exif_data, folder, total_size                             │
│     ) VALUES (...)                                              │
│                                                                  │
│  3. Generate Signed URLs (1 hour expiry)                        │
│     ├─ Thumb URL: https://r2.../thumb.webp?expires=...          │
│     ├─ Medium URL: https://r2.../medium.webp?expires=...        │
│     └─ Full URL: https://r2.../full.webp?expires=...            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      RESPONSE CHAIN                              │
│                                                                  │
│  Workers → Next.js API → Client                                 │
│                                                                  │
│  {                                                               │
│    success: true,                                               │
│    photo: {                                                      │
│      photoId: "nY7K3mP9",                                       │
│      babyId: "baby-123",                                        │
│      sizes: {                                                    │
│        thumb: {                                                  │
│          key: "babies/.../thumb.webp",                          │
│          url: "https://r2.../thumb.webp?expires=...",           │
│          width: 150,                                             │
│          height: 150,                                            │
│          size: 5120                                              │
│        },                                                        │
│        medium: { ... },                                         │
│        full: { ... }                                            │
│      },                                                          │
│      uploadedAt: "2025-01-15T10:30:00Z"                         │
│    }                                                             │
│  }                                                               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       CLIENT UPDATE                              │
│                                                                  │
│  1. Update Upload Progress                                      │
│     ├─ Mark as "complete"                                       │
│     ├─ Show success indicator                                   │
│     └─ Display compression stats                                │
│                                                                  │
│  2. Update Photo Gallery                                        │
│     ├─ Add new photo to grid                                    │
│     ├─ Load thumbnail immediately                               │
│     └─ Enable lazy loading for medium/full                      │
│                                                                  │
│  3. Remove from Queue (after 2s delay)                          │
│     └─ Clear completed upload                                   │
│                                                                  │
│  4. Trigger Callbacks                                           │
│     ├─ onSuccess(photoId)                                       │
│     └─ Refresh photo list                                       │
└─────────────────────────────────────────────────────────────────┘
```

## Error Handling Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        ERROR SCENARIOS                           │
└─────────────────────────────────────────────────────────────────┘

ERROR 1: Invalid File Type
├─ Detection: Client validation
├─ Message: "Invalid file type. Allowed: JPEG, PNG, HEIC, WebP"
└─ Action: Reject file, show error

ERROR 2: File Too Large
├─ Detection: Client validation
├─ Message: "File too large: 15.2MB. Max: 10MB"
└─ Action: Reject file, suggest compression

ERROR 3: Compression Failed
├─ Detection: Image processing stage
├─ Message: "Failed to compress image"
├─ Action: Mark as error, allow retry
└─ Retry: Re-attempt processing

ERROR 4: Network Timeout
├─ Detection: XMLHttpRequest timeout
├─ Message: "Upload timeout. Check connection"
├─ Action: Mark as error, allow retry
└─ Retry: Resume from last checkpoint

ERROR 5: Server Error
├─ Detection: API response (500)
├─ Message: "Server error. Please try again"
├─ Action: Mark as error, allow retry
└─ Retry: Re-upload entire request

ERROR 6: R2 Storage Full
├─ Detection: Workers API
├─ Message: "Storage limit reached"
├─ Action: Reject upload, suggest archival
└─ Retry: Not applicable

ERROR 7: Authentication Failed
├─ Detection: API middleware
├─ Message: "Please sign in to upload photos"
├─ Action: Redirect to login
└─ Retry: After authentication
```

## Parallel Upload Flow (Multiple Photos)

```
User Selects 5 Photos
        │
        ├─────┬─────┬─────┬─────┐
        │     │     │     │     │
        ▼     ▼     ▼     ▼     ▼
     Photo1 Photo2 Photo3 Photo4 Photo5
        │     │     │     │     │
        └─────┴─────┴─────┴─────┘
                    │
          [Add to Upload Queue]
                    │
                    ▼
     ┌──────────────────────────┐
     │   Sequential Processing   │
     │  (One at a time to avoid │
     │   browser memory issues)  │
     └──────────────────────────┘
                    │
        ┌───────────┴───────────┐
        │                       │
        ▼                       ▼
  Photo1 Processing      Queue: [2,3,4,5]
        │                       │
        ├─ Compress (0-100%)    │
        ├─ Upload (0-100%)      │
        └─ Complete             │
                                │
                                ▼
                          Photo2 Processing
                                │
                          Queue: [3,4,5]
                                │
                               ...

UI Shows:
├─ Photo1: ✓ Complete
├─ Photo2: ⬆ Uploading 67%
├─ Photo3: 🔄 Compressing 23%
├─ Photo4: ⏳ Pending
└─ Photo5: ⏳ Pending
```

## Gallery Loading Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    GALLERY PAGE LOAD                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    GET /api/photos/baby/{babyId}
                              │
                              ▼
                    ┌──────────────────┐
                    │  D1 Database     │
                    │  Query Photos    │
                    └──────────────────┘
                              │
                              ▼
                    Return Photo Metadata
                    (without signed URLs)
                              │
                              ▼
                    ┌──────────────────┐
                    │  Render Gallery  │
                    │  (Thumbnails)    │
                    └──────────────────┘
                              │
              ┌───────────────┼───────────────┐
              │               │               │
              ▼               ▼               ▼
          Thumb #1        Thumb #2        Thumb #3
              │               │               │
        [In Viewport]   [In Viewport]  [Below Fold]
              │               │               │
              ▼               ▼               │
       Load Thumb URL  Load Thumb URL        │
              │               │               │
              ▼               ▼               │
     Show Thumbnail  Show Thumbnail          │
              │               │               │
              │               │          [User Scrolls]
              │               │               │
              │               │               ▼
              │               │        Load Thumb URL
              │               │               │
              │               │               ▼
              │               │        Show Thumbnail
              │               │
              └───────────────┴──────────────┘
                              │
                      [User Clicks Photo]
                              │
                              ▼
                    Generate Signed URLs
                    (thumb, medium, full)
                              │
                              ▼
                    Open Lightbox with Full Size
```

## Key Performance Metrics

```
┌──────────────────────────────────────────────────────────────┐
│                    TIMING BREAKDOWN                          │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Original Photo: 5MB JPEG                                   │
│                                                              │
│  1. Validation           : < 10ms                           │
│  2. Load Image           : 100-200ms                        │
│  3. Extract EXIF         : 50-100ms                         │
│  4. Generate Thumbnail   : 200-300ms                        │
│  5. Generate Medium      : 300-400ms                        │
│  6. Generate Full        : 400-600ms                        │
│  ─────────────────────────────────────────                  │
│  Total Processing        : ~1.5-2s                          │
│                                                              │
│  7. Upload (555KB)       : 1-3s (depends on connection)     │
│  8. R2 Storage           : 100-200ms                        │
│  9. D1 Insert            : 10-20ms                          │
│  10. Generate URLs       : 50-100ms                         │
│  ─────────────────────────────────────────                  │
│  Total Upload            : 1.5-3.5s                         │
│                                                              │
│  TOTAL TIME              : 3-5.5s per photo                 │
│                                                              │
│  Gallery Load (50 photos):                                  │
│  ├─ Metadata Query       : 50-100ms                         │
│  ├─ Thumbnail Load (5KB) : 20-50ms each                     │
│  └─ Total First Paint    : < 1s                             │
└──────────────────────────────────────────────────────────────┘
```

## Storage Distribution

```
10GB Free Tier Distribution
═══════════════════════════════════════════════════════════════

Photo Count: 1,000 photos
────────────────────────────────────────────────────────────────

Thumbnails  (1,000 × 5KB)   =    5 MB  ▓░░░░░░░░░░  0.5%
Medium      (1,000 × 50KB)  =   50 MB  ▓▓░░░░░░░░░  5.0%
Full        (1,000 × 500KB) =  500 MB  ▓▓▓▓▓▓░░░░░ 50.0%
────────────────────────────────────────────────────────────────
Total Photos                =  555 MB  ▓▓▓▓▓░░░░░░ 55.5%

Metadata & Overhead         =   45 MB  ▓░░░░░░░░░░  4.5%
────────────────────────────────────────────────────────────────
TOTAL USED                  =  600 MB  ▓▓▓▓▓▓░░░░░ 60.0%
REMAINING                   = 9400 MB  ░░░░░░░░░░░ 40.0%

Estimate: ~1,500 more photos available
```

This comprehensive flow diagram illustrates every step of the photo upload and storage process, from user interaction to final storage in Cloudflare R2.
