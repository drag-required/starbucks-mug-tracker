import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { loadConfig } from '../config.js';
import { openDatabase, type AppDatabase } from '../db/connection.js';
import { runMigrations } from '../db/schema.js';
import { seedStarterCatalog } from '../db/seed.js';
import { countGeocodeCache } from '../services/geocode.js';

describe('Near Me 3-tier lookup & geocoding', () => {
  let db: AppDatabase;

  beforeEach(() => {
    db = openDatabase(':memory:');
    runMigrations(db);
    seedStarterCatalog(db);
  });

  afterEach(() => {
    db.close();
  });

  it('checks city, state, country tiers + nearby spots and caches Nominatim response', async () => {
    let fetchCalls = 0;
    const mockFetch = vi.fn(async () => {
      fetchCalls += 1;
      return new Response(
        JSON.stringify({
          display_name: 'Seattle, King County, Washington, United States',
          address: {
            city: 'Seattle',
            state: 'Washington',
            country: 'United States',
            country_code: 'us',
            'ISO3166-2-lvl4': 'US-WA',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as unknown as typeof fetch;

    const config = loadConfig({ dbPath: ':memory:', nominatimDisabled: false });
    const app = createApp({ db, config, fetchImpl: mockFetch });

    // Own Seattle (Been There) and Washington (Discovery Series), but NOT United States
    await app.request('/api/mugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Seattle',
        level: 'city',
        series: 'Been There',
        size: '14oz Mug',
        countryCode: 'US',
        countryName: 'United States',
        stateCode: 'US-WA',
        stateName: 'Washington',
        city: 'Seattle',
        latitude: 47.6062,
        longitude: -122.3321,
      }),
    });

    await app.request('/api/mugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Washington',
        level: 'state',
        series: 'Discovery Series',
        size: '14oz Mug',
        countryCode: 'US',
        countryName: 'United States',
        stateCode: 'US-WA',
        stateName: 'Washington',
        latitude: 47.4,
        longitude: -121.49,
      }),
    });

    const res1 = await app.request('/api/near-me?lat=47.6062&lng=-122.3321&radiusKm=80');
    expect(res1.status).toBe(200);
    const data1 = (await res1.json()) as {
      detectedLocation: { city: string; stateCode: string; countryCode: string; source: string };
      cityTier: { owned: Array<{ series: string }>; availableCatalog: Array<{ series: string }> };
      stateTier: { owned: Array<{ series: string }>; availableCatalog: Array<{ series: string }> };
      countryTier: { owned: Array<unknown>; availableCatalog: Array<{ name: string }> };
      nearbySpots: Array<{ mugName: string; distanceKm: number }>;
    };

    expect(data1.detectedLocation.city).toBe('Seattle');
    expect(data1.detectedLocation.stateCode).toBe('US-WA');
    expect(data1.detectedLocation.source).toBe('nominatim');

    expect(data1.cityTier.owned.map((m) => m.series)).toEqual(['Been There']);
    expect(data1.cityTier.availableCatalog.some((c) => c.series === 'Discovery Series')).toBe(true);
    expect(data1.cityTier.availableCatalog.some((c) => c.series === 'Been There')).toBe(false);

    expect(data1.stateTier.owned.map((m) => m.series)).toEqual(['Discovery Series']);
    expect(data1.stateTier.availableCatalog.some((c) => c.series === 'Been There')).toBe(true);

    expect(data1.countryTier.owned).toHaveLength(0);
    expect(data1.countryTier.availableCatalog.length).toBeGreaterThan(0);

    // Nearby spots should include Bellevue / Tacoma / Pike Place within 80km, sorted ascending
    expect(data1.nearbySpots.length).toBeGreaterThan(0);
    expect(data1.nearbySpots[0].distanceKm).toBeLessThanOrEqual(
      data1.nearbySpots[data1.nearbySpots.length - 1].distanceKm,
    );

    // Second lookup near same coordinate hits SQLite geocode cache (no second fetch!)
    expect(countGeocodeCache(db)).toBe(1);
    const res2 = await app.request('/api/near-me?lat=47.6065&lng=-122.3320&radiusKm=80');
    expect(res2.status).toBe(200);
    const data2 = (await res2.json()) as { detectedLocation: { source: string } };
    expect(data2.detectedLocation.source).toBe('cache');
    expect(fetchCalls).toBe(1);
  });

  it('falls back gracefully when Nominatim is unavailable or disabled', async () => {
    const failingFetch = vi.fn(async () => {
      throw new Error('Network unreachable');
    }) as unknown as typeof fetch;

    const config = loadConfig({ dbPath: ':memory:', nominatimDisabled: false });
    const app = createApp({ db, config, fetchImpl: failingFetch });

    // Coordinates in Seattle should still match Seattle / US-WA / US via offline fallback
    const res = await app.request('/api/near-me?lat=47.6062&lng=-122.3321');
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      detectedLocation: { source: string; countryCode: string; stateCode: string };
    };
    expect(data.detectedLocation.source).toBe('offline-fallback');
    expect(data.detectedLocation.countryCode).toBe('US');
    expect(data.detectedLocation.stateCode).toBe('US-WA');

    // Local forward search fallback
    const searchRes = await app.request('/api/geocode/search?q=Tokyo');
    expect(searchRes.status).toBe(200);
    const searchData = (await searchRes.json()) as {
      items: Array<{ city: string | null; countryCode: string; source: string }>;
    };
    expect(searchData.items.some((i) => i.countryCode === 'JP')).toBe(true);
  });
});
