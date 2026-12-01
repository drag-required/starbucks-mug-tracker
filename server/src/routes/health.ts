import { Hono } from 'hono';
import type { AppConfig } from '@starbucks-mug-tracker/shared';
import type { ServerConfig } from '../config.js';
import type { AppDatabase } from '../db/connection.js';

export function createHealthRoutes(db: AppDatabase, config: ServerConfig): Hono {
  const app = new Hono();

  app.get('/health', (c) => {
    const row = db.prepare('SELECT COUNT(*) as c FROM user_mugs').get() as { c: number };
    return c.json({
      status: 'ok',
      db: 'ok',
      uptime: Math.round(process.uptime()),
      mugCount: row.c,
    });
  });

  app.get('/config', (c) => {
    const payload: AppConfig = {
      appTitle: config.appTitle,
      authEnabled: Boolean(config.adminPassword),
      publicReadOnly: config.publicReadOnly,
      mapStyleLightUrl: config.mapStyleLightUrl,
      mapStyleDarkUrl: config.mapStyleDarkUrl,
    };
    return c.json(payload);
  });

  return app;
}
