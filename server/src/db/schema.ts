import type { AppDatabase } from './connection.js';

export function runMigrations(db: AppDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS catalog_mugs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      level TEXT NOT NULL CHECK (level IN ('country', 'state', 'city')),
      series TEXT NOT NULL,
      size TEXT NOT NULL,
      country_code TEXT NOT NULL,
      country_name TEXT NOT NULL,
      state_code TEXT,
      state_name TEXT,
      city TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      release_year INTEGER
    );

    CREATE TABLE IF NOT EXISTS user_mugs (
      id TEXT PRIMARY KEY,
      catalog_id TEXT REFERENCES catalog_mugs(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      level TEXT NOT NULL CHECK (level IN ('country', 'state', 'city')),
      series TEXT NOT NULL,
      size TEXT NOT NULL,
      country_code TEXT NOT NULL,
      country_name TEXT NOT NULL,
      state_code TEXT,
      state_name TEXT,
      city TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
      acquired_date TEXT,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS geocode_cache (
      cache_key TEXT PRIMARY KEY,
      response_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_catalog_country ON catalog_mugs(country_code);
    CREATE INDEX IF NOT EXISTS idx_catalog_state ON catalog_mugs(state_code);
    CREATE INDEX IF NOT EXISTS idx_catalog_level ON catalog_mugs(level);

    CREATE INDEX IF NOT EXISTS idx_user_country ON user_mugs(country_code);
    CREATE INDEX IF NOT EXISTS idx_user_state ON user_mugs(state_code);
    CREATE INDEX IF NOT EXISTS idx_user_level ON user_mugs(level);
    CREATE INDEX IF NOT EXISTS idx_user_catalog ON user_mugs(catalog_id);
  `);

  db.prepare(`INSERT OR IGNORE INTO meta (key, value) VALUES ('schema_version', '1')`).run();
}
