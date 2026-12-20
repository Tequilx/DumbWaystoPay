import { defineConfig } from 'drizzle-kit'

// Load apps/server/.env when present (Node 22+).
try {
  process.loadEnvFile()
} catch {
  // no .env file: use the shell environment
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
})
