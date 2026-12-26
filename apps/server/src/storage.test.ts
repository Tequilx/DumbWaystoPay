// Upload to Supabase Storage (fetch is stubbed: no network).
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { env } from './env.ts'
import { checkImage, uploadImage } from './storage.ts'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
  env.SUPABASE_URL = ''
  env.SUPABASE_SERVICE_ROLE_KEY = ''
})

const png = (bytes = 10) => new File([new Uint8Array(bytes)], 'cat.png', { type: 'image/png' })

test('uploads to the bucket with the service key and returns the public URL', async () => {
  env.SUPABASE_URL = 'https://proj.supabase.co'
  env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
  env.SUPABASE_STORAGE_BUCKET = 'assets'
  let seen: { url: string; init: RequestInit } | undefined
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    seen = { url, init }
    return new Response('{}', { status: 200 })
  }) as typeof fetch

  const { url } = await uploadImage(png())
  assert.match(
    seen!.url,
    /^https:\/\/proj\.supabase\.co\/storage\/v1\/object\/assets\/uploads\/[0-9a-f-]{36}\.png$/,
  )
  const headers = seen!.init.headers as Record<string, string>
  assert.equal(headers.apikey, 'service-key')
  assert.equal(headers['content-type'], 'image/png')
  assert.equal(url, seen!.url.replace('/object/assets/', '/object/public/assets/'))
})

test('only images up to 5 MB', () => {
  assert.equal(checkImage(png()), null)
  assert.match(checkImage(new File(['x'], 'a.exe', { type: 'application/octet-stream' }))!, /type/)
  assert.match(checkImage(png(6 * 1024 * 1024))!, /5 MB/)
})

test('storage not configured', async () => {
  await assert.rejects(uploadImage(png()), { name: 'StorageOffError' })
})

test('storage error is reported', async () => {
  env.SUPABASE_URL = 'https://proj.supabase.co'
  env.SUPABASE_SERVICE_ROLE_KEY = 'k'
  globalThis.fetch = (async () =>
    new Response('{"message":"Bucket not found"}', { status: 404 })) as unknown as typeof fetch
  await assert.rejects(uploadImage(png()), /Bucket not found/)
})

test('a legacy service_role JWT also goes in Authorization', async () => {
  env.SUPABASE_URL = 'https://proj.supabase.co'
  env.SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiJ9.e30.sig'
  let headers: Record<string, string> = {}
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    headers = init.headers as Record<string, string>
    return new Response('{}', { status: 200 })
  }) as typeof fetch
  await uploadImage(png())
  assert.equal(headers.apikey, env.SUPABASE_SERVICE_ROLE_KEY)
  assert.equal(headers.authorization, `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`)
})

test('a new sb_secret_ key is sent as apikey only (it is not a JWT)', async () => {
  env.SUPABASE_URL = 'https://proj.supabase.co'
  env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_abc'
  let headers: Record<string, string> = {}
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    headers = init.headers as Record<string, string>
    return new Response('{}', { status: 200 })
  }) as typeof fetch
  await uploadImage(png())
  assert.equal(headers.apikey, 'sb_secret_abc')
  assert.equal(headers.authorization, undefined)
})

test('SUPABASE_URL copied with a path (REST or S3 endpoint) still works', async () => {
  for (const configured of [
    'https://proj.supabase.co/rest/v1/',
    'https://proj.storage.supabase.co/storage/v1/s3',
  ]) {
    env.SUPABASE_URL = configured
    env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_abc'
    let seen = ''
    globalThis.fetch = (async (url: string) => {
      seen = url
      return new Response('{}', { status: 200 })
    }) as typeof fetch
    const { url } = await uploadImage(png())
    const origin = new URL(configured).origin
    assert.ok(seen.startsWith(`${origin}/storage/v1/object/assets/uploads/`), seen)
    assert.ok(url.startsWith(`${origin}/storage/v1/object/public/assets/uploads/`), url)
  }
})
