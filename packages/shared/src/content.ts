// Shape of the shared content JSON in packages/shared/data/*.json (game content that
// seeds the database). Server-only data: never import the JSON files into apps/web,
// because events.json reveals which events are scams.
import { z } from 'zod'
import { COSMETIC_CATEGORIES } from './types.ts'

const id = z.number().int().positive()
const url = z.string().nullable().default(null)

export const SettingsContent = z.object({
  startMoney: z.number().int(),
  decisionSeconds: z.number().int().positive(),
  callSeconds: z.number().int().positive(),
  voteLimit: z.number().int().positive(),
  defaultNeedStep: z.number().int().positive(),
  bgmVolume: z.number().min(0).max(1),
  sfxVolume: z.number().min(0).max(1),
})

export const MonsterContent = z.object({
  id,
  species: z.string().min(1),
  originInfo: z.string(),
  history: z.string(),
  baseNeed: z.number().int().min(0).max(100).default(50),
  form1Url: url,
  form2Url: url,
  form3Url: url,
  form4Url: url,
  eggUrl: url,
  cardBackText: z.string().default(''),
})

export const DesireItemContent = z.object({
  id,
  name: z.string().min(1),
  imageUrl: url,
  monsterId: id,
  sortOrder: z.number().int().default(0),
})

export const CosmeticPositionContent = z.object({
  monsterId: id,
  form: z.number().int().min(1).max(4),
  // Centre of the cosmetic as a fraction of the monster frame (0–1 inside it; a pet may float
  // beside it). scale = cosmetic width / monster width. See docs/assets.md.
  x: z.number().min(-1).max(2),
  y: z.number().min(-1).max(2),
  scale: z.number().positive().default(1),
  rotation: z.number().default(0),
})

export const CosmeticContent = z.object({
  id,
  name: z.string().min(1),
  category: z.enum(COSMETIC_CATEGORIES),
  imageUrl: url,
  positions: z.array(CosmeticPositionContent).default([]),
})

const EventFields = z.object({
  title: z.string().trim().min(1),
  kind: z.enum(['scam', 'good']),
  category: z.enum(['message', 'call']),
  effectMoney: z.number().int(),
  effectNeed: z.number().int().positive().nullable().default(null),
  dropCosmeticId: id.nullable().default(null),
  callerName: z.string().nullable().default(null),
  callerImageUrl: url,
  audioUrl: url,
  /** Unpublished events are never drawn into a game. */
  published: z.boolean().default(true),
})

type EventShape = z.infer<typeof EventFields>
const eventRules = <T extends z.ZodType<EventShape>>(schema: T) =>
  schema
    .refine((e) => (e.kind === 'scam') === (e.dropCosmeticId !== null), {
      message: 'scam events need dropCosmeticId; good events must not have one',
      path: ['dropCosmeticId'],
    })
    .refine((e) => e.category === 'call' || !e.callerName, {
      message: 'callerName is only for call events',
      path: ['callerName'],
    })

export const EventContent = eventRules(EventFields.extend({ id }))

/** Body of POST/PUT /api/admin/events: an event without its id. */
export const EventInput = eventRules(EventFields)
export type EventInput = z.infer<typeof EventInput>

export const RewardItemContent = z.object({
  id,
  name: z.string().min(1),
  imageUrl: url,
  rate: z.number().positive().default(1),
})

export const ContentBundle = z.object({
  settings: SettingsContent,
  monsters: z.array(MonsterContent),
  desireItems: z.array(DesireItemContent),
  cosmetics: z.array(CosmeticContent),
  events: z.array(EventContent),
  rewardItems: z.array(RewardItemContent),
})
export type ContentBundle = z.infer<typeof ContentBundle>

/** Cross-file checks Zod cannot express: unique ids and references that exist. */
export function contentProblems(c: ContentBundle): string[] {
  const problems: string[] = []
  const dupes = (name: string, ids: number[]) => {
    const seen = new Set<number>()
    for (const i of ids) {
      if (seen.has(i)) problems.push(`${name}: duplicate id ${i}`)
      seen.add(i)
    }
    return seen
  }
  const monsterIds = dupes(
    'monsters',
    c.monsters.map((m) => m.id),
  )
  dupes(
    'desireItems',
    c.desireItems.map((d) => d.id),
  )
  const cosmeticIds = dupes(
    'cosmetics',
    c.cosmetics.map((x) => x.id),
  )
  dupes(
    'events',
    c.events.map((e) => e.id),
  )
  dupes(
    'rewardItems',
    c.rewardItems.map((r) => r.id),
  )

  for (const d of c.desireItems)
    if (!monsterIds.has(d.monsterId))
      problems.push(`desireItem ${d.id}: unknown monster ${d.monsterId}`)
  for (const x of c.cosmetics)
    for (const p of x.positions)
      if (!monsterIds.has(p.monsterId))
        problems.push(`cosmetic ${x.id}: unknown monster ${p.monsterId}`)
  for (const e of c.events)
    if (e.dropCosmeticId !== null && !cosmeticIds.has(e.dropCosmeticId))
      problems.push(`event ${e.id}: unknown cosmetic ${e.dropCosmeticId}`)
  return problems
}
