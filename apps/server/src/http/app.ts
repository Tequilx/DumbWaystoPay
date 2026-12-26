// REST API (Hono). Mounted under /api on the same HTTP server as Colyseus.
// See AGENTS.md section 7 (REST).
import { sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { db } from '../db/client.ts'
import { env } from '../env.ts'
import { adminRoutes } from './admin.ts'

export const api = new Hono().basePath('/api')

if (env.CORS_ORIGINS.length > 0) {
  api.use('*', cors({ origin: env.CORS_ORIGINS, credentials: true }))
}

/** db: 'off' = no DATABASE_URL, 'ok' = query worked, 'error' = cannot reach the database. */
api.get('/health', async (c) => {
  if (!db) return c.json({ ok: true, db: 'off' })
  try {
    await db.execute(sql`select 1`)
    return c.json({ ok: true, db: 'ok' })
  } catch (err) {
    console.error('[health] database check failed:', err)
    return c.json({ ok: false, db: 'error' }, 503)
  }
})

/** Server clock, so screens can compute remainingMs from state.endsAt. */
api.get('/time', (c) => c.json({ now: Date.now() }))

// Monster card data for /card/:token (public, token is hard to guess).
api.get('/card/:token', (c) => {
  // TODO(Kaiwhan): look up games.cardToken
  return c.json({ error: 'not implemented' }, 501)
})

api.get('/voter-card/:gameId/:voterId', (c) => {
  // TODO(Kaiwhan): voter_rewards + reward_items
  return c.json({ error: 'not implemented' }, 501)
})

api.route('/admin', adminRoutes)

export type Api = typeof api
