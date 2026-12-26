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

export interface Monster {
  id: number
  species: string
  originInfo: string
  history: string
  baseNeed: number
  desireItem: string | null
  form1Url: string | null
  form2Url: string | null
  form3Url: string | null
  form4Url: string | null
  eggUrl: string | null
}

/** Back Office only: includes the answer (kind). Never show this on game screens. */
export interface AdminEvent {
  id: number
  title: string
  kind: 'scam' | 'good'
  category: 'message' | 'call'
  effectMoney: number
  effectNeed: number | null
  dropCosmeticId: number | null
  callerName: string | null
  updatedAt: string
}

export interface Page<T> {
  data: T[]
  total: number
  page: number
  perPage: number
}

export interface EventQuery {
  search?: string
  page?: number
  kind?: 'scam' | 'good'
  category?: 'message' | 'call'
}

function queryString(q: object): string {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '') params.set(k, String(v))
  const s = params.toString()
  return s ? `?${s}` : ''
}

export const api = {
  health: () => apiFetch<{ ok: boolean; db: 'ok' | 'off' | 'error' }>('/health'),
  time: () => apiFetch<{ now: number }>('/time'),
  monsters: () => apiFetch<{ data: Monster[]; total: number }>('/monsters'),
  // TODO(Kaiwhan): typed functions for /card/:token and /voter-card as the server adds them.

  // Back Office (needs login; a 401 ApiError means "show the login form")
  login: (email: string, password: string) =>
    apiFetch<{ email: string }>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/admin/logout', { method: 'POST' }),
  me: () => apiFetch<{ email: string }>('/admin/me'),
  adminEvents: (q: EventQuery) => apiFetch<Page<AdminEvent>>(`/admin/events${queryString(q)}`),
  resetStage: () => apiFetch<{ ok: boolean }>('/admin/stage/reset', { method: 'POST' }),
}
