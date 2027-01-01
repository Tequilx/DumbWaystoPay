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
    // FormData (uploads) sets its own multipart Content-Type.
    headers: {
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init.headers,
    },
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
  callerImageUrl: string | null
  audioUrl: string | null
  /** false = draft: never drawn into a game. */
  published: boolean
  updatedAt: string
}

/** Body of add / edit question. Scam needs dropCosmeticId; callerName only for calls. */
export type EventInput = Omit<AdminEvent, 'id' | 'updatedAt'>

export interface AdminCosmetic {
  id: number
  name: string
  category: string
}

export type AdminRole = 'admin' | 'staff'
export interface AdminMe {
  email: string
  role: AdminRole
}

/** Public list: no answers. */
export interface PublicEvent {
  id: number
  title: string
  category: 'message' | 'call'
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
  published?: 'true' | 'false'
}

function queryString(q: object): string {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '') params.set(k, String(v))
  const s = params.toString()
  return s ? `?${s}` : ''
}

/** GET /api/card/:token */
export interface MonsterCard {
  monsterName: string
  monsterId: number
  species: string
  cardBackText: string
  form: 1 | 2 | 3 | 4
  /** Monster image of the final form. */
  imageUrl: string | null
  need: number
  money: number
  result: 'win' | 'lose' | 'special'
  endedAt: string | null
  /** In the order they were won. position null = use the category default in @dwtp/shared. */
  cosmetics: {
    id: number
    name: string
    category: string
    imageUrl: string | null
    position: { x: number; y: number; scale: number; rotation: number } | null
  }[]
}

/** GET /api/admin/stats */
export interface AdminStats {
  /** Games played, aborted games left out. */
  players: number
  /** Games that reached the ending. */
  finished: number
  /** win + special */
  wins: number
  special: number
  losses: number
  /** Distinct voter names across all games. */
  totalVoters: number
  votersNow: number
  tvNow: number
  /** Most-chosen desire item; null before any game. */
  topItem: { id: number; name: string; count: number } | null
  /** The game on stage now; null when the room is not running. */
  current: {
    phase: string
    gameId: string | null
    round: number
    monsterName: string
    need: number
    money: number
  } | null
}

export const api = {
  health: () => apiFetch<{ ok: boolean; db: 'ok' | 'off' | 'error' }>('/health'),
  time: () => apiFetch<{ now: number }>('/time'),
  monsters: () => apiFetch<{ data: Monster[]; total: number }>('/monsters'),
  publicEvents: (q: { search?: string; page?: number }) =>
    apiFetch<Page<PublicEvent>>(`/events${queryString(q)}`),
  /** Monster card of a finished game (404 = wrong token or the game is not over). */
  card: (token: string) => apiFetch<MonsterCard>(`/card/${encodeURIComponent(token)}`),
  // TODO(Kaiwhan): /voter-card/:gameId/:voterId once the server adds it.

  // Back Office (needs login; a 401 ApiError means "show the login form")
  login: (email: string, password: string) =>
    apiFetch<AdminMe>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/admin/logout', { method: 'POST' }),
  me: () => apiFetch<AdminMe>('/admin/me'),
  adminEvents: (q: EventQuery) => apiFetch<Page<AdminEvent>>(`/admin/events${queryString(q)}`),
  createEvent: (input: EventInput) =>
    apiFetch<AdminEvent>('/admin/events', { method: 'POST', body: JSON.stringify(input) }),
  updateEvent: (id: number, input: EventInput) =>
    apiFetch<AdminEvent>(`/admin/events/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteEvent: (id: number) =>
    apiFetch<{ ok: boolean }>(`/admin/events/${id}`, { method: 'DELETE' }),
  /** Back Office overview page. */
  adminStats: () => apiFetch<AdminStats>('/admin/stats'),
  adminCosmetics: () => apiFetch<{ data: AdminCosmetic[] }>('/admin/cosmetics'),
  /** Upload an image to Supabase Storage; returns its public URL. */
  uploadImage: (file: File) => {
    const body = new FormData()
    body.append('file', file)
    return apiFetch<{ url: string }>('/admin/upload', { method: 'POST', body })
  },
  resetStage: () => apiFetch<{ ok: boolean }>('/admin/stage/reset', { method: 'POST' }),
}
