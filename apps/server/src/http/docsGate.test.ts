// /docs/api and /api/openapi.json are open only to a logged-in account with role admin.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sign } from 'hono/jwt'
import { env } from '../env.ts'
import { api, docsApp } from './app.ts'
import { SESSION_COOKIE } from './session.ts'

const exp = () => Math.floor(Date.now() / 1000) + 3600
const cookie = async (payload: Record<string, unknown>) =>
  `${SESSION_COOKIE}=${await sign({ sub: 'id-1', email: 'a@x.com', exp: exp(), ...payload }, env.SESSION_SECRET)}`

test('docs page without login redirects to /login', async () => {
  const res = await docsApp.request('/docs/api')
  assert.equal(res.status, 302)
  assert.equal(res.headers.get('location'), '/login?next=/docs/api')
})

test('docs page for staff is 403', async () => {
  const res = await docsApp.request('/docs/api', {
    headers: { cookie: await cookie({ role: 'staff' }) },
  })
  assert.equal(res.status, 403)
})

test('docs page for admin is served', async () => {
  const res = await docsApp.request('/docs/api', {
    headers: { cookie: await cookie({ role: 'admin' }) },
  })
  assert.equal(res.status, 200)
  assert.match(await res.text(), /swagger-ui/)
})

test('an old cookie without a role counts as logged out', async () => {
  const res = await docsApp.request('/docs/api', { headers: { cookie: await cookie({}) } })
  assert.equal(res.status, 302)
})

test('openapi.json needs an admin', async () => {
  assert.equal((await api.request('/api/openapi.json')).status, 401)
  const staff = await api.request('/api/openapi.json', {
    headers: { cookie: await cookie({ role: 'staff' }) },
  })
  assert.equal(staff.status, 403)
  const admin = await api.request('/api/openapi.json', {
    headers: { cookie: await cookie({ role: 'admin' }) },
  })
  assert.equal(admin.status, 200)
})
