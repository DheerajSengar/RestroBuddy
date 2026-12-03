import cors from 'cors';
import express from 'express';
import { getConfig } from './config.js';
import { getDb } from './db/client.js';
import { initializeSchema } from './db/schema.js';
import { seedDatabase } from './db/seed.js';
import analyticsRoutes from './routes/analytics.js';
import authRoutes from './routes/auth.js';
import menuRoutes from './routes/menu.js';
import orderRoutes from './routes/orders.js';
import reservationRoutes from './routes/reservations.js';

/**
 * Creates and configures the Express application with initialized database and routes.
 */
export function createApp(dbPath?: string) {
  const config = getConfig();
  const db = getDb(dbPath ?? config.dbPath);
  initializeSchema(db);
  seedDatabase(db);

  const app = express();
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.json({
      service: 'restrobuddy-api',
      message: 'RestroBuddy API is running. Open the Vite Web UI (e.g. http://localhost:5173 or http://localhost:5174) or check /api/health.',
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'restrobuddy-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/reservations', reservationRoutes);
  app.use('/api/analytics', analyticsRoutes);

  return app;
}

const isDirectRun =
  process.argv[1]?.endsWith('index.ts') || process.argv[1]?.endsWith('index.js');

if (isDirectRun) {
  const config = getConfig();
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`RestroBuddy API listening on http://localhost:${config.port}`);
  });
}
