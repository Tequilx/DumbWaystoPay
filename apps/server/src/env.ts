import { fileURLToPath } from 'node:url'
import { z } from 'zod'

// Load apps/server/.env no matter how the server was started (pnpm dev, a root
// script, or plain node). Variables already set in the shell win over the file.
try {
  process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)))
} catch {
  // no .env file: use the shell environment only
}

const list = z
  .string()
  .default('')
  .transform((s) =>
    s
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean),
  )

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(2567),
  DATABASE_URL: z.string().default(''),
  SUPABASE_URL: z.string().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(''),
  SUPABASE_STORAGE_BUCKET: z.string().default('assets'),
  KIOSK_TOKENS: list,
  CORS_ORIGINS: list,
  WEB_DIST_DIR: z.string().default(''),
})

export const env = EnvSchema.parse(process.env)
export type Env = typeof env
