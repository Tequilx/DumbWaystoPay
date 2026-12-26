// Question bank CRUD + public list. Needs a seeded database with admin a@x.com / password1:
//   DATABASE_URL=... pnpm db:migrate && pnpm db:seed && pnpm admin:create a@x.com password1
// Skipped when DATABASE_URL is empty.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { closeDb } from '../db/client.ts'
import { env } from '../env.ts'
import { api } from './app.ts'

const skip = !env.DATABASE_URL && 'DATABASE_URL is empty'
let cookie = ''

const call = (path: string, init: RequestInit = {}) =>
  api.request(path, {
    ...init,
    headers: { cookie, 'content-type': 'application/json', ...init.headers },
  })

const scam = {
  title: 'ทดสอบ CRUD โอนเงินด่วน',
  kind: 'scam',
  category: 'message',
  effectMoney: -1000,
  dropCosmeticId: 1,
}

before(async () => {
  if (skip) return
  const res = await api.request('/api/admin/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'a@x.com', password: 'password1' }),
  })
  assert.equal(res.status, 200)
  // The first Set-Cookie clears the old /api cookie; take the one with a value.
  cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0]!)
    .find((c) => !c.endsWith('='))!
})

after(closeDb)

test('create, edit, delete a question', { skip }, async () => {
  const created = await call('/api/admin/events', { method: 'POST', body: JSON.stringify(scam) })
  assert.equal(created.status, 201)
  const { id } = (await created.json()) as { id: number }

  const list = await call(`/api/admin/events?search=${encodeURIComponent('ทดสอบ CRUD')}`)
  const body = (await list.json()) as { data: { id: number; published: boolean }[] }
  assert.deepEqual(
    body.data.map((e) => e.id),
    [id],
  )
  assert.equal(body.data[0]!.published, true)

  const edited = await call(`/api/admin/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ ...scam, title: 'ทดสอบ CRUD แก้แล้ว' }),
  })
  assert.equal(edited.status, 200)
  assert.equal(((await edited.json()) as { title: string }).title, 'ทดสอบ CRUD แก้แล้ว')

  // scam -> good without clearing the cosmetic is a 400, not a database error
  const bad = await call(`/api/admin/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ ...scam, kind: 'good' }),
  })
  assert.equal(bad.status, 400)

  assert.equal((await call(`/api/admin/events/${id}`, { method: 'DELETE' })).status, 200)
  const after = (await (
    await call(`/api/admin/events?search=${encodeURIComponent('ทดสอบ CRUD')}`)
  ).json()) as {
    total: number
  }
  assert.equal(after.total, 0)
  const again = await call(`/api/admin/events/${id}`, { method: 'PUT', body: JSON.stringify(scam) })
  assert.equal(again.status, 404)
  assert.equal((await call(`/api/admin/events/${id}`, { method: 'DELETE' })).status, 404)
})

test('unknown cosmetic is a 400', { skip }, async () => {
  const res = await call('/api/admin/events', {
    method: 'POST',
    body: JSON.stringify({ ...scam, dropCosmeticId: 99999 }),
  })
  assert.equal(res.status, 400)
})

test('public list shows published questions only, without answers', { skip }, async () => {
  const draft = await call('/api/admin/events', {
    method: 'POST',
    body: JSON.stringify({ ...scam, title: 'ทดสอบ ร่างยังไม่เผยแพร่', published: false }),
  })
  const { id } = (await draft.json()) as { id: number }
  try {
    const res = await api.request(`/api/events?search=${encodeURIComponent('ร่างยังไม่เผยแพร่')}`)
    assert.equal(res.status, 200)
    assert.equal(((await res.json()) as { total: number }).total, 0)

    const all = (await (await api.request('/api/events')).json()) as {
      data: Record<string, unknown>[]
      perPage: number
    }
    assert.equal(all.perPage, 10)
    assert.deepEqual(Object.keys(all.data[0]!).sort(), ['category', 'id', 'title'])

    // '_' must match a literal underscore, not any character
    const pct = (await (await api.request('/api/events?search=_')).json()) as { total: number }
    assert.equal(pct.total, 0)
  } finally {
    await call(`/api/admin/events/${id}`, { method: 'DELETE' })
  }
})

test('cosmetics list for the form', { skip }, async () => {
  const res = await call('/api/admin/cosmetics')
  assert.equal(res.status, 200)
  const body = (await res.json()) as { data: { id: number; name: string }[] }
  assert.ok(body.data.length >= 12)
})
