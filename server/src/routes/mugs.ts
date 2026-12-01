import crypto from 'node:crypto';
import { Hono } from 'hono';
import { normalizeText } from '@starbucks-mug-tracker/shared';
import type { AppDatabase } from '../db/connection.js';
import { mapUserMugRow, validateCreateMug, validateUpdateMug } from '../db/mappers.js';

export function createMugRoutes(db: AppDatabase): Hono {
  const app = new Hono();

  app.get('/', (c) => {
    const q = normalizeText(c.req.query('q'));
    const level = c.req.query('level')?.trim() || '';
    const series = c.req.query('series')?.trim() || '';
    const size = c.req.query('size')?.trim() || '';
    const country = c.req.query('country')?.trim().toUpperCase() || '';

    const rows = db
      .prepare('SELECT * FROM user_mugs ORDER BY created_at DESC, name ASC')
      .all()
      .map(mapUserMugRow);

    const items = rows.filter((m) => {
      if (level && m.level !== level) return false;
      if (series && m.series !== series) return false;
      if (size && m.size !== size) return false;
      if (country && m.countryCode !== country) return false;
      if (q) {
        const haystack = normalizeText(
          [m.name, m.city, m.stateName, m.stateCode, m.countryName, m.countryCode, m.series, m.notes]
            .filter(Boolean)
            .join(' '),
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return c.json({ items, total: items.length });
  });

  app.post('/', async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'Invalid JSON body' }, 400);
    }

    const parsed = validateCreateMug(body);
    if (!parsed.ok) {
      return c.json({ error: parsed.error }, 400);
    }

    const data = parsed.data;
    if (data.catalogId) {
      const cat = db.prepare('SELECT id FROM catalog_mugs WHERE id = ?').get(data.catalogId);
      if (!cat) {
        return c.json({ error: `Unknown catalogId: ${data.catalogId}` }, 400);
      }
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO user_mugs (
        id, catalog_id, name, level, series, size,
        country_code, country_name, state_code, state_name, city,
        latitude, longitude, quantity, acquired_date, notes,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.catalogId ?? null,
      data.name,
      data.level,
      data.series,
      data.size,
      data.countryCode,
      data.countryName,
      data.stateCode ?? null,
      data.stateName ?? null,
      data.city ?? null,
      data.latitude,
      data.longitude,
      data.quantity ?? 1,
      data.acquiredDate ?? null,
      data.notes ?? '',
      now,
      now,
    );

    const created = mapUserMugRow(db.prepare('SELECT * FROM user_mugs WHERE id = ?').get(id));
    return c.json(created, 201);
  });

  app.put('/:id', async (c) => {
    const id = c.req.param('id');
    const existingRaw = db.prepare('SELECT * FROM user_mugs WHERE id = ?').get(id);
    if (!existingRaw) {
      return c.json({ error: 'Mug not found' }, 404);
    }
    const existing = mapUserMugRow(existingRaw);

    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'Invalid JSON body' }, 400);
    }

    const parsed = validateUpdateMug(body);
    if (!parsed.ok) {
      return c.json({ error: parsed.error }, 400);
    }

    const u = parsed.data;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE user_mugs SET
        name = ?,
        level = ?,
        series = ?,
        size = ?,
        country_code = ?,
        country_name = ?,
        state_code = ?,
        state_name = ?,
        city = ?,
        latitude = ?,
        longitude = ?,
        quantity = ?,
        acquired_date = ?,
        notes = ?,
        updated_at = ?
      WHERE id = ?
    `).run(
      u.name ?? existing.name,
      u.level ?? existing.level,
      u.series ?? existing.series,
      u.size ?? existing.size,
      u.countryCode ?? existing.countryCode,
      u.countryName ?? existing.countryName,
      u.stateCode !== undefined ? u.stateCode : existing.stateCode,
      u.stateName !== undefined ? u.stateName : existing.stateName,
      u.city !== undefined ? u.city : existing.city,
      u.latitude ?? existing.latitude,
      u.longitude ?? existing.longitude,
      u.quantity ?? existing.quantity,
      u.acquiredDate !== undefined ? u.acquiredDate : existing.acquiredDate,
      u.notes !== undefined ? u.notes : existing.notes,
      now,
      id,
    );

    const updated = mapUserMugRow(db.prepare('SELECT * FROM user_mugs WHERE id = ?').get(id));
    return c.json(updated);
  });

  app.delete('/:id', (c) => {
    const id = c.req.param('id');
    const result = db.prepare('DELETE FROM user_mugs WHERE id = ?').run(id);
    if (result.changes === 0) {
      return c.json({ error: 'Mug not found' }, 404);
    }
    return c.json({ deleted: true, id });
  });

  return app;
}
