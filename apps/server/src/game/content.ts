// What one game needs from the content tables, loaded once when the game starts.
// Reads the database; falls back to packages/shared/data/*.json when there is no database
// or it cannot be read, so the room keeps working.
import { readFileSync } from 'node:fs'
import { and, eq, isNull } from 'drizzle-orm'
import type { EventKind, RoundType } from '@dwtp/shared'
import { db } from '../db/client.ts'
import { desireItems, events, monsters, rewardItems, settings } from '../db/schema.ts'

export interface GameEvent {
  id: number
  title: string
  kind: EventKind
  category: RoundType
  effectMoney: number
  effectNeed: number | null
  dropCosmeticId: number | null
  callerName: string | null
  audioUrl: string | null
}

export interface GameContent {
  settings: {
    startMoney: number
    decisionSeconds: number
    callSeconds: number
    defaultNeedStep: number
  }
  items: { id: number; monsterId: number }[]
  monsters: { id: number; baseNeed: number }[]
  /** Published, not deleted. */
  events: GameEvent[]
  rewards: { id: number; name: string; imageUrl: string | null; rate: number }[]
}

const readJson = (name: string): unknown =>
  JSON.parse(
    readFileSync(new URL(`../../../../packages/shared/data/${name}.json`, import.meta.url), 'utf8'),
  )

type JsonEvent = GameEvent & { published?: boolean }
type Row = Record<string, unknown>

export function contentFromJson(): GameContent {
  const s = readJson('settings') as GameContent['settings']
  return {
    settings: {
      startMoney: s.startMoney,
      decisionSeconds: s.decisionSeconds,
      callSeconds: s.callSeconds,
      defaultNeedStep: s.defaultNeedStep,
    },
    items: (readJson('desire-items') as Row[]).map((r) => ({
      id: r.id as number,
      monsterId: r.monsterId as number,
    })),
    monsters: (readJson('monsters') as Row[]).map((r) => ({
      id: r.id as number,
      baseNeed: (r.baseNeed as number | undefined) ?? 50,
    })),
    events: (readJson('events') as JsonEvent[])
      .filter((e) => e.published !== false)
      .map(({ published: _p, ...e }) => ({
        id: e.id,
        title: e.title,
        kind: e.kind,
        category: e.category,
        effectMoney: e.effectMoney ?? 0,
        effectNeed: e.effectNeed ?? null,
        dropCosmeticId: e.dropCosmeticId ?? null,
        callerName: e.callerName ?? null,
        audioUrl: e.audioUrl ?? null,
      })),
    rewards: (readJson('reward-items') as Row[]).map((r) => ({
      id: r.id as number,
      name: r.name as string,
      imageUrl: (r.imageUrl as string | null) ?? null,
      rate: (r.rate as number | undefined) ?? 1,
    })),
  }
}

export async function contentFromDb(): Promise<GameContent> {
  if (!db) throw new Error('no database')
  const [s] = await db.select().from(settings).where(eq(settings.id, 1))
  const fallback = contentFromJson().settings
  return {
    settings: s
      ? {
          startMoney: s.startMoney,
          decisionSeconds: s.decisionSeconds,
          callSeconds: s.callSeconds,
          defaultNeedStep: s.defaultNeedStep,
        }
      : fallback,
    items: await db
      .select({ id: desireItems.id, monsterId: desireItems.monsterId })
      .from(desireItems)
      .where(isNull(desireItems.deletedAt)),
    monsters: await db
      .select({ id: monsters.id, baseNeed: monsters.baseNeed })
      .from(monsters)
      .where(isNull(monsters.deletedAt)),
    events: await db
      .select({
        id: events.id,
        title: events.title,
        kind: events.kind,
        category: events.category,
        effectMoney: events.effectMoney,
        effectNeed: events.effectNeed,
        dropCosmeticId: events.dropCosmeticId,
        callerName: events.callerName,
        audioUrl: events.audioUrl,
      })
      .from(events)
      .where(and(eq(events.published, true), isNull(events.deletedAt))),
    rewards: await db
      .select({
        id: rewardItems.id,
        name: rewardItems.name,
        imageUrl: rewardItems.imageUrl,
        rate: rewardItems.rate,
      })
      .from(rewardItems)
      .where(isNull(rewardItems.deletedAt)),
  }
}

/** Database first; JSON when there is no database or reading it fails. */
export async function loadContent(): Promise<GameContent> {
  if (!db) return contentFromJson()
  try {
    return await contentFromDb()
  } catch (err) {
    console.error('[game] could not read content from the database, using JSON:', err)
    return contentFromJson()
  }
}
