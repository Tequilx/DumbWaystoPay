// Database schema (Drizzle + Supabase Postgres). See AGENTS.md section 8 and the
// Backend page of the FigJam board (node 77:694). Column names follow the board.
// After editing: pnpm --filter @dwtp/server db:generate, then db:migrate.
//
// Row Level Security is on for every table with no policies: only the server
// (postgres role, bypasses RLS) can read or write. Supabase Data API sees nothing.
//
// Ids:
// - Content and row ids are auto-increment ints (`int (auto)` on the board). Seeds may
//   insert explicit ids; reset the sequence afterwards.
// - Ids that must never collide, even across resets or a second server, are UUIDs:
//   games (one row per player, new id every game), game_events, voters, kiosks, admins.
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { COSMETIC_CATEGORIES, type RoundType } from '@dwtp/shared'

export const eventKind = pgEnum('event_kind', ['scam', 'good'])
export const eventCategory = pgEnum('event_category', ['message', 'call'])
export const cosmeticCategory = pgEnum('cosmetic_category', COSMETIC_CATEGORIES)
export const decision = pgEnum('decision', ['accept', 'reject'])
export const eventSource = pgEnum('event_source', ['vote', 'random'])
export const endingResult = pgEnum('ending_result', ['win', 'lose', 'special'])
export const adminRole = pgEnum('admin_role', ['admin', 'staff'])

const ts = (name: string) => timestamp(name, { withTimezone: true })
const autoId = () => integer('id').primaryKey().generatedByDefaultAsIdentity()
const createdAt = () => ts('created_at').notNull().defaultNow()
const updatedAt = () =>
  ts('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
const deletedAt = () => ts('deleted_at')

// ---------------------------------------------------------------------------
// Group A: game content (from the shared JSON, editable in Back Office)
// ---------------------------------------------------------------------------

/** Single row (id = 1). */
export const settings = pgTable(
  'settings',
  {
    id: integer('id').primaryKey().default(1),
    startMoney: integer('start_money').notNull().default(8000),
    /** Seconds per message round (design shows 20). */
    decisionSeconds: integer('decision_seconds').notNull().default(20),
    /** Seconds per call, including listening to the audio. */
    callSeconds: integer('call_seconds').notNull().default(30),
    voteLimit: integer('vote_limit').notNull().default(30),
    defaultNeedStep: integer('default_need_step').notNull().default(10),
    bgmVolume: real('bgm_volume').notNull().default(0.6),
    sfxVolume: real('sfx_volume').notNull().default(0.8),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('settings_single_row', sql`${t.id} = 1`),
    check(
      'settings_volume_range',
      sql`${t.bgmVolume} between 0 and 1 and ${t.sfxVolume} between 0 and 1`,
    ),
  ],
).enableRLS()

export const monsters = pgTable(
  'monsters',
  {
    id: autoId(),
    species: text('species').notNull(),
    originInfo: text('origin_info').notNull().default(''),
    history: text('history').notNull().default(''),
    baseNeed: integer('base_need').notNull().default(50),
    form1Url: text('form1_url'),
    form2Url: text('form2_url'),
    form3Url: text('form3_url'),
    form4Url: text('form4_url'),
    eggUrl: text('egg_url'),
    /** Text on the back of the monster card; editable in Back Office. */
    cardBackText: text('card_back_text').notNull().default(''),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [check('monsters_base_need_range', sql`${t.baseNeed} between 0 and 100`)],
).enableRLS()

/** The 4 things the player can want: Rike shoes, Hermes bag, iZone phone, LOREX watch. */
export const desireItems = pgTable('desire_items', {
  id: autoId(),
  name: text('name').notNull(),
  imageUrl: text('image_url'),
  /** The monster egg this item gives (one item = one monster). */
  monsterId: integer('monster_id')
    .notNull()
    .references(() => monsters.id),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}).enableRLS()

export const cosmetics = pgTable('cosmetics', {
  id: autoId(),
  name: text('name').notNull(),
  category: cosmeticCategory('category').notNull(),
  imageUrl: text('image_url'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
}).enableRLS()

/**
 * Where a cosmetic sits on a given monster form. The same piece lands in different
 * places on each monster, so positions are stored per (cosmetic, monster, form).
 * x/y are fractions (0-1) of the monster image so they work at any screen size.
 * No row = fall back to the category default (in packages/shared).
 * Draw order comes from the cosmetic category, not from this table.
 */
export const cosmeticPositions = pgTable(
  'cosmetic_positions',
  {
    id: autoId(),
    cosmeticId: integer('cosmetic_id')
      .notNull()
      .references(() => cosmetics.id),
    monsterId: integer('monster_id')
      .notNull()
      .references(() => monsters.id),
    form: integer('form').notNull(),
    x: real('x').notNull(),
    y: real('y').notNull(),
    scale: real('scale').notNull().default(1),
    /** Degrees, clockwise. */
    rotation: real('rotation').notNull().default(0),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique().on(t.cosmeticId, t.monsterId, t.form),
    check('cosmetic_positions_form_range', sql`${t.form} between 1 and 4`),
    check('cosmetic_positions_scale_positive', sql`${t.scale} > 0`),
  ],
).enableRLS()

export const events = pgTable(
  'events',
  {
    id: autoId(),
    title: text('title').notNull(),
    kind: eventKind('kind').notNull(),
    category: eventCategory('category').notNull(),
    /** Signed baht amount applied on accept: negative = lose money, positive = gain. */
    effectMoney: integer('effect_money').notNull().default(0),
    /** Need step for this event; null = settings.defaultNeedStep. */
    effectNeed: integer('effect_need'),
    /** Required for scam events, empty for good events. */
    dropCosmeticId: integer('drop_cosmetic_id').references(() => cosmetics.id),
    /** Call events only. The caller number is mocked on the frontend, not stored. */
    callerName: text('caller_name'),
    /** Caller photo or logo on the incoming-call screen. */
    callerImageUrl: text('caller_image_url'),
    audioUrl: text('audio_url'),
    /** false = draft: never drawn into a game, hidden from GET /api/events. */
    published: boolean('published').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    /** Soft delete only: played events are referenced by game history. */
    deletedAt: deletedAt(),
  },
  (t) => [
    check(
      'events_drop_cosmetic_by_kind',
      sql`(${t.kind} = 'scam' and ${t.dropCosmeticId} is not null) or (${t.kind} = 'good' and ${t.dropCosmeticId} is null)`,
    ),
  ],
).enableRLS()

export const rewardItems = pgTable(
  'reward_items',
  {
    id: autoId(),
    name: text('name').notNull(),
    imageUrl: text('image_url'),
    /** Relative drop rate: higher = drops more often. */
    rate: real('rate').notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [check('reward_items_rate_positive', sql`${t.rate} > 0`)],
).enableRLS()

// ---------------------------------------------------------------------------
// Group C: system
// ---------------------------------------------------------------------------

export const kiosks = pgTable('kiosks', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  /** sha256 of the kiosk token; the token itself is never stored. */
  tokenHash: text('token_hash').notNull().unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  revokedAt: ts('revoked_at'),
}).enableRLS()

export const admins = pgTable('admins', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  /** admin = everything incl. API docs; staff = Back Office only. */
  role: adminRole('role').notNull().default('admin'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}).enableRLS()

// ---------------------------------------------------------------------------
// Group B: written by the server during play (not in the JSON)
// ---------------------------------------------------------------------------

/** One row per game (= one player). Every new player gets a new id and card token. */
export const games = pgTable(
  'games',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kioskId: uuid('kiosk_id').references(() => kiosks.id),
    desireItemId: integer('desire_item_id').references(() => desireItems.id),
    monsterId: integer('monster_id').references(() => monsters.id),
    monsterName: text('monster_name'),
    roundTypes: jsonb('round_types').$type<RoundType[]>().notNull(),
    money: integer('money').notNull(),
    need: integer('need').notNull(),
    form: integer('form').notNull(),
    cosmeticIds: jsonb('cosmetic_ids').$type<number[]>().notNull().default([]),
    /** null = still playing (or aborted). */
    result: endingResult('result'),
    /** Image of the player's capture screen. */
    captureScreenUrl: text('capture_screen_url'),
    /** Hard-to-guess token for the /card/:token QR. */
    cardToken: text('card_token').unique(),
    /** Staff reset it or nobody played for 180 s; excluded from stats. */
    aborted: boolean('aborted').notNull().default(false),
    startedAt: ts('started_at').notNull().defaultNow(),
    updatedAt: updatedAt(),
    endedAt: ts('ended_at'),
  },
  (t) => [
    check('games_need_range', sql`${t.need} between 0 and 100`),
    check('games_form_range', sql`${t.form} between 1 and 4`),
  ],
).enableRLS()

/** Every event shown to the player and how it was decided. */
export const gameEvents = pgTable(
  'game_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id),
    round: integer('round').notNull(),
    index: integer('index').notNull(),
    eventId: integer('event_id')
      .notNull()
      .references(() => events.id),
    /** random = picked by the system (round 1, good events, or nobody voted). */
    source: eventSource('source').notNull(),
    /** null = not decided yet. */
    decision: decision('decision'),
    byTimeout: boolean('by_timeout').notNull().default(false),
    balanceAfter: integer('balance_after'),
    needAfter: integer('need_after'),
    decidedAt: ts('decided_at'),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique().on(t.gameId, t.round, t.index),
    unique().on(t.gameId, t.eventId),
    check('game_events_round_range', sql`${t.round} between 1 and 5`),
    check('game_events_index_range', sql`${t.index} between 0 and 2`),
  ],
).enableRLS()

export const voters = pgTable('voters', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** null = joined between games, waiting for the next one. */
  gameId: uuid('game_id').references(() => games.id),
  name: text('name').notNull(),
  joinedAt: ts('joined_at').notNull().defaultNow(),
  updatedAt: updatedAt(),
}).enableRLS()

/** One row per option a voter picked (message rounds: 2 rows, call rounds: 1). */
export const votes = pgTable(
  'votes',
  {
    id: autoId(),
    voterId: uuid('voter_id')
      .notNull()
      .references(() => voters.id),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id),
    /** Voters vote one round ahead, so only rounds 2-5. */
    round: integer('round').notNull(),
    eventId: integer('event_id')
      .notNull()
      .references(() => events.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique().on(t.voterId, t.gameId, t.round, t.eventId),
    check('votes_round_range', sql`${t.round} between 2 and 5`),
  ],
).enableRLS()

/** One spin per voter per game. */
export const voterRewards = pgTable(
  'voter_rewards',
  {
    id: autoId(),
    voterId: uuid('voter_id')
      .notNull()
      .references(() => voters.id),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id),
    rewardItemId: integer('reward_item_id')
      .notNull()
      .references(() => rewardItems.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique().on(t.voterId, t.gameId)],
).enableRLS()
