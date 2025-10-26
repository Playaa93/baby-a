/**
 * Baby Amalia - D1 Migration Runner
 * Execute SQL migrations against Cloudflare D1 database
 *
 * Usage:
 *   npm run migrate              # Run all pending migrations
 *   npm run migrate:local        # Run migrations on local D1
 *   npm run migrate:production   # Run migrations on production D1
 */

import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

// Configuration
const MIGRATIONS_DIR = join(__dirname, '../workers/migrations');
const MIGRATION_TABLE = '_migrations';

interface MigrationRecord {
  id: number;
  name: string;
  executed_at: number;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<D1ExecResult>;
}

interface D1PreparedStatement {
  bind(...values: any[]): D1PreparedStatement;
  first<T = unknown>(colName?: string): Promise<T | null>;
  run(): Promise<D1Result>;
  all<T = unknown>(): Promise<D1Result<T>>;
}

interface D1Result<T = unknown> {
  results?: T[];
  success: boolean;
  error?: string;
  meta?: {
    duration: number;
    rows_read: number;
    rows_written: number;
  };
}

interface D1ExecResult {
  count: number;
  duration: number;
}

/**
 * Create migrations tracking table if it doesn't exist
 */
async function createMigrationsTable(db: D1Database): Promise<void> {
  const sql = `
    CREATE TABLE IF NOT EXISTS ${MIGRATION_TABLE} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      executed_at INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `;

  await db.exec(sql);
  console.log('✅ Migrations table ready');
}

/**
 * Get list of executed migrations
 */
async function getExecutedMigrations(db: D1Database): Promise<Set<string>> {
  const result = await db.prepare(`SELECT name FROM ${MIGRATION_TABLE}`).all<MigrationRecord>();

  if (!result.success || !result.results) {
    throw new Error('Failed to fetch executed migrations');
  }

  return new Set(result.results.map(row => row.name));
}

/**
 * Get list of migration files in order
 */
function getMigrationFiles(): string[] {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter(file => file.endsWith('.sql'))
    .sort(); // Alphabetical order (0001_, 0002_, etc.)

  return files;
}

/**
 * Execute a single migration file
 */
async function executeMigration(db: D1Database, filename: string): Promise<void> {
  const filePath = join(MIGRATIONS_DIR, filename);
  const sql = readFileSync(filePath, 'utf-8');

  console.log(`\n🔄 Executing migration: ${filename}`);

  try {
    // Execute the migration SQL
    const result = await db.exec(sql);

    // Record the migration
    await db.prepare(`INSERT INTO ${MIGRATION_TABLE} (name) VALUES (?)`).bind(filename).run();

    console.log(`✅ Migration ${filename} completed successfully`);
    console.log(`   Duration: ${result.duration}ms`);
  } catch (error) {
    console.error(`❌ Migration ${filename} failed:`, error);
    throw error;
  }
}

/**
 * Run all pending migrations
 */
async function runMigrations(db: D1Database): Promise<void> {
  console.log('🚀 Starting migration process...\n');

  // Ensure migrations table exists
  await createMigrationsTable(db);

  // Get executed and pending migrations
  const executed = await getExecutedMigrations(db);
  const allMigrations = getMigrationFiles();
  const pending = allMigrations.filter(file => !executed.has(file));

  if (pending.length === 0) {
    console.log('✅ Database is up to date. No migrations to run.');
    return;
  }

  console.log(`📋 Found ${pending.length} pending migration(s):\n`);
  pending.forEach(file => console.log(`   - ${file}`));

  // Execute pending migrations in order
  for (const migration of pending) {
    await executeMigration(db, migration);
  }

  console.log(`\n✅ All migrations completed successfully!`);
  console.log(`   Total: ${pending.length} migration(s) executed`);
}

/**
 * Rollback last migration (use with caution!)
 */
async function rollbackMigration(db: D1Database): Promise<void> {
  const result = await db.prepare(`
    SELECT name FROM ${MIGRATION_TABLE}
    ORDER BY id DESC
    LIMIT 1
  `).first<MigrationRecord>();

  if (!result) {
    console.log('⚠️  No migrations to rollback');
    return;
  }

  console.log(`⚠️  WARNING: Rolling back migration: ${result.name}`);
  console.log('   This operation cannot automatically undo schema changes!');
  console.log('   You must manually write a rollback script.');

  // Remove from tracking table
  await db.prepare(`DELETE FROM ${MIGRATION_TABLE} WHERE name = ?`).bind(result.name).run();

  console.log(`✅ Migration ${result.name} removed from tracking table`);
}

/**
 * Show migration status
 */
async function showStatus(db: D1Database): Promise<void> {
  await createMigrationsTable(db);

  const executed = await getExecutedMigrations(db);
  const allMigrations = getMigrationFiles();
  const pending = allMigrations.filter(file => !executed.has(file));

  console.log('📊 Migration Status:\n');
  console.log(`Total migrations: ${allMigrations.length}`);
  console.log(`Executed: ${executed.size}`);
  console.log(`Pending: ${pending.length}\n`);

  if (executed.size > 0) {
    console.log('✅ Executed migrations:');
    allMigrations
      .filter(file => executed.has(file))
      .forEach(file => console.log(`   ✓ ${file}`));
  }

  if (pending.length > 0) {
    console.log('\n⏳ Pending migrations:');
    pending.forEach(file => console.log(`   - ${file}`));
  }
}

/**
 * Export functions for use in Cloudflare Workers
 */
export {
  runMigrations,
  rollbackMigration,
  showStatus,
  createMigrationsTable,
  getExecutedMigrations,
  getMigrationFiles,
};

/**
 * CLI execution
 * Run this script directly: ts-node scripts/run-migrations.ts
 */
if (require.main === module) {
  console.log('⚠️  This script requires a D1 database connection.');
  console.log('   Use Wrangler CLI to run migrations:\n');
  console.log('   # Local development:');
  console.log('   npx wrangler d1 execute baby-amalia-db --local --file=workers/migrations/0001_initial_schema.sql');
  console.log('   npx wrangler d1 execute baby-amalia-db --local --file=workers/migrations/0002_indexes.sql\n');
  console.log('   # Production:');
  console.log('   npx wrangler d1 execute baby-amalia-db --remote --file=workers/migrations/0001_initial_schema.sql');
  console.log('   npx wrangler d1 execute baby-amalia-db --remote --file=workers/migrations/0002_indexes.sql\n');
  console.log('   Or use the migration helper in your Worker code.');
}
