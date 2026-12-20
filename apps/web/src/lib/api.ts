// REST client for /api/*. Owner: Kaiwhan. Screens call these functions, never fetch() directly.
import { serverUrl } from './serverUrl.ts'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${serverUrl()}/api${path}`, {
    credentials: 'include',
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiError(res.status, body.error ?? res.statusText)
  }
  return (await res.json()) as T
}

export const api = {
  health: () => apiFetch<{ ok: boolean }>('/health'),
  time: () => apiFetch<{ now: number }>('/time'),
  // TODO(Kaiwhan): typed functions for /card/:token, /voter-card and /admin/* as the server adds them.
  resetStage: () => apiFetch<{ ok: boolean }>('/admin/stage/reset', { method: 'POST' }),
}
