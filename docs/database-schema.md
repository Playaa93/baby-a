# Baby Amalia - Database Schema Documentation

## Overview

This document describes the D1 (SQLite) database schema for Baby Amalia, a comprehensive baby tracking application with offline-first architecture and multi-user support.

## Database Architecture

- **Platform**: Cloudflare D1 (SQLite)
- **Schema Version**: 1.0.0
- **Total Tables**: 12
- **Primary Keys**: UUID-style text IDs
- **Timestamps**: Unix epoch integers
- **Sync Strategy**: CRDT-compatible with Yjs

## Permission Model

The app supports three user roles:

1. **Admin** - Full access (create, read, update, delete)
2. **Caregiver** - Can track activities and view data
3. **Viewer** - Read-only access

## Core Tables

### 1. users
User accounts and authentication.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique user identifier |
| email | TEXT | NOT NULL, UNIQUE | User email (case-insensitive) |
| password_hash | TEXT | NOT NULL | Bcrypt password hash |
| first_name | TEXT | NOT NULL | User's first name |
| last_name | TEXT | NOT NULL | User's last name |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |
| updated_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp (auto-updated) |

**Indexes:**
- `idx_users_email` on email (login lookup)
- `idx_users_name` on (last_name, first_name) (search)

---

### 2. babies
Baby profiles.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique baby identifier |
| name | TEXT | NOT NULL | Baby's name |
| birth_date | TEXT | NOT NULL | ISO 8601 date (YYYY-MM-DD) |
| gender | TEXT | CHECK | male, female, other, prefer_not_to_say |
| photo_url | TEXT | NULL | Profile photo URL |
| created_by | TEXT | NOT NULL, FK | References users(id) |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |
| updated_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp (auto-updated) |

**Indexes:**
- `idx_babies_created_by` on created_by
- `idx_babies_created_at` on created_at DESC

---

### 3. family_members
User-Baby relationships with role-based permissions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique relationship identifier |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| role | TEXT | NOT NULL, CHECK | admin, caregiver, viewer |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |
| accepted_at | INTEGER | NULL | Unix timestamp or NULL if pending |

**Unique Constraint**: (user_id, baby_id) - one role per user per baby

**Indexes:**
- `idx_family_members_user_id` on user_id
- `idx_family_members_baby_id` on baby_id
- `idx_family_members_role` on role
- `idx_family_members_accepted` on accepted_at
- `idx_family_members_user_baby` on (user_id, baby_id, role)

---

## Tracking Tables

All tracking tables share common patterns:
- Foreign keys to `babies` and `users`
- `datetime` field (Unix timestamp)
- `created_at` for sync conflict resolution
- Composite indexes on (baby_id, datetime DESC)

### 4. tracking_bottles
Bottle feeding records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique record identifier |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| datetime | INTEGER | NOT NULL | Unix timestamp |
| milk_type | TEXT | NOT NULL, CHECK | breast, formula, mixed |
| quantity_ml | REAL | NULL | Milliliters |
| duration_min | INTEGER | NULL | Minutes |
| temperature | TEXT | CHECK | cold, room, warm, hot |
| regurgitation | INTEGER | CHECK | 0=no, 1=yes (boolean) |
| notes | TEXT | NULL | Free-text notes |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |

**Indexes:**
- `idx_tracking_bottles_baby_datetime` on (baby_id, datetime DESC)
- `idx_tracking_bottles_user` on user_id
- `idx_tracking_bottles_milk_type` on milk_type
- `idx_bottles_daily_stats` on (baby_id, datetime, milk_type)

---

### 5. tracking_breastfeeding
Breastfeeding session records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique record identifier |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| datetime | INTEGER | NOT NULL | Unix timestamp |
| side | TEXT | NOT NULL, CHECK | left, right, both |
| duration_min | INTEGER | NULL | Minutes |
| quality | TEXT | CHECK | good, medium, poor |
| notes | TEXT | NULL | Free-text notes |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |

**Indexes:**
- `idx_tracking_breastfeeding_baby_datetime` on (baby_id, datetime DESC)
- `idx_tracking_breastfeeding_user` on user_id
- `idx_tracking_breastfeeding_side` on side
- `idx_breastfeeding_daily_stats` on (baby_id, datetime, side)

---

### 6. tracking_diapers
Diaper change records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique record identifier |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| datetime | INTEGER | NOT NULL | Unix timestamp |
| type | TEXT | NOT NULL, CHECK | wet, dirty, mixed |
| color | TEXT | NULL | e.g., yellow, green, brown |
| consistency | TEXT | NULL | e.g., soft, hard, liquid |
| notes | TEXT | NULL | Free-text notes |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |

**Indexes:**
- `idx_tracking_diapers_baby_datetime` on (baby_id, datetime DESC)
- `idx_tracking_diapers_user` on user_id
- `idx_tracking_diapers_type` on type
- `idx_diapers_frequency` on (baby_id, datetime, type)

---

### 7. tracking_sleep
Sleep session records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique record identifier |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| start_time | INTEGER | NOT NULL | Unix timestamp |
| end_time | INTEGER | NULL | NULL if currently sleeping |
| sleep_type | TEXT | NOT NULL, CHECK | nap, night |
| quality | TEXT | CHECK | good, medium, poor |
| location | TEXT | NULL | e.g., crib, bed, stroller |
| notes | TEXT | NULL | Free-text notes |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |

**Indexes:**
- `idx_tracking_sleep_baby_datetime` on (baby_id, start_time DESC)
- `idx_tracking_sleep_user` on user_id
- `idx_tracking_sleep_type` on sleep_type
- `idx_tracking_sleep_active` on (baby_id, end_time) WHERE end_time IS NULL
- `idx_sleep_patterns` on (baby_id, start_time, end_time, sleep_type)

**Special**: Partial index on active sleep sessions (end_time IS NULL)

---

### 8. tracking_medications
Medication administration records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique record identifier |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| datetime | INTEGER | NOT NULL | Unix timestamp |
| medication_name | TEXT | NOT NULL | Name of medication |
| dosage | TEXT | NOT NULL | e.g., 5ml, 1 tablet |
| reason | TEXT | NULL | e.g., fever, pain |
| notes | TEXT | NULL | Free-text notes |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |

**Indexes:**
- `idx_tracking_medications_baby_datetime` on (baby_id, datetime DESC)
- `idx_tracking_medications_user` on user_id
- `idx_tracking_medications_name` on medication_name

---

### 9. tracking_measurements
Physical measurements (weight, height, temperature).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique record identifier |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| datetime | INTEGER | NOT NULL | Unix timestamp |
| measurement_type | TEXT | NOT NULL, CHECK | weight, height, temperature, head_circumference |
| value | REAL | NOT NULL | Numeric value |
| unit | TEXT | NOT NULL | e.g., kg, cm, C, F |
| percentile | REAL | NULL | Growth percentile (0-100) |
| notes | TEXT | NULL | Free-text notes |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |

**Indexes:**
- `idx_tracking_measurements_baby_datetime` on (baby_id, datetime DESC)
- `idx_tracking_measurements_user` on user_id
- `idx_tracking_measurements_type` on (baby_id, measurement_type, datetime DESC)
- `idx_measurements_growth` on (baby_id, measurement_type, datetime)

---

### 10. tracking_milestones
Development milestone records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique record identifier |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| datetime | INTEGER | NOT NULL | Unix timestamp |
| milestone_type | TEXT | NOT NULL | e.g., motor, social, cognitive, language |
| description | TEXT | NOT NULL | e.g., First smile, Rolled over |
| notes | TEXT | NULL | Free-text notes |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |

**Indexes:**
- `idx_tracking_milestones_baby_datetime` on (baby_id, datetime DESC)
- `idx_tracking_milestones_user` on user_id
- `idx_tracking_milestones_type` on milestone_type

---

## Media & AI Tables

### 11. photos
Photo gallery entries.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique photo identifier |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| url | TEXT | NOT NULL | Full-size image URL (R2/S3) |
| thumbnail_url | TEXT | NULL | Optimized thumbnail URL |
| caption | TEXT | NULL | Photo caption |
| tags | TEXT | NULL | Comma-separated or JSON array |
| datetime | INTEGER | NOT NULL | Unix timestamp (when taken) |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp (when uploaded) |

**Indexes:**
- `idx_photos_baby_datetime` on (baby_id, datetime DESC)
- `idx_photos_user` on user_id
- `idx_photos_tags` on tags

---

### 12. ai_conversations
Gemini AI chat history.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | Unique conversation identifier |
| baby_id | TEXT | NOT NULL, FK | References babies(id) |
| user_id | TEXT | NOT NULL, FK | References users(id) |
| question | TEXT | NOT NULL | User's question |
| answer | TEXT | NOT NULL | AI's response |
| context_used | TEXT | NULL | JSON object with relevant data |
| created_at | INTEGER | NOT NULL, DEFAULT | Unix timestamp |

**Indexes:**
- `idx_ai_conversations_baby_created` on (baby_id, created_at DESC)
- `idx_ai_conversations_user` on user_id
- `idx_ai_conversations_question` on question

---

## Triggers

### Auto-update timestamps

1. **update_users_timestamp**: Updates `users.updated_at` on modification
2. **update_babies_timestamp**: Updates `babies.updated_at` on modification

---

## Query Optimization

### Common Query Patterns

1. **List all babies for a user**:
   ```sql
   SELECT b.* FROM babies b
   JOIN family_members fm ON b.id = fm.baby_id
   WHERE fm.user_id = ? AND fm.accepted_at IS NOT NULL;
   ```
   Uses: `idx_family_members_user_id`

2. **Get recent tracking data**:
   ```sql
   SELECT * FROM tracking_bottles
   WHERE baby_id = ? AND datetime >= ?
   ORDER BY datetime DESC
   LIMIT 20;
   ```
   Uses: `idx_tracking_bottles_baby_datetime`

3. **Check user permissions**:
   ```sql
   SELECT role FROM family_members
   WHERE user_id = ? AND baby_id = ?;
   ```
   Uses: `idx_family_members_user_baby`

4. **Growth chart data**:
   ```sql
   SELECT * FROM tracking_measurements
   WHERE baby_id = ? AND measurement_type = 'weight'
   ORDER BY datetime ASC;
   ```
   Uses: `idx_tracking_measurements_type`

---

## Offline-First Considerations

### Sync Strategy

1. **CRDT Compatibility**: All tables use `created_at` for Last-Write-Wins (LWW) conflict resolution
2. **Yjs Integration**: Client-side Yjs documents sync to D1 via Workers
3. **Tombstones**: Soft deletes recommended (add `deleted_at` column if needed)

### Conflict Resolution

- **created_at**: Determines winning update in conflicts
- **user_id**: Tracks who made changes for audit trail
- **Foreign key constraints**: Prevent orphaned records

---

## Migration Management

### Applying Migrations

```bash
# Local development
npx wrangler d1 execute baby-amalia-db --local --file=workers/migrations/0001_initial_schema.sql
npx wrangler d1 execute baby-amalia-db --local --file=workers/migrations/0002_indexes.sql

# Production
npx wrangler d1 execute baby-amalia-db --remote --file=workers/migrations/0001_initial_schema.sql
npx wrangler d1 execute baby-amalia-db --remote --file=workers/migrations/0002_indexes.sql
```

### Seeding Development Data

```bash
# Load sample data for testing
npx wrangler d1 execute baby-amalia-db --local --file=scripts/seed-database.sql
```

---

## TypeScript Integration

All database types are defined in `types/database.ts`:

```typescript
import type { User, Baby, TrackingBottle, D1Database } from '@/types/database';

async function getRecentBottles(db: D1Database, babyId: string): Promise<TrackingBottle[]> {
  const result = await db.prepare(`
    SELECT * FROM tracking_bottles
    WHERE baby_id = ?
    ORDER BY datetime DESC
    LIMIT 10
  `).bind(babyId).all<TrackingBottle>();

  return result.results || [];
}
```

---

## Security Considerations

1. **Password Storage**: Use bcrypt with salt rounds ≥ 10
2. **SQL Injection**: Always use prepared statements with `.bind()`
3. **Authorization**: Check `family_members` role before mutations
4. **Row-Level Security**: Implement in application layer (D1 doesn't support RLS)
5. **Audit Trail**: `user_id` and `created_at` on all tracking tables

---

## Performance Tips

1. **Batch Queries**: Use `db.batch()` for multiple operations
2. **Limit Results**: Always use `LIMIT` for large tables
3. **Index Coverage**: Composite indexes cover most queries
4. **Avoid SELECT \***: Specify needed columns for better performance
5. **Prepared Statements**: Cache frequently-used queries

---

## Database Statistics

| Table | Estimated Rows/Year | Growth Rate |
|-------|---------------------|-------------|
| users | 10-100 | Low |
| babies | 1-10 per user | Low |
| family_members | 3-10 per baby | Low |
| tracking_bottles | 1,095-2,190 | High |
| tracking_breastfeeding | 730-1,460 | High |
| tracking_diapers | 2,190-2,920 | High |
| tracking_sleep | 1,460-1,825 | High |
| tracking_medications | 10-100 | Low |
| tracking_measurements | 52-365 | Medium |
| tracking_milestones | 10-50 | Low |
| photos | 100-500 | Medium |
| ai_conversations | 50-200 | Medium |

**Total Estimated**: ~6,000-10,000 rows per baby per year

---

## Future Enhancements

1. **Soft Deletes**: Add `deleted_at` column to all tables
2. **Notifications**: Add `notifications` table for push alerts
3. **Sharing**: Add `shared_links` for temporary access
4. **Analytics**: Add `analytics_events` for usage tracking
5. **Full-Text Search**: Add FTS5 virtual tables for search
6. **Attachments**: Add `attachments` for documents (medical records)

---

## Version History

- **v1.0.0** (2025-10-26): Initial schema with 12 tables and comprehensive indexes

---

## Support

For schema questions or issues:
- Check TypeScript types in `types/database.ts`
- Review migration files in `workers/migrations/`
- Consult seed data in `scripts/seed-database.sql`
