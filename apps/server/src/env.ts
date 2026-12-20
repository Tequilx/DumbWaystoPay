import { z } from 'zod'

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
