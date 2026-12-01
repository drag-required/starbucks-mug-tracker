import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadConfig } from '../config.js';
import { openDatabase, type AppDatabase } from '../db/connection.js';
import { runMigrations } from '../db/schema.js';
import { seedStarterCatalog } from '../db/seed.js';

describe('API CRUD, catalog & stats', () => {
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
    const config = loadConfig({
      dbPath: ':memory:',
      adminPassword: '',
      nominatimDisabled: true,
    });
    return createApp({ db, config });
  }

  it('seeds starter catalog idempotently without duplicating rows', () => {
    const first = (db.prepare('SELECT COUNT(*) as c FROM catalog_mugs').get() as { c: number }).c;
    expect(first).toBeGreaterThan(200);
    seedStarterCatalog(db);
    const second = (db.prepare('SELECT COUNT(*) as c FROM catalog_mugs').get() as { c: number }).c;
    expect(second).toBe(first);
  });

  it('returns health & config', async () => {
    const app = makeApp();
    const health = await app.request('/api/health');
    expect(health.status).toBe(200);
    const body = (await health.json()) as { status: string; mugCount: number };
    expect(body.status).toBe('ok');
    expect(body.mugCount).toBe(0);

    const cfgRes = await app.request('/api/config');
    expect(cfgRes.status).toBe(200);
    const cfg = (await cfgRes.json()) as { appTitle: string; authEnabled: boolean };
    expect(cfg.appTitle).toBe('Starbucks Mug Tracker');
    expect(cfg.authEnabled).toBe(false);
  });

  it('supports full mug CRUD, catalog ownedCount, and stats aggregation', async () => {
    const app = makeApp();

    // Pick Seattle catalog mug
    const catRes = await app.request('/api/catalog?q=Seattle');
    expect(catRes.status).toBe(200);
    const catData = (await catRes.json()) as {
      items: Array<{
        id: string;
        name: string;
        level: string;
        series: string;
        size: string;
        countryCode: string;
        countryName: string;
        stateCode: string | null;
        stateName: string | null;
        city: string | null;
        latitude: number;
        longitude: number;
        ownedCount: number;
      }>;
    };
    expect(catData.items.length).toBeGreaterThan(0);
    const seattle = catData.items[0];
    expect(seattle.ownedCount).toBe(0);

    // Create from catalog + custom state + custom country
    const createCity = await app.request('/api/mugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        catalogId: seattle.id,
        name: seattle.name,
        level: seattle.level,
        series: seattle.series,
        size: seattle.size,
        countryCode: seattle.countryCode,
        countryName: seattle.countryName,
        stateCode: seattle.stateCode,
        stateName: seattle.stateName,
        city: seattle.city,
        latitude: seattle.latitude,
        longitude: seattle.longitude,
        quantity: 2,
        acquiredDate: '2026-05-12',
        notes: 'Bought near Pike Place',
      }),
    });
    expect(createCity.status).toBe(201);
    const createdCity = (await createCity.json()) as { id: string; quantity: number };

    const createState = await app.request('/api/mugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Washington',
        level: 'state',
        series: 'Been There',
        size: '14oz Mug',
        countryCode: 'US',
        countryName: 'United States',
        stateCode: 'US-WA',
        stateName: 'Washington',
        latitude: 47.4,
        longitude: -121.49,
        acquiredDate: '2026-05-12',
      }),
    });
    expect(createState.status).toBe(201);

    const createCountry = await app.request('/api/mugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Japan',
        level: 'country',
        series: 'Discovery Series',
        size: '14oz Mug',
        countryCode: 'JP',
        countryName: 'Japan',
        latitude: 36.2,
        longitude: 138.25,
        acquiredDate: '2026-06-01',
      }),
    });
    expect(createCountry.status).toBe(201);

    // Verify catalog ownedCount updated
    const catAfter = await app.request('/api/catalog?q=Seattle');
    const catAfterData = (await catAfter.json()) as { items: Array<{ id: string; ownedCount: number }> };
    const found = catAfterData.items.find((i) => i.id === seattle.id);
    expect(found?.ownedCount).toBe(2);

    // Update quantity & notes
    const updateRes = await app.request(`/api/mugs/${createdCity.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: 3, notes: 'Updated note' }),
    });
    expect(updateRes.status).toBe(200);
    const updated = (await updateRes.json()) as { quantity: number; notes: string };
    expect(updated.quantity).toBe(3);
    expect(updated.notes).toBe('Updated note');

    // Stats check
    const statsRes = await app.request('/api/stats');
    expect(statsRes.status).toBe(200);
    const stats = (await statsRes.json()) as {
      uniqueMugs: number;
      totalQuantity: number;
      countriesCount: number;
      usStatesCount: number;
      citiesCount: number;
      timeline: Array<{ month: string; count: number }>;
    };
    expect(stats.uniqueMugs).toBe(3);
    expect(stats.totalQuantity).toBe(5);
    expect(stats.countriesCount).toBe(2);
    expect(stats.usStatesCount).toBe(1);
    expect(stats.citiesCount).toBe(1);
    expect(stats.timeline).toEqual([
      { month: '2026-05', count: 2, quantity: 4 },
      { month: '2026-06', count: 1, quantity: 1 },
    ]);

    // Delete & 404 check
    const delRes = await app.request(`/api/mugs/${createdCity.id}`, { method: 'DELETE' });
    expect(delRes.status).toBe(200);
    const delMissing = await app.request(`/api/mugs/${createdCity.id}`, { method: 'DELETE' });
    expect(delMissing.status).toBe(404);
  });

  it('rejects invalid mug inputs with 400', async () => {
    const app = makeApp();
    const res = await app.request('/api/mugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: '',
        level: 'planet',
        latitude: 200,
        longitude: 0,
      }),
    });
    expect(res.status).toBe(400);
  });
});
