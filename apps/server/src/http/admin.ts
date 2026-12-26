// Back Office API: /api/admin/*. Everything except /login needs a logged-in staff member.
// TODO(Kaiwhan): CRUD for events, monsters, cosmetics, items, reward-items, settings,
// games, stats, and POST /upload to Supabase Storage.
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { matchMaker } from '@colyseus/core'
import { and, count, desc, eq, ilike, isNull } from 'drizzle-orm'
import { verifyPassword } from '../auth/password.ts'
import { db } from '../db/client.ts'
import { admins, events } from '../db/schema.ts'
import { STAGE_ROOM, type StageRoom } from '../rooms/StageRoom.ts'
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
  if (c.req.path.endsWith('/admin/login')) return next()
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
      401: errorResponse('Not logged in'),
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
    updatedAt: z.string(),
  })
  .openapi('AdminEvent')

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
    const { search, page, kind, category } = c.req.valid('query')
    const escaped = search?.replace(/[\\%_]/g, (ch) => '\\' + ch)
    const where = and(
      isNull(events.deletedAt),
      escaped ? ilike(events.title, `%${escaped}%`) : undefined,
      kind ? eq(events.kind, kind) : undefined,
      category ? eq(events.category, category) : undefined,
    )
    const [rows, totals] = await Promise.all([
      db
        .select({
          id: events.id,
          title: events.title,
          kind: events.kind,
          category: events.category,
          effectMoney: events.effectMoney,
          effectNeed: events.effectNeed,
          dropCosmeticId: events.dropCosmeticId,
          callerName: events.callerName,
          updatedAt: events.updatedAt,
        })
        .from(events)
        .where(where)
        .orderBy(desc(events.id))
        .limit(PER_PAGE)
        .offset((page - 1) * PER_PAGE),
      db.select({ value: count() }).from(events).where(where),
    ])
    const data = rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }))
    return c.json({ data, total: totals[0]?.value ?? 0, page, perPage: PER_PAGE }, 200)
  },
)

// --- game control ------------------------------------------------------------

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
