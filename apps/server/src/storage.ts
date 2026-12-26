// Image upload to Supabase Storage through its REST API, with the service role key.
// Server only: the key must never reach apps/web. Bucket must be public (docs/supabase.md).
import { randomUUID } from 'node:crypto'
import { env } from './env.ts'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

export class StorageOffError extends Error {
  override name = 'StorageOffError'
}

/** Storage answered with an error (bad key, missing bucket, ...). Message is safe to show admins. */
export class StorageRefusedError extends Error {
  override name = 'StorageRefusedError'
}

/**
 * New Supabase secret keys (sb_secret_...) are not JWTs and go in `apikey` only.
 * The legacy service_role key is a JWT and also goes in Authorization.
 */
function authHeaders(key: string): Record<string, string> {
  return key.startsWith('eyJ') ? { apikey: key, authorization: `Bearer ${key}` } : { apikey: key }
}

/**
 * Only scheme + host: people often paste the Data API URL (".../rest/v1/") or the
 * S3 endpoint (".../storage/v1/s3"), and any path breaks the Storage URL.
 */
function projectOrigin(configured: string): string {
  try {
    return configured.trim() ? new URL(configured.trim()).origin : ''
  } catch {
    return ''
  }
}

/** null when the file is fine, otherwise why not. */
export function checkImage(file: File): string | null {
  if (!EXTENSIONS[file.type]) return 'file type must be png, jpeg, webp or gif'
  if (file.size > MAX_IMAGE_BYTES) return 'file must be 5 MB or smaller'
  return null
}

/** Uploads to <bucket>/uploads/<uuid>.<ext> and returns the public URL. Call checkImage first. */
export async function uploadImage(file: File): Promise<{ url: string }> {
  const base = projectOrigin(env.SUPABASE_URL)
  if (!base || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new StorageOffError('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set')
  }
  const objectPath = `${env.SUPABASE_STORAGE_BUCKET}/uploads/${randomUUID()}.${EXTENSIONS[file.type] ?? 'bin'}`
  const res = await fetch(`${base}/storage/v1/object/${objectPath}`, {
    method: 'POST',
    headers: {
      ...authHeaders(env.SUPABASE_SERVICE_ROLE_KEY),
      'content-type': file.type,
      'x-upsert': 'false',
    },
    body: file,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    let reason = text.slice(0, 200)
    try {
      reason = (JSON.parse(text) as { message?: string }).message ?? reason
    } catch {
      // not JSON: keep the raw text
    }
    throw new StorageRefusedError(`${res.status} ${reason}`.trim())
  }
  return { url: `${base}/storage/v1/object/public/${objectPath}` }
}
