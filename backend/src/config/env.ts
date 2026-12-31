import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().min(1).default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  PGR_DB_HOST: z.string().min(1).default('localhost'),
  PGR_DB_PORT: z.coerce.number().int().positive().default(55432),
  PGR_DB_NAME: z.string().min(1).default('pgr_teste'),
  PGR_DB_USER: z.string().min(1).default('pgr_dev'),
  PGR_DB_PASSWORD: z.string().min(1).default('pgr_dev_password'),
  PGR_DB_POOL_MAX: z.coerce.number().int().positive().default(20),
  PGR_DB_IDLE_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  PGR_DB_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(source);
}
