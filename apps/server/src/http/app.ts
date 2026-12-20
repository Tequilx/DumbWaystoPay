// REST API (Hono). Mounted under /api on the same HTTP server as Colyseus.
// See AGENTS.md section 7 (REST).
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { env } from '../env.ts'
import { adminRoutes } from './admin.ts'

export const api = new Hono().basePath('/api')

if (env.CORS_ORIGINS.length > 0) {
  api.use('*', cors({ origin: env.CORS_ORIGINS, credentials: true }))
}

api.get('/health', (c) => c.json({ ok: true }))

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
