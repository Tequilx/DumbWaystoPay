// Back Office API: /api/admin/*. Everything except /login and /logout needs a logged-in account.
// TODO(Kaiwhan): CRUD for monsters, cosmetics, items, reward-items, settings, games.
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { bodyLimit } from 'hono/body-limit'
import { matchMaker } from '@colyseus/core'
import { and, count, countDistinct, desc, eq, ilike, isNull } from 'drizzle-orm'
import { verifyPassword } from '../auth/password.ts'
import { db } from '../db/client.ts'
import { EventInput } from '@dwtp/shared/content'
import { admins, cosmetics, desireItems, events, games, voters } from '../db/schema.ts'
import { STAGE_ROOM, type StageRoom } from '../rooms/StageRoom.ts'
import {
  checkImage,
  MAX_IMAGE_BYTES,
  StorageOffError,
  StorageRefusedError,
  uploadImage,
} from '../storage.ts'
import { rateLimit } from './rateLimit.ts'
import { endSession, requireAdmin, startSession, type AdminSession } from './session.ts'

export const adminRoutes = new OpenAPIHono<{ Variables: { admin: AdminSession } }>()

const ErrorBody = z.object({ error: z.string() })
const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: ErrorBody } },
})
const security = [{ cookieAuth: [] }]

// --- login (no session needed) ----------------------------------------------

const Me = z.object({ email: z.string(), role: z.enum(['admin', 'staff']) }).openapi('AdminMe')

adminRoutes.use('/login', rateLimit(5))
adminRoutes.openapi(
  createRoute({
    method: 'post',
    path: '/login',
    tags: ['Admin'],
    summary: 'Log in to the Back Office (sets an httpOnly cookie)',
    description: 'Limited to 5 attempts per minute per IP.',
    request: {
      body: {
        content: {
          'application/json': {
            schema: z.object({
              email: z.string().email().openapi({ example: 'admin@example.com' }),
              password: z.string().min(1),
            }),
          },
        },
      },
    },
    responses: {
      200: { description: 'Logged in', content: { 'application/json': { schema: Me } } },
      401: errorResponse('Wrong email or password'),
      429: errorResponse('Too many attempts'),
      503: errorResponse('Database is off'),
    },
  }),
  async (c) => {
    if (!db) return c.json({ error: 'database is off' }, 503)
    const { email, password } = c.req.valid('json')
    const [admin] = await db
      .select()
      .from(admins)
      .where(eq(admins.email, email.toLowerCase()))
      .limit(1)
    if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
      return c.json({ error: 'wrong email or password' }, 401)
    }
    await startSession(c, { adminId: admin.id, email: admin.email, role: admin.role })
    return c.json({ email: admin.email, role: admin.role }, 200)
  },
)

// --- everything below needs a session ----------------------------------------

adminRoutes.use('*', async (c, next) => {
  // Logout works without a valid session so a stale cookie can always be cleared.
  if (c.req.path.endsWith('/admin/login') || c.req.path.endsWith('/admin/logout')) return next()
  return requireAdmin(c, next)
})

adminRoutes.openapi(
  createRoute({
    method: 'post',
    path: '/logout',
    tags: ['Admin'],
    summary: 'Log out',
    security,
    responses: {
      200: {
        description: 'Logged out',
        content: { 'application/json': { schema: z.object({ ok: z.boolean() }) } },
      },
    },
  }),
  (c) => {
    endSession(c)
    return c.json({ ok: true }, 200)
  },
)

adminRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/me',
    tags: ['Admin'],
    summary: 'Who is logged in',
    security,
    responses: {
      200: {
        description: 'Logged in staff member',
        content: { 'application/json': { schema: Me } },
      },
      401: errorResponse('Not logged in'),
    },
  }),
  (c) => c.json({ email: c.get('admin').email, role: c.get('admin').role }, 200),
)

// --- events (the question bank) ----------------------------------------------

const PER_PAGE = 10

const AdminEvent = z
  .object({
    id: z.number().int(),
    title: z.string(),
    kind: z.enum(['scam', 'good']),
    category: z.enum(['message', 'call']),
    effectMoney: z.number().int(),
    effectNeed: z.number().int().nullable(),
    dropCosmeticId: z.number().int().nullable(),
    callerName: z.string().nullable(),
    callerImageUrl: z.string().nullable(),
    audioUrl: z.string().nullable(),
    published: z.boolean(),
    updatedAt: z.string(),
  })
  .openapi('AdminEvent')

const eventColumns = {
  id: events.id,
  title: events.title,
  kind: events.kind,
  category: events.category,
  effectMoney: events.effectMoney,
  effectNeed: events.effectNeed,
  dropCosmeticId: events.dropCosmeticId,
  callerName: events.callerName,
  callerImageUrl: events.callerImageUrl,
  audioUrl: events.audioUrl,
  published: events.published,
  updatedAt: events.updatedAt,
}
const toAdminEvent = <T extends { updatedAt: Date }>(r: T) => ({
  ...r,
  updatedAt: r.updatedAt.toISOString(),
})

adminRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/events',
    tags: ['Admin'],
    summary: 'Question bank: search and page through events (10 per page)',
    security,
    request: {
      query: z.object({
        search: z
          .string()
          .trim()
          .optional()
          .openapi({ description: 'Matches the title', example: 'ลงทุน' }),
        page: z.coerce.number().int().min(1).default(1).openapi({ example: 1 }),
        kind: z.enum(['scam', 'good']).optional(),
        category: z.enum(['message', 'call']).optional(),
        published: z.enum(['true', 'false']).optional(),
      }),
    },
    responses: {
      200: {
        description: 'One page of events',
        content: {
          'application/json': {
            schema: z.object({
              data: z.array(AdminEvent),
              total: z.number().int(),
              page: z.number().int(),
              perPage: z.number().int(),
            }),
          },
        },
      },
      401: errorResponse('Not logged in'),
      503: errorResponse('Database is off'),
    },
  }),
  async (c) => {
    if (!db) return c.json({ error: 'database is off' }, 503)
    const { search, page, kind, category, published } = c.req.valid('query')
    const escaped = search?.replace(/[\\%_]/g, (ch) => '\\' + ch)
    const where = and(
      isNull(events.deletedAt),
      escaped ? ilike(events.title, `%${escaped}%`) : undefined,
      kind ? eq(events.kind, kind) : undefined,
      category ? eq(events.category, category) : undefined,
      published ? eq(events.published, published === 'true') : undefined,
    )
    const [rows, totals] = await Promise.all([
      db
        .select(eventColumns)
        .from(events)
        .where(where)
        .orderBy(desc(events.id))
        .limit(PER_PAGE)
        .offset((page - 1) * PER_PAGE),
      db.select({ value: count() }).from(events).where(where),
    ])
    const data = rows.map(toAdminEvent)
    return c.json({ data, total: totals[0]?.value ?? 0, page, perPage: PER_PAGE }, 200)
  },
)

const EventId = z.object({ id: z.coerce.number().int().positive().openapi({ example: 1 }) })
const eventBody = {
  body: { content: { 'application/json': { schema: EventInput.openapi('EventInput') } } },
}
const eventResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: AdminEvent } },
})

/** The cosmetic a scam drops must exist; otherwise the insert would fail on the foreign key. */
async function cosmeticMissing(input: EventInput): Promise<boolean> {
  if (input.dropCosmeticId === null || !db) return false
  const [row] = await db
    .select({ id: cosmetics.id })
    .from(cosmetics)
    .where(and(eq(cosmetics.id, input.dropCosmeticId), isNull(cosmetics.deletedAt)))
  return !row
}

adminRoutes.openapi(
  createRoute({
    method: 'post',
    path: '/events',
    tags: ['Admin'],
    summary: 'Add a question',
    security,
    request: eventBody,
    responses: {
      201: eventResponse('Created'),
      400: errorResponse('Invalid question'),
      401: errorResponse('Not logged in'),
      503: errorResponse('Database is off'),
    },
  }),
  async (c) => {
    if (!db) return c.json({ error: 'database is off' }, 503)
    const input = c.req.valid('json')
    if (await cosmeticMissing(input)) return c.json({ error: 'unknown dropCosmeticId' }, 400)
    const [row] = await db.insert(events).values(input).returning(eventColumns)
    return c.json(toAdminEvent(row!), 201)
  },
)

adminRoutes.openapi(
  createRoute({
    method: 'put',
    path: '/events/{id}',
    tags: ['Admin'],
    summary: 'Edit a question (send every field)',
    security,
    request: { params: EventId, ...eventBody },
    responses: {
      200: eventResponse('Saved'),
      400: errorResponse('Invalid question'),
      401: errorResponse('Not logged in'),
      404: errorResponse('No such question'),
      503: errorResponse('Database is off'),
    },
  }),
  async (c) => {
    if (!db) return c.json({ error: 'database is off' }, 503)
    const { id } = c.req.valid('param')
    const input = c.req.valid('json')
    if (await cosmeticMissing(input)) return c.json({ error: 'unknown dropCosmeticId' }, 400)
    const [row] = await db
      .update(events)
      .set(input)
      .where(and(eq(events.id, id), isNull(events.deletedAt)))
      .returning(eventColumns)
    if (!row) return c.json({ error: 'not found' }, 404)
    return c.json(toAdminEvent(row), 200)
  },
)

adminRoutes.openapi(
  createRoute({
    method: 'delete',
    path: '/events/{id}',
    tags: ['Admin'],
    summary: 'Delete a question (soft delete: game history keeps it)',
    security,
    request: { params: EventId },
    responses: {
      200: {
        description: 'Deleted',
        content: { 'application/json': { schema: z.object({ ok: z.boolean() }) } },
      },
      401: errorResponse('Not logged in'),
      404: errorResponse('No such question'),
      503: errorResponse('Database is off'),
    },
  }),
  async (c) => {
    if (!db) return c.json({ error: 'database is off' }, 503)
    const { id } = c.req.valid('param')
    const [row] = await db
      .update(events)
      .set({ deletedAt: new Date() })
      .where(and(eq(events.id, id), isNull(events.deletedAt)))
      .returning({ id: events.id })
    if (!row) return c.json({ error: 'not found' }, 404)
    return c.json({ ok: true }, 200)
  },
)

// --- cosmetics (dropdown in the question form) ---------------------------------

adminRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/cosmetics',
    tags: ['Admin'],
    summary: 'All cosmetics (for picking what a scam question drops)',
    security,
    responses: {
      200: {
        description: 'Cosmetics',
        content: {
          'application/json': {
            schema: z.object({
              data: z.array(
                z.object({ id: z.number().int(), name: z.string(), category: z.string() }),
              ),
            }),
          },
        },
      },
      401: errorResponse('Not logged in'),
      503: errorResponse('Database is off'),
    },
  }),
  async (c) => {
    if (!db) return c.json({ error: 'database is off' }, 503)
    const data = await db
      .select({ id: cosmetics.id, name: cosmetics.name, category: cosmetics.category })
      .from(cosmetics)
      .where(isNull(cosmetics.deletedAt))
      .orderBy(cosmetics.id)
    return c.json({ data }, 200)
  },
)

// --- upload (Supabase Storage) --------------------------------------------------

// Refuse oversized bodies before reading them (5 MB image + room for the multipart wrapper).
adminRoutes.use(
  '/upload',
  bodyLimit({
    maxSize: MAX_IMAGE_BYTES + 64 * 1024,
    onError: (c) => c.json({ error: 'file must be 5 MB or smaller' }, 413),
  }),
)
adminRoutes.openapi(
  createRoute({
    method: 'post',
    path: '/upload',
    tags: ['Admin'],
    summary: 'Upload an image to Supabase Storage (png, jpeg, webp, gif; up to 5 MB)',
    security,
    request: {
      body: {
        content: {
          'multipart/form-data': {
            schema: z.object({ file: z.any().openapi({ type: 'string', format: 'binary' }) }),
          },
        },
      },
    },
    responses: {
      201: {
        description: 'Uploaded; use url as an image URL field',
        content: { 'application/json': { schema: z.object({ url: z.string() }) } },
      },
      400: errorResponse('Not an image or too big'),
      413: errorResponse('Body over 5 MB'),
      401: errorResponse('Not logged in'),
      502: errorResponse('Storage refused the file'),
      503: errorResponse('Storage is not set up'),
    },
  }),
  async (c) => {
    const { file } = c.req.valid('form')
    if (!(file instanceof File)) return c.json({ error: 'send the image as field "file"' }, 400)
    const problem = checkImage(file)
    if (problem) return c.json({ error: problem }, 400)
    try {
      return c.json(await uploadImage(file), 201)
    } catch (err) {
      if (err instanceof StorageOffError) return c.json({ error: 'storage is off' }, 503)
      console.error('[upload]', err)
      const reason = err instanceof StorageRefusedError ? `: ${err.message}` : ''
      return c.json({ error: `storage upload failed${reason}` }, 502)
    }
  },
)

// --- game control ------------------------------------------------------------

/** The running stage room, or undefined (not started yet, or no Colyseus server in tests). */
async function stageRoom(): Promise<StageRoom | undefined> {
  try {
    const [listing] = await matchMaker.query({ name: STAGE_ROOM })
    return listing ? (matchMaker.getLocalRoomById(listing.roomId) as StageRoom) : undefined
  } catch {
    return undefined
  }
}

adminRoutes.openapi(
  createRoute({
    method: 'post',
    path: '/stage/reset',
    tags: ['Admin'],
    summary: 'End the current game and return every screen to idle',
    security,
    responses: {
      200: {
        description: 'Reset done',
        content: { 'application/json': { schema: z.object({ ok: z.boolean() }) } },
      },
      401: errorResponse('Not logged in'),
      503: errorResponse('Stage room not running'),
    },
  }),
  async (c) => {
    const [listing] = await matchMaker.query({ name: STAGE_ROOM })
    if (!listing) return c.json({ error: 'stage room not running' }, 503)
    const room = matchMaker.getLocalRoomById(listing.roomId) as StageRoom | undefined
    await room?.adminReset()
    return c.json({ ok: true }, 200)
  },
)

// --- overview stats ------------------------------------------------------------

const Stats = z
  .object({
    players: z.number().openapi({ description: 'Games played (aborted games left out)' }),
    finished: z.number().openapi({ description: 'Games that reached the ending' }),
    wins: z.number().openapi({ description: 'win + special' }),
    special: z.number().openapi({ description: 'Need 0 at the end (APPROVED stamp)' }),
    losses: z.number(),
    totalVoters: z.number().openapi({ description: 'Distinct voter names across all games' }),
    votersNow: z.number().openapi({ description: 'Voters connected right now' }),
    tvNow: z.number(),
    topItem: z
      .object({ id: z.number(), name: z.string(), count: z.number() })
      .nullable()
      .openapi({ description: 'Most-chosen desire item, null before any game' }),
    current: z
      .object({
        phase: z.string(),
        gameId: z.string().nullable(),
        round: z.number(),
        monsterName: z.string(),
        need: z.number(),
        money: z.number(),
      })
      .nullable()
      .openapi({ description: 'The game on stage now, null when the room is not running' }),
  })
  .openapi('AdminStats')

adminRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/stats',
    tags: ['Admin'],
    summary: 'Overview numbers for the Back Office home page',
    security,
    responses: {
      200: { description: 'Stats', content: { 'application/json': { schema: Stats } } },
      401: errorResponse('Not logged in'),
    },
  }),
  async (c) => {
    const st = (await stageRoom())?.state
    const live = {
      votersNow: st?.viewers.voters ?? 0,
      tvNow: st?.viewers.tv ?? 0,
      current: st
        ? {
            phase: st.phase,
            gameId: st.gameId ?? null,
            round: st.round,
            monsterName: st.player.monsterName,
            need: st.player.need,
            money: st.player.money,
          }
        : null,
    }
    if (!db) {
      const zero = { players: 0, finished: 0, wins: 0, special: 0, losses: 0, totalVoters: 0 }
      return c.json({ ...zero, topItem: null, ...live }, 200)
    }
    const played = eq(games.aborted, false)
    const byResult = await db
      .select({ result: games.result, n: count() })
      .from(games)
      .where(played)
      .groupBy(games.result)
    const n = (r: string | null) => byResult.find((x) => x.result === r)?.n ?? 0
    const [voterCount] = await db.select({ n: countDistinct(voters.name) }).from(voters)
    const [top] = await db
      .select({ id: desireItems.id, name: desireItems.name, count: count() })
      .from(games)
      .innerJoin(desireItems, eq(games.desireItemId, desireItems.id))
      .where(played)
      .groupBy(desireItems.id, desireItems.name)
      .orderBy(desc(count()), desireItems.id)
      .limit(1)
    const players = byResult.reduce((sum, x) => sum + x.n, 0)
    const wins = n('win') + n('special')
    return c.json(
      {
        players,
        finished: wins + n('lose'),
        wins,
        special: n('special'),
        losses: n('lose'),
        totalVoters: voterCount?.n ?? 0,
        topItem: top ?? null,
        ...live,
      },
      200,
    )
  },
)
