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

/** null when the file is fine, otherwise why not. */
export function checkImage(file: File): string | null {
  if (!EXTENSIONS[file.type]) return 'file type must be png, jpeg, webp or gif'
  if (file.size > MAX_IMAGE_BYTES) return 'file must be 5 MB or smaller'
  return null
}

/** Uploads to <bucket>/uploads/<uuid>.<ext> and returns the public URL. Call checkImage first. */
export async function uploadImage(file: File): Promise<{ url: string }> {
  const base = env.SUPABASE_URL.replace(/\/+$/, '')
  if (!base || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new StorageOffError('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set')
  }
  const objectPath = `${env.SUPABASE_STORAGE_BUCKET}/uploads/${randomUUID()}.${EXTENSIONS[file.type] ?? 'bin'}`
  const res = await fetch(`${base}/storage/v1/object/${objectPath}`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      'content-type': file.type,
      'x-upsert': 'false',
    },
    body: file,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`storage upload failed (${res.status}): ${text.slice(0, 200)}`)
  }
  return { url: `${base}/storage/v1/object/public/${objectPath}` }
}
