import type { AppDatabase } from './connection.js';
import { STARTER_CATALOG } from '../data/starter-catalog.js';

export function seedStarterCatalog(db: AppDatabase): number {
  const upsert = db.prepare(`
    INSERT INTO catalog_mugs (
      id, name, level, series, size,
      country_code, country_name, state_code, state_name, city,
      latitude, longitude, release_year
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      level = excluded.level,
      series = excluded.series,
      size = excluded.size,
      country_code = excluded.country_code,
      country_name = excluded.country_name,
      state_code = excluded.state_code,
      state_name = excluded.state_name,
      city = excluded.city,
      latitude = excluded.latitude,
      longitude = excluded.longitude,
      release_year = excluded.release_year
  `);

  db.exec('BEGIN');
  try {
    for (const item of STARTER_CATALOG) {
      upsert.run(
        item.id,
        item.name,
        item.level,
        item.series,
        item.size,
        item.countryCode,
        item.countryName,
        item.stateCode,
        item.stateName,
        item.city,
        item.latitude,
        item.longitude,
        item.releaseYear,
      );
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return STARTER_CATALOG.length;
}
