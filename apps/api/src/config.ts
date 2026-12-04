import 'dotenv/config';
import { z } from 'zod';

const bool = z
  .enum(['true', 'false'])
  .default('false')
  .transform((v) => v === 'true');

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),

  // Customer-facing app(s) allowed to call the API from a browser.
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  // Staff admin app(s). Kept separate from the customer app. In production set this explicitly.
  ADMIN_CORS_ORIGINS: z.string().default(''),
  // Require a second factor (Supabase MFA, aal2) for every /api/admin request.
  ADMIN_REQUIRE_MFA: bool,

  // Public URL of the customer app, used to build links sent to referees.
  APP_URL: z.string().url().default('http://localhost:5173'),

  // How long a user's org membership / admin flag is cached in memory (seconds).
  // Org approvals and suspensions take effect within this window on other instances.
  AUTH_CACHE_TTL_SECONDS: z.coerce.number().int().min(0).max(300).default(15),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

export const config = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
  corsOrigins: list(parsed.data.CORS_ORIGINS),
  adminCorsOrigins: list(parsed.data.ADMIN_CORS_ORIGINS),
};

if (config.isProd && config.adminCorsOrigins.length === 0) {
  console.warn('ADMIN_CORS_ORIGINS is empty in production: the admin API will refuse all browser origins.');
}
