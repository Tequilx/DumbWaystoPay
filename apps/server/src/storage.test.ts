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
  assert.equal(headers.authorization, 'Bearer service-key')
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
