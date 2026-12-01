import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadConfig } from '../config.js';
import { openDatabase, type AppDatabase } from '../db/connection.js';
import { runMigrations } from '../db/schema.js';
import { seedStarterCatalog } from '../db/seed.js';
import { parseCsv } from '../services/import-export.js';

describe('JSON & CSV Export / Import', () => {
  let db: AppDatabase;

  beforeEach(() => {
    db = openDatabase(':memory:');
    runMigrations(db);
    seedStarterCatalog(db);
  });

  afterEach(() => {
    db.close();
  });

  function makeApp() {
    return createApp({
      db,
      config: loadConfig({ dbPath: ':memory:', nominatimDisabled: true }),
    });
  }

  it('parses RFC-4180 CSV with quoted commas and escaped quotes', () => {
    const csv =
      'name,notes\r\n"Seattle, WA","Bought at ""Pike Place"", great trip"\r\nTokyo,"Simple note"\r\n';
    const records = parseCsv(csv);
    expect(records).toEqual([
      { name: 'Seattle, WA', notes: 'Bought at "Pike Place", great trip' },
      { name: 'Tokyo', notes: 'Simple note' },
    ]);
  });

  it('round-trips JSON and CSV exports with merge deduplication and transactional replace', async () => {
    const app = makeApp();

    await app.request('/api/mugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'London',
        level: 'city',
        series: 'Been There',
        size: '14oz Mug',
        countryCode: 'GB',
        countryName: 'United Kingdom',
        city: 'London',
        latitude: 51.5072,
        longitude: -0.1276,
        notes: 'Covent Garden, rainy day',
      }),
    });

    const csvExport = await app.request('/api/export/csv');
    expect(csvExport.status).toBe(200);
    const csvText = await csvExport.text();
    expect(csvText).toContain('"Covent Garden, rainy day"');

    // Merge same CSV -> skips duplicate
    const mergeRes = await app.request('/api/import/csv?mode=merge', {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv' },
      body: csvText,
    });
    expect(mergeRes.status).toBe(200);
    const mergeData = (await mergeRes.json()) as { added: number; skipped: number; totalAfter: number };
    expect(mergeData.added).toBe(0);
    expect(mergeData.skipped).toBe(1);
    expect(mergeData.totalAfter).toBe(1);

    // Invalid replace rolls back and preserves existing mug!
    const badReplace = await app.request('/api/import/json?mode=replace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ name: '', level: 'invalid', latitude: 999, longitude: 0 }]),
    });
    expect(badReplace.status).toBe(400);

    const mugsAfterBad = await app.request('/api/mugs');
    const mugsData = (await mugsAfterBad.json()) as { total: number };
    expect(mugsData.total).toBe(1);

    // Valid JSON replace
    const jsonExport = await app.request('/api/export/json');
    expect(jsonExport.status).toBe(200);
    const jsonPayload = await jsonExport.text();
    const replaceRes = await app.request('/api/import/json?mode=replace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonPayload,
    });
    expect(replaceRes.status).toBe(200);
    const replaceData = (await replaceRes.json()) as { added: number; totalAfter: number };
    expect(replaceData.added).toBe(1);
    expect(replaceData.totalAfter).toBe(1);
  });
});
