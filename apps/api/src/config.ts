import path from 'node:path';

export interface AppConfig {
  port: number;
  jwtSecret: string;
  dbPath: string;
  corsOrigin: string;
}

/**
 * Loads runtime configuration from environment variables with safe local defaults.
 */
export function getConfig(): AppConfig {
  const defaultDbPath = process.env.VERCEL
    ? '/tmp/restrobuddy.db'
    : path.resolve(process.cwd(), 'data', 'restrobuddy.db');

  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'restrobuddy-dev-secret-change-in-production',
    dbPath: process.env.DB_PATH ?? defaultDbPath,
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}
