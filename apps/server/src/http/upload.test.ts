// POST /api/admin/upload: login required, images only, 503 when Storage is not set up.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sign } from 'hono/jwt'
import { env } from '../env.ts'
import { api } from './app.ts'
import { SESSION_COOKIE } from './session.ts'

const cookie = async () =>
  `${SESSION_COOKIE}=${await sign(
    { sub: 'id-1', email: 'a@x.com', role: 'staff', exp: Math.floor(Date.now() / 1000) + 3600 },
    env.SESSION_SECRET,
  )}`

const form = (file: File) => {
  const f = new FormData()
  f.append('file', file)
  return f
}
const png = new File([new Uint8Array(10)], 'cat.png', { type: 'image/png' })

test('upload needs login', async () => {
  const res = await api.request('/api/admin/upload', { method: 'POST', body: form(png) })
  assert.equal(res.status, 401)
})

test('upload rejects non-images', async () => {
  const res = await api.request('/api/admin/upload', {
    method: 'POST',
    headers: { cookie: await cookie() },
    body: form(new File(['x'], 'a.txt', { type: 'text/plain' })),
  })
  assert.equal(res.status, 400)
})

test('upload without Storage settings is 503', async () => {
  env.SUPABASE_URL = ''
  const res = await api.request('/api/admin/upload', {
    method: 'POST',
    headers: { cookie: await cookie() },
    body: form(png),
  })
  assert.equal(res.status, 503)
})

test('a body far over 5 MB is refused before it is read', async () => {
  const big = new File([new Uint8Array(8 * 1024 * 1024)], 'big.png', { type: 'image/png' })
  const res = await api.request('/api/admin/upload', {
    method: 'POST',
    headers: { cookie: await cookie() },
    body: form(big),
  })
  assert.equal(res.status, 413)
})

test('a Storage refusal tells the admin why', async () => {
  env.SUPABASE_URL = 'https://proj.supabase.co'
  env.SUPABASE_SERVICE_ROLE_KEY = 'k'
  const realFetch = globalThis.fetch
  globalThis.fetch = (async () =>
    new Response('{"statusCode":"404","error":"Bucket not found","message":"Bucket not found"}', {
      status: 400,
    })) as unknown as typeof fetch
  try {
    const res = await api.request('/api/admin/upload', {
      method: 'POST',
      headers: { cookie: await cookie() },
      body: form(png),
    })
    assert.equal(res.status, 502)
    assert.match(((await res.json()) as { error: string }).error, /Bucket not found/)
  } finally {
    globalThis.fetch = realFetch
    env.SUPABASE_URL = ''
  }
})
