// Back Office API: /api/admin/*. Every route needs a logged-in staff member.
// TODO(Kaiwhan): auth (admins table), CRUD for events, monsters, cosmetics, items,
// reward-items, settings, games, stats, and POST /upload to Supabase Storage.
import { Hono } from 'hono'
import { matchMaker } from '@colyseus/core'
import { STAGE_ROOM, type StageRoom } from '../rooms/StageRoom.ts'

export const adminRoutes = new Hono()

adminRoutes.use('*', async (c, next) => {
  // TODO: replace with a real session check before deploying.
  if (process.env.NODE_ENV === 'production') return c.json({ error: 'unauthorized' }, 401)
  await next()
})

adminRoutes.post('/stage/reset', async (c) => {
  const [listing] = await matchMaker.query({ name: STAGE_ROOM })
  if (!listing) return c.json({ error: 'stage room not running' }, 503)
  const room = matchMaker.getLocalRoomById(listing.roomId) as StageRoom | undefined
  await room?.adminReset()
  return c.json({ ok: true })
})
