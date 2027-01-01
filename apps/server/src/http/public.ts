// Public REST API (no login). Only data that does not give away game answers.
// Rate limited to 60 requests per minute per IP. Documented at /docs/api.
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { and, asc, count, desc, eq, ilike, inArray, isNull, sql } from 'drizzle-orm'
import { COSMETIC_CATEGORIES } from '@dwtp/shared'
import { db } from '../db/client.ts'
import { cosmeticPositions, cosmetics, desireItems, events, games, monsters } from '../db/schema.ts'
import { loadGameArt } from '../game/art.ts'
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

// --- published questions ---------------------------------------------------------
// Title and category only: kind (scam/good) and effects would give the answers away.

const PublicEvent = z
  .object({ id: z.number().int(), title: z.string(), category: z.enum(['message', 'call']) })
  .openapi('PublicEvent')
const PER_PAGE = 10

publicRoutes.use('/events', rateLimit(60))
publicRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/events',
    tags: ['Public'],
    summary: 'Published questions (no answers), 10 per page',
    description: 'Public. Limited to 60 requests per minute per IP.',
    request: {
      query: z.object({
        search: z.string().trim().optional().openapi({ example: 'ลงทุน' }),
        page: z.coerce.number().int().min(1).default(1),
      }),
    },
    responses: {
      200: {
        description: 'One page of published questions',
        content: {
          'application/json': {
            schema: z.object({
              data: z.array(PublicEvent),
              total: z.number().int(),
              page: z.number().int(),
              perPage: z.number().int(),
            }),
          },
        },
      },
      429: errorResponse('Too many requests'),
      503: errorResponse('Database is off'),
    },
  }),
  async (c) => {
    if (!db) return c.json({ error: 'database is off' }, 503)
    const { search, page } = c.req.valid('query')
    const escaped = search?.replace(/[\\%_]/g, (ch) => '\\' + ch)
    const where = and(
      isNull(events.deletedAt),
      eq(events.published, true),
      escaped ? ilike(events.title, `%${escaped}%`) : undefined,
    )
    const [data, totals] = await Promise.all([
      db
        .select({ id: events.id, title: events.title, category: events.category })
        .from(events)
        .where(where)
        .orderBy(desc(events.id))
        .limit(PER_PAGE)
        .offset((page - 1) * PER_PAGE),
      db.select({ value: count() }).from(events).where(where),
    ])
    return c.json({ data, total: totals[0]?.value ?? 0, page, perPage: PER_PAGE }, 200)
  },
)

// --- images for the iPad and TV --------------------------------------------------
// No events here, so nothing says which question drops which cosmetic.

const GameArt = z
  .object({
    items: z.array(
      z.object({
        id: z.number().int(),
        name: z.string(),
        imageUrl: z.string().nullable(),
        monsterId: z.number().int(),
      }),
    ),
    monsters: z.array(
      z.object({
        id: z.number().int(),
        species: z.string(),
        history: z.string(),
        baseNeed: z.number().int(),
        formUrls: z.array(z.string().nullable()).openapi({ description: 'Form 1 to 4' }),
        eggUrl: z.string().nullable(),
      }),
    ),
    cosmetics: z.array(
      z.object({
        id: z.number().int(),
        name: z.string(),
        category: z.enum(COSMETIC_CATEGORIES),
        imageUrl: z.string().nullable(),
        positions: z.array(
          z.object({
            monsterId: z.number().int(),
            form: z.number().int(),
            x: z.number(),
            y: z.number(),
            scale: z.number(),
            rotation: z.number(),
          }),
        ),
      }),
    ),
  })
  .openapi('GameArt')

publicRoutes.use('/game-art', rateLimit(60))
publicRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/game-art',
    tags: ['Public'],
    summary: 'Names, images and positions of items, monsters and cosmetics',
    description: 'Public, no answers. Limited to 60 requests per minute per IP.',
    responses: {
      200: { description: 'Art', content: { 'application/json': { schema: GameArt } } },
      429: errorResponse('Too many requests'),
    },
  }),
  async (c) => c.json(await loadGameArt(), 200),
)

// ---------------------------------------------------------------------------

const Card = z
  .object({
    monsterName: z.string(),
    monsterId: z.number(),
    species: z.string(),
    cardBackText: z.string(),
    form: z.number().int().min(1).max(4),
    imageUrl: z.string().nullable().openapi({ description: 'Monster image for the final form' }),
    need: z.number(),
    money: z.number(),
    result: z.enum(['win', 'lose', 'special']),
    endedAt: z.string().nullable(),
    cosmetics: z
      .array(
        z.object({
          id: z.number(),
          name: z.string(),
          category: z.string(),
          imageUrl: z.string().nullable(),
          position: z
            .object({ x: z.number(), y: z.number(), scale: z.number(), rotation: z.number() })
            .nullable()
            .openapi({ description: 'null = use the category default from packages/shared' }),
        }),
      )
      .openapi({ description: 'Cosmetics worn at the end, in the order they were won' }),
  })
  .openapi('MonsterCard')

publicRoutes.use('/card/*', rateLimit(60))
publicRoutes.openapi(
  createRoute({
    method: 'get',
    path: '/card/{token}',
    tags: ['Public'],
    summary: 'Monster card of a finished game (the QR on the card screen)',
    request: { params: z.object({ token: z.string().min(8).max(64) }) },
    responses: {
      200: { description: 'Card', content: { 'application/json': { schema: Card } } },
      404: errorResponse('No finished game has this token'),
      503: errorResponse('Database is off'),
    },
  }),
  async (c) => {
    if (!db) return c.json({ error: 'database is off' }, 503)
    const { token } = c.req.valid('param')
    const [row] = await db
      .select({ game: games, monster: monsters })
      .from(games)
      .innerJoin(monsters, eq(games.monsterId, monsters.id))
      .where(eq(games.cardToken, token))
    const result = row?.game.result
    if (!row || !result) return c.json({ error: 'card not found' }, 404)
    const { game, monster } = row
    const ids = game.cosmeticIds
    const worn = ids.length
      ? await db
          .select({ c: cosmetics, p: cosmeticPositions })
          .from(cosmetics)
          .leftJoin(
            cosmeticPositions,
            and(
              eq(cosmeticPositions.cosmeticId, cosmetics.id),
              eq(cosmeticPositions.monsterId, monster.id),
              eq(cosmeticPositions.form, game.form),
            ),
          )
          .where(inArray(cosmetics.id, ids))
      : []
    const formUrl = [monster.form1Url, monster.form2Url, monster.form3Url, monster.form4Url][
      game.form - 1
    ]
    return c.json(
      {
        monsterName: game.monsterName ?? '',
        monsterId: monster.id,
        species: monster.species,
        cardBackText: monster.cardBackText,
        form: game.form,
        imageUrl: formUrl ?? null,
        need: game.need,
        money: game.money,
        result,
        endedAt: game.endedAt?.toISOString() ?? null,
        cosmetics: ids.flatMap((id) => {
          const w = worn.find((x) => x.c.id === id)
          if (!w) return []
          const p = w.p
          return [
            {
              id,
              name: w.c.name,
              category: w.c.category,
              imageUrl: w.c.imageUrl,
              position: p ? { x: p.x, y: p.y, scale: p.scale, rotation: p.rotation } : null,
            },
          ]
        }),
      },
      200,
    )
  },
)
