// Database schema (Drizzle + Supabase Postgres). See AGENTS.md section 8.
// After editing: pnpm --filter @dwtp/server db:generate, then db:migrate.
import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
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

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const deletedAt = () => timestamp('deleted_at', { withTimezone: true })

/** Single row (id = 1). */
export const settings = pgTable('settings', {
  id: integer('id').primaryKey().default(1),
  startMoney: integer('start_money').notNull().default(8000),
  decisionSeconds: integer('decision_seconds').notNull().default(20),
  callSeconds: integer('call_seconds').notNull().default(30),
  voteLimit: integer('vote_limit').notNull().default(30),
  defaultNeedStep: integer('default_need_step').notNull().default(10),
  bgmVolume: real('bgm_volume').notNull().default(0.6),
  sfxVolume: real('sfx_volume').notNull().default(0.8),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const monsters = pgTable('monsters', {
  id: uuid('id').primaryKey().defaultRandom(),
  species: text('species').notNull(),
  originInfo: text('origin_info').notNull().default(''),
  history: text('history').notNull().default(''),
  baseNeed: integer('base_need').notNull().default(50),
  form1Url: text('form1_url'),
  form2Url: text('form2_url'),
  form3Url: text('form3_url'),
  form4Url: text('form4_url'),
  eggUrl: text('egg_url'),
  createdAt: createdAt(),
  deletedAt: deletedAt(),
})

/** The 4 things the player can want: Rike shoes, Hermes bag, iZone phone, LOREX watch. */
export const desireItems = pgTable('desire_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  imageUrl: text('image_url'),
  monsterId: uuid('monster_id')
    .notNull()
    .references(() => monsters.id),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
  deletedAt: deletedAt(),
})

export const cosmetics = pgTable('cosmetics', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  category: cosmeticCategory('category').notNull(),
  imageUrl: text('image_url'),
  createdAt: createdAt(),
  deletedAt: deletedAt(),
})

export const events = pgTable('events', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  kind: eventKind('kind').notNull(),
  category: eventCategory('category').notNull(),
  /** Signed baht amount applied on accept. */
  effectMoney: integer('effect_money').notNull().default(0),
  /** Need step for this event; null = settings.defaultNeedStep. */
  effectNeed: integer('effect_need'),
  /** Required for scam events (validated in the admin API). */
  dropCosmeticId: uuid('drop_cosmetic_id').references(() => cosmetics.id),
  callerName: text('caller_name'),
  callerNumber: text('caller_number'),
  audioUrl: text('audio_url'),
  createdAt: createdAt(),
  deletedAt: deletedAt(),
})

export const kiosks = pgTable('kiosks', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  /** sha256 of the kiosk token; the token itself is never stored. */
  tokenHash: text('token_hash').notNull().unique(),
  createdAt: createdAt(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
})

export const games = pgTable('games', {
  id: uuid('id').primaryKey().defaultRandom(),
  kioskId: uuid('kiosk_id').references(() => kiosks.id),
  desireItemId: uuid('desire_item_id').references(() => desireItems.id),
  monsterId: uuid('monster_id').references(() => monsters.id),
  monsterName: text('monster_name'),
  roundTypes: jsonb('round_types').$type<RoundType[]>().notNull(),
  money: integer('money').notNull(),
  need: integer('need').notNull(),
  form: integer('form').notNull(),
  cosmeticIds: jsonb('cosmetic_ids').$type<string[]>().notNull().default([]),
  result: endingResult('result'),
  /** Hard-to-guess token for /card/:token. */
  cardToken: text('card_token').unique(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp('ended_at', { withTimezone: true }),
  /** Set when staff reset the game or it timed out. */
  aborted: boolean('aborted').notNull().default(false),
})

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
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id),
    source: eventSource('source').notNull(),
    decision: decision('decision'),
    byTimeout: boolean('by_timeout').notNull().default(false),
    balanceAfter: integer('balance_after'),
    needAfter: integer('need_after'),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
  },
  (t) => [unique().on(t.gameId, t.round, t.index)],
)

export const voters = pgTable('voters', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** null = joined between games, waiting for the next one. */
  gameId: uuid('game_id').references(() => games.id),
  name: text('name').notNull(),
  joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
})

export const votes = pgTable(
  'votes',
  {
    voterId: uuid('voter_id')
      .notNull()
      .references(() => voters.id),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id),
    round: integer('round').notNull(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.voterId, t.gameId, t.round, t.eventId] })],
)

export const rewardItems = pgTable('reward_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  imageUrl: text('image_url'),
  /** Relative drop weight. */
  weight: integer('weight').notNull().default(1),
  createdAt: createdAt(),
  deletedAt: deletedAt(),
})

export const voterRewards = pgTable(
  'voter_rewards',
  {
    voterId: uuid('voter_id')
      .notNull()
      .references(() => voters.id),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id),
    rewardItemId: uuid('reward_item_id')
      .notNull()
      .references(() => rewardItems.id),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.voterId, t.gameId] })],
)

export const admins = pgTable('admins', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdAt(),
})
