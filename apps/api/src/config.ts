import path from 'node:path';

export interface AppConfig {
  port: number;
  jwtSecret: string;
  dbPath: string;
  corsOrigin: string;
  openAiApiKey: string;
}

/**
 * Loads runtime configuration from environment variables with safe local defaults.
 */
export function getConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'restrobuddy-dev-secret-change-in-production',
    dbPath: process.env.DB_PATH ?? path.resolve(process.cwd(), 'data', 'restrobuddy.db'),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    openAiApiKey: process.env.OPENAI_API_KEY ?? '',
  };
}
