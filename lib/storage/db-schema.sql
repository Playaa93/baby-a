-- Baby Amalia Photo Storage Schema
-- Cloudflare D1 Database

-- Photos table
CREATE TABLE IF NOT EXISTS photos (
  -- Primary identifiers
  photo_id TEXT PRIMARY KEY NOT NULL,
  baby_id TEXT NOT NULL,

  -- File information
  file_name TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'image/webp',

  -- Photo metadata
  caption TEXT,
  tags TEXT, -- JSON array: ["milestone", "happy"]
  taken_at TEXT, -- ISO 8601: "2025-01-15T10:30:00Z"
  uploaded_at TEXT NOT NULL,

  -- Storage information
  folder TEXT NOT NULL, -- "babies/baby-123/photos/2025/01"
  total_size INTEGER NOT NULL, -- Total bytes (thumb + medium + full)

  -- Thumbnail (150px)
  thumb_key TEXT NOT NULL,
  thumb_width INTEGER NOT NULL,
  thumb_height INTEGER NOT NULL,
  thumb_size INTEGER NOT NULL,

  -- Medium (600px)
  medium_key TEXT NOT NULL,
  medium_width INTEGER NOT NULL,
  medium_height INTEGER NOT NULL,
  medium_size INTEGER NOT NULL,

  -- Full (1920px)
  full_key TEXT NOT NULL,
  full_width INTEGER NOT NULL,
  full_height INTEGER NOT NULL,
  full_size INTEGER NOT NULL,

  -- EXIF data (JSON)
  exif_data TEXT, -- {"dateTime": "...", "location": {...}, "camera": "..."}

  -- Timestamps
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_photos_baby_id ON photos(baby_id);
CREATE INDEX IF NOT EXISTS idx_photos_uploaded_at ON photos(uploaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_photos_taken_at ON photos(taken_at DESC);
CREATE INDEX IF NOT EXISTS idx_photos_baby_uploaded ON photos(baby_id, uploaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_photos_tags ON photos(tags); -- For tag searches

-- Babies table (reference)
CREATE TABLE IF NOT EXISTS babies (
  baby_id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  profile_photo_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Photo albums (optional feature)
CREATE TABLE IF NOT EXISTS albums (
  album_id TEXT PRIMARY KEY NOT NULL,
  baby_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  cover_photo_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (baby_id) REFERENCES babies(baby_id) ON DELETE CASCADE
);

-- Album photos (many-to-many)
CREATE TABLE IF NOT EXISTS album_photos (
  album_id TEXT NOT NULL,
  photo_id TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),

  PRIMARY KEY (album_id, photo_id),
  FOREIGN KEY (album_id) REFERENCES albums(album_id) ON DELETE CASCADE,
  FOREIGN KEY (photo_id) REFERENCES photos(photo_id) ON DELETE CASCADE
);

-- Storage usage tracking
CREATE TABLE IF NOT EXISTS storage_usage (
  baby_id TEXT PRIMARY KEY NOT NULL,
  total_size INTEGER NOT NULL DEFAULT 0,
  photo_count INTEGER NOT NULL DEFAULT 0,
  last_calculated TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (baby_id) REFERENCES babies(baby_id) ON DELETE CASCADE
);

-- Triggers to update storage usage
CREATE TRIGGER IF NOT EXISTS update_storage_on_insert
AFTER INSERT ON photos
BEGIN
  INSERT INTO storage_usage (baby_id, total_size, photo_count, last_calculated)
  VALUES (NEW.baby_id, NEW.total_size, 1, datetime('now'))
  ON CONFLICT(baby_id) DO UPDATE SET
    total_size = total_size + NEW.total_size,
    photo_count = photo_count + 1,
    last_calculated = datetime('now');
END;

CREATE TRIGGER IF NOT EXISTS update_storage_on_delete
AFTER DELETE ON photos
BEGIN
  UPDATE storage_usage
  SET
    total_size = total_size - OLD.total_size,
    photo_count = photo_count - 1,
    last_calculated = datetime('now')
  WHERE baby_id = OLD.baby_id;
END;

-- Trigger to update updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_photos_timestamp
AFTER UPDATE ON photos
BEGIN
  UPDATE photos SET updated_at = datetime('now')
  WHERE photo_id = NEW.photo_id;
END;

-- Common queries (examples)

-- Get recent photos for a baby
-- SELECT * FROM photos WHERE baby_id = ? ORDER BY uploaded_at DESC LIMIT 50;

-- Get photos by year and month
-- SELECT * FROM photos
-- WHERE baby_id = ?
--   AND strftime('%Y', uploaded_at) = '2025'
--   AND strftime('%m', uploaded_at) = '01'
-- ORDER BY uploaded_at DESC;

-- Get photos by tag
-- SELECT * FROM photos
-- WHERE baby_id = ?
--   AND tags LIKE '%milestone%'
-- ORDER BY uploaded_at DESC;

-- Get storage usage for a baby
-- SELECT * FROM storage_usage WHERE baby_id = ?;

-- Get photos grouped by year/month
-- SELECT
--   strftime('%Y', uploaded_at) as year,
--   strftime('%m', uploaded_at) as month,
--   COUNT(*) as count,
--   SUM(total_size) as total_size
-- FROM photos
-- WHERE baby_id = ?
-- GROUP BY year, month
-- ORDER BY year DESC, month DESC;

-- Search photos by caption
-- SELECT * FROM photos
-- WHERE baby_id = ?
--   AND caption LIKE '%first%'
-- ORDER BY uploaded_at DESC;

-- Get all albums with photo counts
-- SELECT
--   a.*,
--   COUNT(ap.photo_id) as photo_count
-- FROM albums a
-- LEFT JOIN album_photos ap ON a.album_id = ap.album_id
-- WHERE a.baby_id = ?
-- GROUP BY a.album_id
-- ORDER BY a.created_at DESC;
