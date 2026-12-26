import { randomBytes } from 'node:crypto'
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
  /** Signs Back Office login cookies. Empty = random per start (logins end on restart). */
  SESSION_SECRET: z.string().default(''),
})

const parsed = EnvSchema.parse(process.env)
if (!parsed.SESSION_SECRET) {
  parsed.SESSION_SECRET = randomBytes(32).toString('hex')
  if (parsed.NODE_ENV === 'production') {
    console.warn(
      '[server] SESSION_SECRET is not set: Back Office logins end when the server restarts',
    )
  }
}

export const env = parsed
export type Env = typeof env
