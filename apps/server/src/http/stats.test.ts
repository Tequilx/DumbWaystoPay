// /api/admin/stats and /api/card/:token against a seeded database with admin a@x.com / password1.
// Skipped when DATABASE_URL is empty.
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { after, test } from 'node:test'
import { closeDb } from '../db/client.ts'
import { env } from '../env.ts'
import { contentFromDb } from '../game/content.ts'
import { PgRecorder } from '../game/recorder.ts'
import { api } from './app.ts'

type AdminStats = Record<'players' | 'special' | 'wins' | 'votersNow', number> & {
  topItem: unknown
}
type MonsterCard = {
  monsterName: string
  result: string
  form: number
  cosmetics: { id: number }[]
}

const skip = !env.DATABASE_URL && 'DATABASE_URL is empty'
after(async () => {
  if (!skip) await closeDb()
})

async function login() {
  const res = await api.request('/api/admin/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'a@x.com', password: 'password1' }),
  })
  assert.equal(res.status, 200)
  return res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0]!)
    .find((c) => !c.endsWith('='))!
}

test('stats needs a login', { skip }, async () => {
  assert.equal((await api.request('/api/admin/stats')).status, 401)
})

test('a finished game shows in stats and its card opens by token', { skip }, async () => {
  const cookie = await login()
  const get = async () =>
    (await api.request('/api/admin/stats', { headers: { cookie } })).json() as Promise<AdminStats>
  const before = await get()

  const content = await contentFromDb()
  const item = content.items[0]!
  const rec = new PgRecorder()
  const id = randomUUID()
  const cardToken = randomBytes(16).toString('base64url')
  const snap = { money: 6500, need: 0, form: 1, cosmeticIds: [1] }
  await rec.createGame({
    id,
    roundTypes: ['message', 'call', 'call', 'message', 'message'],
    ...snap,
  })
  await rec.setMonster(id, { desireItemId: item.id, monsterId: item.monsterId, ...snap })
  await rec.setName(id, 'การ์ดทดสอบ')
  await rec.finishGame(id, { result: 'special', cardToken, ...snap })

  const now = await get()
  assert.equal(now.players, before.players + 1)
  assert.equal(now.special, before.special + 1)
  assert.equal(now.wins, before.wins + 1)
  assert.ok(now.topItem)
  assert.equal(typeof now.votersNow, 'number')

  const res = await api.request(`/api/card/${cardToken}`)
  assert.equal(res.status, 200)
  const card = (await res.json()) as MonsterCard
  assert.equal(card.monsterName, 'การ์ดทดสอบ')
  assert.equal(card.result, 'special')
  assert.equal(card.form, 1)
  assert.deepEqual(
    card.cosmetics.map((c: { id: number }) => c.id),
    [1],
  )
  assert.equal((await api.request('/api/card/not-a-real-token')).status, 404)
})
