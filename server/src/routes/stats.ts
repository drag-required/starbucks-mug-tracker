import { Hono } from 'hono';
import type { AppDatabase } from '../db/connection.js';
import { computeStats } from '../services/stats.js';

export function createStatsRoutes(db: AppDatabase): Hono {
  const app = new Hono();

  app.get('/', (c) => {
    return c.json(computeStats(db));
  });

  return app;
}
