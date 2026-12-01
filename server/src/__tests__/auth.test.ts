import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadConfig } from '../config.js';
import { openDatabase, type AppDatabase } from '../db/connection.js';
import { runMigrations } from '../db/schema.js';
import { seedStarterCatalog } from '../db/seed.js';

describe('Authentication modes', () => {
  let db: AppDatabase;

  beforeEach(() => {
    db = openDatabase(':memory:');
    runMigrations(db);
    seedStarterCatalog(db);
  });

  afterEach(() => {
    db.close();
  });

  const sampleMug = {
    name: 'Seattle',
    level: 'city',
    series: 'Discovery Series',
    size: '14oz Mug',
    countryCode: 'US',
    countryName: 'United States',
    stateCode: 'US-WA',
    stateName: 'Washington',
    city: 'Seattle',
    latitude: 47.6062,
    longitude: -122.3321,
  };

  it('allows reads and writes in open mode when ADMIN_PASSWORD is unset', async () => {
    const app = createApp({
      db,
      config: loadConfig({ dbPath: ':memory:', adminPassword: '', nominatimDisabled: true }),
    });
    const res = await app.request('/api/mugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleMug),
    });
    expect(res.status).toBe(201);
  });

  it('blocks writes in PUBLIC_READONLY=true mode until signed in with valid password', async () => {
    const app = createApp({
      db,
      config: loadConfig({
        dbPath: ':memory:',
        adminPassword: 'unit-test-password-only',
        publicReadOnly: true,
        nominatimDisabled: true,
      }),
    });

    // Reads succeed
    expect((await app.request('/api/mugs')).status).toBe(200);
    expect((await app.request('/api/stats')).status).toBe(200);

    // Unauthenticated write blocked
    const blocked = await app.request('/api/mugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleMug),
    });
    expect(blocked.status).toBe(401);

    // Tampered cookie blocked
    const tampered = await app.request('/api/mugs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: 'smt_session=9999999999999.deadbeef',
      },
      body: JSON.stringify(sampleMug),
    });
    expect(tampered.status).toBe(401);

    // Wrong password rejected
    const badLogin = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'wrong' }),
    });
    expect(badLogin.status).toBe(401);

    // Correct password sets cookie
    const goodLogin = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'unit-test-password-only' }),
    });
    expect(goodLogin.status).toBe(200);
    const setCookie = goodLogin.headers.get('set-cookie');
    expect(setCookie).toContain('smt_session=');
    const cookiePair = setCookie!.split(';')[0];

    // Authenticated write succeeds
    const allowed = await app.request('/api/mugs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
      },
      body: JSON.stringify(sampleMug),
    });
    expect(allowed.status).toBe(201);
  });

  it('blocks reads and writes in PUBLIC_READONLY=false mode except health/config/auth', async () => {
    const app = createApp({
      db,
      config: loadConfig({
        dbPath: ':memory:',
        adminPassword: 'unit-test-password-only',
        publicReadOnly: false,
        nominatimDisabled: true,
      }),
    });

    expect((await app.request('/api/health')).status).toBe(200);
    expect((await app.request('/api/config')).status).toBe(200);
    expect((await app.request('/api/auth/status')).status).toBe(200);
    expect((await app.request('/api/mugs')).status).toBe(401);
    expect((await app.request('/api/stats')).status).toBe(401);
  });
});
