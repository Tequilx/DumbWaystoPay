// PgRecorder against a migrated + seeded database. Skipped when DATABASE_URL is empty.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, test } from 'node:test'
import { eq } from 'drizzle-orm'
import { closeDb, db } from '../db/client.ts'
import { gameEvents, games, voters, votes } from '../db/schema.ts'
import { env } from '../env.ts'
import { contentFromDb } from './content.ts'
import { PgRecorder } from './recorder.ts'

const skip = !env.DATABASE_URL && 'DATABASE_URL is empty'
after(async () => {
  if (!skip) await closeDb()
})

test('PgRecorder writes a whole game', { skip }, async () => {
  const content = await contentFromDb()
  const r = new PgRecorder()
  const id = randomUUID()
  const snap = { money: 8000, need: 50, form: 2, cosmeticIds: [] as number[] }
  const item = content.items[0]!
  const [scam, other] = content.events.filter((e) => e.kind === 'scam')
  await r.createGame({ id, roundTypes: ['message', 'call', 'message', 'call', 'message'], ...snap })
  await r.setMonster(id, { desireItemId: item.id, monsterId: item.monsterId, ...snap })
  await r.setName(id, 'ทดสอบ')
  const voterId = randomUUID()
  await r.saveVoter({ id: voterId, gameId: null, name: 'โหวต' })
  await r.attachVoter(voterId, id)
  await r.saveVotes({ voterId, gameId: id, round: 2, eventIds: [scam!.id, other!.id] })
  const after = { money: 7000, need: 60, form: 2, cosmeticIds: [1] }
  await r.saveDecision(
    {
      gameId: id,
      round: 1,
      index: 0,
      eventId: scam!.id,
      source: 'random',
      decision: 'accept',
      byTimeout: false,
      balanceAfter: 7000,
      needAfter: 60,
    },
    after,
  )
  await r.finishGame(id, { result: 'lose', cardToken: randomUUID(), ...after })
  const reward = content.rewards[0]
  if (reward) {
    assert.equal(await r.saveReward({ voterId, gameId: id, rewardItemId: reward.id }), reward.id)
    const second = content.rewards[1] ?? reward
    // the first draw is kept
    assert.equal(await r.saveReward({ voterId, gameId: id, rewardItemId: second.id }), reward.id)
  }

  const [g] = await db!.select().from(games).where(eq(games.id, id))
  assert.equal(g!.monsterName, 'ทดสอบ')
  assert.equal(g!.money, 7000)
  assert.equal(g!.result, 'lose')
  assert.deepEqual(g!.cosmeticIds, [1])
  const [v] = await db!.select().from(voters).where(eq(voters.id, voterId))
  assert.equal(v!.gameId, id)
  assert.equal((await db!.select().from(votes).where(eq(votes.gameId, id))).length, 2)
  assert.equal((await db!.select().from(gameEvents).where(eq(gameEvents.gameId, id))).length, 1)
})
