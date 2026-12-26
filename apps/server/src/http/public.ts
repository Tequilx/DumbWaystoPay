// Public REST API (no login). Only data that does not give away game answers.
// Rate limited to 60 requests per minute per IP. Documented at /docs/api.
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { asc, isNull, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { desireItems, monsters } from '../db/schema.ts'
import { rateLimit } from './rateLimit.ts'

export const publicRoutes = new OpenAPIHono()

const ErrorBody = z.object({ error: z.string() }).openapi('Error')
const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: ErrorBody } },
})

// ---------------------------------------------------------------------------

const Health = z
  .object({
    ok: z.boolean(),
    db: z.enum(['ok', 'off', 'error']).openapi({
      description: 'ok = database reachable, off = DATABASE_URL not set, error = unreachable',
    }),
  })
  .openapi('Health')

publicRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/health',
    tags: ['Public'],
    summary: 'Server and database status',
    responses: {
      200: { description: 'Server is up', content: { 'application/json': { schema: Health } } },
      503: {
        description: 'Database unreachable',
        content: { 'application/json': { schema: Health } },
      },
    },
  }),
  async (c) => {
    if (!db) return c.json({ ok: true, db: 'off' as const }, 200)
    try {
      await db.execute(sql`select 1`)
      return c.json({ ok: true, db: 'ok' as const }, 200)
    } catch (err) {
      console.error('[health] database check failed:', err)
      return c.json({ ok: false, db: 'error' as const }, 503)
    }
  },
)

publicRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/time',
    tags: ['Public'],
    summary: 'Server clock (ms since epoch), used to sync countdowns',
    responses: {
      200: {
        description: 'Server time',
        content: { 'application/json': { schema: z.object({ now: z.number() }) } },
      },
    },
  }),
  (c) => c.json({ now: Date.now() }, 200),
)

// ---------------------------------------------------------------------------

const Monster = z
  .object({
    id: z.number().int().openapi({ example: 1 }),
    species: z.string().openapi({ example: 'ไรกี้ (Rikey)' }),
    originInfo: z.string(),
    history: z.string(),
    baseNeed: z.number().int().openapi({ example: 50 }),
    desireItem: z.string().nullable().openapi({ example: 'รองเท้า Rike' }),
    form1Url: z.string().nullable(),
    form2Url: z.string().nullable(),
    form3Url: z.string().nullable(),
    form4Url: z.string().nullable(),
    eggUrl: z.string().nullable(),
  })
  .openapi('Monster')

publicRoutes.use('/monsters', rateLimit(60))
publicRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/monsters',
    tags: ['Public'],
    summary: 'List all monsters and the item that hatches each one',
    description: 'Public. Limited to 60 requests per minute per IP.',
    responses: {
      200: {
        description: 'Monster list',
        content: {
          'application/json': {
            schema: z.object({ data: z.array(Monster), total: z.number().int() }),
          },
        },
      },
      429: errorResponse('Too many requests'),
      503: errorResponse('Database is off'),
    },
  }),
  async (c) => {
    if (!db) return c.json({ error: 'database is off' }, 503)
    const data = await db
      .select({
        id: monsters.id,
        species: monsters.species,
        originInfo: monsters.originInfo,
        history: monsters.history,
        baseNeed: monsters.baseNeed,
        desireItem: desireItems.name,
        form1Url: monsters.form1Url,
        form2Url: monsters.form2Url,
        form3Url: monsters.form3Url,
        form4Url: monsters.form4Url,
        eggUrl: monsters.eggUrl,
      })
      .from(monsters)
      .leftJoin(
        desireItems,
        sql`${desireItems.monsterId} = ${monsters.id} and ${desireItems.deletedAt} is null`,
      )
      .where(isNull(monsters.deletedAt))
      .orderBy(asc(monsters.id))
    return c.json({ data, total: data.length }, 200)
  },
)
