import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config();
// Local checkouts previously kept the provider key in the project root.
// Read it server-side during development only; never inject it into Vite.
if (process.env.NODE_ENV !== 'production') {
  dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });
}

// --- Security: Validate critical environment variables at startup ---
function requireEnvSecret(name: string, minLength = 32): string {
  const value = process.env[name];
  if (!value || value.trim().length < minLength) {
    // In production, a missing/weak secret is a fatal misconfiguration — crash immediately.
    // In development, allow a generated warning but still require the variable to be set.
    const msg = `\n[SECURITY] FATAL: Environment variable "${name}" is missing or too short (min ${minLength} chars).\nSet it in your server/.env file before starting the server.\n`;
    console.error(msg);
    process.exit(1);
  }
  return value.trim();
}

export const env = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db',
  // JWT_SECRET MUST be set — no fallback allowed. Server crashes if missing or weak.
  JWT_SECRET: requireEnvSecret('JWT_SECRET', 32),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GROQ_API_KEY: process.env.GROQ_API_KEY || '',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '474263862541-2bob3nl4c1873dlat8p71l2c5tr0uh9u.apps.googleusercontent.com',
  CORS_ORIGIN: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174')
    .split(',')
    .map(o => o.trim()),
  RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS ? parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) : 15 * 60 * 1000,
  RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) : 300,
  AI_RATE_LIMIT_MAX: process.env.AI_RATE_LIMIT_MAX ? parseInt(process.env.AI_RATE_LIMIT_MAX, 10) : 20,
};
