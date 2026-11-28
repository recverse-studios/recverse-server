/**
 * RecVerse Server Migration Runner
 * Runs database migrations in order
 */

import fs from 'fs';
import path from 'path';
import { getDb, closeDb, dbRun, dbGet, dbAll, IS_PG } from '../src/database/index.js';
import logger from '../src/utils/logger.js';

async function runMigrations() {
  logger.startup('Running database migrations...');

  const db = await getDb();
  
  // Create migrations tracking table
  const migrationsTableSql = IS_PG
    ? `CREATE TABLE IF NOT EXISTS migrations (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`
    : `CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      executed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`;
  
  await dbRun(migrationsTableSql);

  // Get list of migration files
  const migrationsDir = path.join(process.cwd(), 'migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  logger.startup(`Found ${files.length} migration files`);

  // Get already executed migrations
  const executed = await dbAll('SELECT name FROM migrations');
  const executedSet = new Set(executed.map(m => m.name));

  for (const file of files) {
    if (executedSet.has(file)) {
      logger.startup(`Skipping already executed migration: ${file}`);
      continue;
    }

    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    
    logger.startup(`Running migration: ${file}`);
    
    try {
      // Remove comments and split by semicolon
      const sqlWithoutComments = sql
        .split('\n')
        .filter(line => !line.trim().startsWith('--'))
        .join('\n');
      
      const statements = sqlWithoutComments.split(';').filter(s => s.trim());
      for (let i = 0; i < statements.length; i++) {
        const stmt = statements[i].trim();
        if (stmt) {
          console.log(`[DEBUG] Executing statement ${i + 1}/${statements.length}: ${stmt.substring(0, 100)}`);
          const result = await dbRun(stmt);
          console.log(`[DEBUG] Result:`, JSON.stringify(result));
        }
      }
      
      // Record migration
      await dbRun('INSERT INTO migrations (name) VALUES (?)', [file]);
      logger.startup(`Completed migration: ${file}`);
    } catch (err) {
      logger.error('MIGRATION', `Migration ${file} failed`, { error: err.message });
      throw err;
    }
  }

  logger.startup('All migrations completed successfully!');
}

async function run() {
  try {
    await runMigrations();
    await closeDb();
    process.exit(0);
  } catch (err) {
    logger.error('MIGRATION', 'Migration failed', { error: err.message, stack: err.stack });
    process.exit(1);
  }
}

run();