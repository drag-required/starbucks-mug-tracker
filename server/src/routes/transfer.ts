import { Hono } from 'hono';
import type { ImportMode } from '@starbucks-mug-tracker/shared';
import type { AppDatabase } from '../db/connection.js';
import { exportCsv, exportJson, importMugs, parseCsv } from '../services/import-export.js';

export function createTransferRoutes(db: AppDatabase): Hono {
  const app = new Hono();

  app.get('/export/:format', (c) => {
    const format = c.req.param('format').toLowerCase();
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === 'json') {
      const payload = exportJson(db);
      return c.text(JSON.stringify(payload, null, 2), 200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="starbucks-mugs-${dateStamp}.json"`,
      });
    }

    if (format === 'csv') {
      const csv = exportCsv(db);
      return c.text(csv, 200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="starbucks-mugs-${dateStamp}.csv"`,
      });
    }

    return c.json({ error: 'Unsupported export format. Use json or csv.' }, 400);
  });

  app.post('/import/:format', async (c) => {
    const format = c.req.param('format').toLowerCase();
    const modeParam = (c.req.query('mode') ?? 'merge').toLowerCase();
    if (modeParam !== 'merge' && modeParam !== 'replace') {
      return c.json({ error: 'mode must be merge or replace' }, 400);
    }
    const mode: ImportMode = modeParam;

    try {
      if (format === 'json') {
        const body = (await c.req.json()) as unknown;
        const rawItems = Array.isArray(body)
          ? body
          : body && typeof body === 'object' && Array.isArray((body as { mugs?: unknown }).mugs)
            ? (body as { mugs: unknown[] }).mugs
            : null;
        if (!rawItems) {
          return c.json({ error: 'JSON import must be an array or { mugs: [...] }' }, 400);
        }
        const result = importMugs(db, rawItems, mode);
        return c.json(result);
      }

      if (format === 'csv') {
        const text = await c.req.text();
        const records = parseCsv(text);
        if (records.length === 0) {
          return c.json({ error: 'CSV file contains no data rows.' }, 400);
        }
        const rawItems = records.map((r) => ({
          name: r.name,
          level: r.level,
          series: r.series || 'Discovery Series',
          size: r.size || '14oz Mug',
          countryCode: r.countryCode,
          countryName: r.countryName,
          stateCode: r.stateCode || null,
          stateName: r.stateName || null,
          city: r.city || null,
          latitude: Number(r.latitude),
          longitude: Number(r.longitude),
          quantity: r.quantity ? Number(r.quantity) : 1,
          acquiredDate: r.acquiredDate || null,
          notes: r.notes || '',
          catalogId: r.catalogId || null,
        }));
        const result = importMugs(db, rawItems, mode);
        return c.json(result);
      }

      return c.json({ error: 'Unsupported import format. Use json or csv.' }, 400);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Import failed';
      return c.json({ error: message }, 400);
    }
  });

  return app;
}
