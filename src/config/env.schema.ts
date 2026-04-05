import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  API_KEY_HASH_PEPPER: z.string().min(16),
  SESSION_ENCRYPTION_KEY: z.string().min(32),
  SYNC_ENABLED: z.enum(['true', 'false']).default('true'),
  SYNC_INTERVAL_SECONDS: z.coerce.number().positive().default(60),
});

export type AppEnv = z.infer<typeof envSchema>;
