// Names, images and positions the iPad and TV draw with (GET /api/game-art). Never add events
// here: which event drops which cosmetic would give the answers away.
// Reads the database; falls back to packages/shared/data/*.json like content.ts.
import { readFileSync } from 'node:fs'
import { asc, isNull } from 'drizzle-orm'
import type { z } from 'zod'
import { CosmeticContent, DesireItemContent, MonsterContent } from '@dwtp/shared/content'
import { db } from '../db/client.ts'
import { cosmeticPositions, cosmetics, desireItems, monsters } from '../db/schema.ts'

type Monster = Pick<
  z.infer<typeof MonsterContent>,
  | 'id'
  | 'species'
  | 'history'
  | 'baseNeed'
  | 'form1Url'
  | 'form2Url'
  | 'form3Url'
  | 'form4Url'
  | 'eggUrl'
>

const toMonster = (m: Monster) => ({
  id: m.id,
  species: m.species,
  history: m.history,
  baseNeed: m.baseNeed,
  formUrls: [m.form1Url, m.form2Url, m.form3Url, m.form4Url],
  eggUrl: m.eggUrl,
})
const toItem = (i: { id: number; name: string; imageUrl: string | null; monsterId: number }) => ({
  id: i.id,
  name: i.name,
  imageUrl: i.imageUrl,
  monsterId: i.monsterId,
})

const readJson = (name: string): unknown =>
  JSON.parse(
    readFileSync(new URL(`../../../../packages/shared/data/${name}.json`, import.meta.url), 'utf8'),
  )

export function artFromJson() {
  return {
    items: DesireItemContent.array()
      .parse(readJson('desire-items'))
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(toItem),
    monsters: MonsterContent.array().parse(readJson('monsters')).map(toMonster),
    cosmetics: CosmeticContent.array().parse(readJson('cosmetics')),
  }
}
export type GameArt = ReturnType<typeof artFromJson>

async function artFromDb(database: NonNullable<typeof db>): Promise<GameArt> {
  const [itemRows, monsterRows, cosmeticRows, positionRows] = await Promise.all([
    database
      .select()
      .from(desireItems)
      .where(isNull(desireItems.deletedAt))
      .orderBy(asc(desireItems.sortOrder)),
    database.select().from(monsters).where(isNull(monsters.deletedAt)).orderBy(asc(monsters.id)),
    database.select().from(cosmetics).where(isNull(cosmetics.deletedAt)),
    database.select().from(cosmeticPositions),
  ])
  return {
    items: itemRows.map(toItem),
    monsters: monsterRows.map(toMonster),
    cosmetics: cosmeticRows.map((c) => ({
      id: c.id,
      name: c.name,
      category: c.category,
      imageUrl: c.imageUrl,
      positions: positionRows
        .filter((p) => p.cosmeticId === c.id)
        .map(({ monsterId, form, x, y, scale, rotation }) => ({
          monsterId,
          form,
          x,
          y,
          scale,
          rotation,
        })),
    })),
  }
}

/** Database first; JSON when there is no database or reading it fails. */
export async function loadGameArt(): Promise<GameArt> {
  if (!db) return artFromJson()
  try {
    return await artFromDb(db)
  } catch (err) {
    console.error('[art] could not read art from the database, using JSON:', err)
    return artFromJson()
  }
}
