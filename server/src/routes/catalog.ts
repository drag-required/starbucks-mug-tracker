import { Hono } from 'hono';
import { normalizeText, type CatalogMugWithOwnership } from '@starbucks-mug-tracker/shared';
import type { AppDatabase } from '../db/connection.js';
import { mapCatalogRow, mapUserMugRow } from '../db/mappers.js';

export function createCatalogRoutes(db: AppDatabase): Hono {
  const app = new Hono();

  app.get('/', (c) => {
    const q = normalizeText(c.req.query('q'));
    const level = c.req.query('level')?.trim() || '';
    const series = c.req.query('series')?.trim() || '';
    const country = c.req.query('country')?.trim().toUpperCase() || '';

    const catalogRows = db
      .prepare('SELECT * FROM catalog_mugs ORDER BY country_name ASC, name ASC, series ASC')
      .all()
      .map(mapCatalogRow);

    const userMugs = db.prepare('SELECT * FROM user_mugs').all().map(mapUserMugRow);

    const countByCatalogId = new Map<string, number>();
    const countBySignature = new Map<string, number>();
    for (const m of userMugs) {
      if (m.catalogId) {
        countByCatalogId.set(m.catalogId, (countByCatalogId.get(m.catalogId) ?? 0) + m.quantity);
      }
      const sig = `${m.level}|${normalizeText(m.name)}|${m.countryCode}|${normalizeText(m.series)}`;
      countBySignature.set(sig, (countBySignature.get(sig) ?? 0) + m.quantity);
    }

    const filtered: CatalogMugWithOwnership[] = [];
    for (const item of catalogRows) {
      if (level && item.level !== level) continue;
      if (series && item.series !== series) continue;
      if (country && item.countryCode !== country) continue;

      if (q) {
        const haystack = normalizeText(
          [item.name, item.city, item.stateName, item.stateCode, item.countryName, item.countryCode, item.series]
            .filter(Boolean)
            .join(' '),
        );
        if (!haystack.includes(q)) continue;
      }

      const sig = `${item.level}|${normalizeText(item.name)}|${item.countryCode}|${normalizeText(item.series)}`;
      const ownedCount = countByCatalogId.get(item.id) ?? countBySignature.get(sig) ?? 0;

      filtered.push({ ...item, ownedCount });
    }

    return c.json({ items: filtered, total: filtered.length });
  });

  return app;
}
