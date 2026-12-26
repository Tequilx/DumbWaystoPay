// pnpm --filter @dwtp/server db:seed
// Loads packages/shared/data/*.json into the database. Safe to run again: rows are
// upserted by id, so it also overwrites Back Office edits to those rows.
import { readFileSync } from 'node:fs'
import { getTableColumns, inArray, sql, type SQL } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { ContentBundle, contentProblems } from '@dwtp/shared/content'
import { db } from './client.ts'
import {
  cosmeticPositions,
  cosmetics,
  desireItems,
  events,
  monsters,
  rewardItems,
  settings,
} from './schema.ts'

const read = (name: string): unknown =>
  JSON.parse(
    readFileSync(new URL(`../../../../packages/shared/data/${name}.json`, import.meta.url), 'utf8'),
  )

const content = ContentBundle.parse({
  settings: read('settings'),
  monsters: read('monsters'),
  desireItems: read('desire-items'),
  cosmetics: read('cosmetics'),
  events: read('events'),
  rewardItems: read('reward-items'),
})
const problems = contentProblems(content)
if (problems.length) {
  console.error('[seed] content JSON has problems:\n' + problems.join('\n'))
  process.exit(1)
}
if (!db) {
  console.error('[seed] DATABASE_URL is empty in apps/server/.env')
  process.exit(1)
}

/** ON CONFLICT DO UPDATE: take the incoming value for every column except these. */
function takeIncoming(table: PgTable, keep: string[] = ['id', 'createdAt', 'deletedAt']) {
  const set: Record<string, SQL> = {}
  for (const [key, column] of Object.entries(getTableColumns(table))) {
    if (!keep.includes(key)) set[key] = sql`excluded.${sql.identifier(column.name)}`
  }
  return set
}

await db.transaction(async (tx) => {
  await tx
    .insert(settings)
    .values({ id: 1, ...content.settings })
    .onConflictDoUpdate({ target: settings.id, set: takeIncoming(settings) })

  await tx
    .insert(monsters)
    .values(content.monsters)
    .onConflictDoUpdate({ target: monsters.id, set: takeIncoming(monsters) })
  await tx
    .insert(desireItems)
    .values(content.desireItems)
    .onConflictDoUpdate({ target: desireItems.id, set: takeIncoming(desireItems) })
  await tx
    .insert(cosmetics)
    .values(content.cosmetics.map(({ positions: _positions, ...c }) => c))
    .onConflictDoUpdate({ target: cosmetics.id, set: takeIncoming(cosmetics) })
  await tx
    .insert(events)
    .values(content.events)
    .onConflictDoUpdate({ target: events.id, set: takeIncoming(events) })
  await tx
    .insert(rewardItems)
    .values(content.rewardItems)
    .onConflictDoUpdate({ target: rewardItems.id, set: takeIncoming(rewardItems) })

  // Positions: replace those of the cosmetics in the JSON.
  const cosmeticIds = content.cosmetics.map((c) => c.id)
  await tx.delete(cosmeticPositions).where(inArray(cosmeticPositions.cosmeticId, cosmeticIds))
  const positions = content.cosmetics.flatMap((c) =>
    c.positions.map((p) => ({ cosmeticId: c.id, ...p })),
  )
  if (positions.length) await tx.insert(cosmeticPositions).values(positions)

  // Explicit ids were inserted: move each id sequence past the highest id.
  for (const t of ['monsters', 'desire_items', 'cosmetics', 'events', 'reward_items']) {
    await tx.execute(
      sql.raw(
        `select setval(pg_get_serial_sequence('${t}', 'id'), coalesce((select max(id) from ${t}), 1))`,
      ),
    )
  }
})

console.log(
  `[seed] done: ${content.monsters.length} monsters, ${content.desireItems.length} items, ` +
    `${content.cosmetics.length} cosmetics, ${content.events.length} events, ` +
    `${content.rewardItems.length} reward items`,
)
process.exit(0)
