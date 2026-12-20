// The ONLY way screens talk to the game server. Owner: Kaiwhan. See AGENTS.md section 6.
//
// Root screen component connects once:   useGameRoom({ role: 'tv' })
// Child components reuse the connection: useGameRoom()
//
// Mock mode: open any screen with ?mock=<phase> (e.g. /ipad?mock=roundPlaying) to get a fake
// state from @dwtp/shared without a server. send() then only logs to the console.
import { Client, type Room } from '@colyseus/sdk'
import {
  computed,
  getCurrentScope,
  onScopeDispose,
  readonly,
  ref,
  shallowRef,
  type ComputedRef,
  type Ref,
} from 'vue'
import {
  emptyGameState,
  isPhase,
  MOCK_STATES,
  type ClientMessages,
  type ClientMessageType,
  type GameState,
  type JoinOptions,
  type Role,
  type ServerMessages,
  type ServerMessageType,
} from '@dwtp/shared'
import { api } from '@/lib/api.ts'
import { serverUrl } from '@/lib/serverUrl.ts'

const ROOM_NAME = 'stage'
const tokenKey = (role: Role) => `dwtp:reconnect:${role}`

export interface GameRoom {
  state: Readonly<Ref<GameState>>
  role: Readonly<Ref<Role | null>>
  /** false while disconnected: show "กำลังเชื่อมต่อใหม่" */
  connected: Readonly<Ref<boolean>>
  /** Join failure, e.g. 'NAME_INVALID:taken', 'NOT_KIOSK', 'GAME_BUSY'. */
  joinError: Readonly<Ref<string | null>>
  /** ms left until state.endsAt using the server clock; 0 when there is no countdown. */
  remainingMs: ComputedRef<number>
  isMock: boolean
  send<K extends ClientMessageType>(type: K, payload?: ClientMessages[K]): void
  on<K extends ServerMessageType>(
    type: K,
    handler: (payload: ServerMessages[K]) => void,
  ): () => void
}

let instance: (GameRoom & { dispose(): void }) | null = null

export function useGameRoom(join?: JoinOptions): GameRoom {
  if (!instance) {
    if (!join && !mockPhase()) {
      throw new Error('useGameRoom(): the root screen must call useGameRoom({ role, ... }) first')
    }
    instance = createGameRoom(join)
  }
  return instance
}

/**
 * Leave and forget the connection, e.g. so the vote screen can join again with another name
 * after NAME_INVALID. The next useGameRoom({ ... }) call connects again.
 */
export function leaveGameRoom() {
  instance?.dispose()
  instance = null
}

function mockPhase() {
  const p = new URLSearchParams(location.search).get('mock')
  return isPhase(p) ? p : null
}

/** state.toJSON() leaves out unset fields and uses 0 for "no voting round"; map back to GameState. */
function normalize(raw: Record<string, unknown>): GameState {
  const base = emptyGameState()
  const s = { ...base, ...raw } as GameState & { voting: GameState['voting'] }
  return {
    ...s,
    gameId: s.gameId || null,
    player: { ...base.player, ...s.player, monsterId: s.player?.monsterId || null },
    currentEvent: s.currentEvent ?? null,
    voting: { ...base.voting, ...s.voting, round: s.voting?.round || null },
    viewers: { ...base.viewers, ...s.viewers },
    ending: s.ending ?? null,
  }
}

function createGameRoom(join?: JoinOptions): GameRoom & { dispose(): void } {
  const state = shallowRef<GameState>(emptyGameState())
  const role = ref<Role | null>(join?.role ?? null)
  const connected = ref(false)
  const joinError = ref<string | null>(null)
  const now = ref(Date.now())
  let serverOffset = 0
  let room: Room | null = null
  const listeners = new Map<string, Set<(payload: unknown) => void>>()

  let disposed = false
  const ticker = setInterval(() => (now.value = Date.now()), 200)
  const remainingMs = computed(() => {
    const endsAt = state.value.endsAt
    return endsAt ? Math.max(0, endsAt - (now.value + serverOffset)) : 0
  })

  const emit = (type: string, payload: unknown) => listeners.get(type)?.forEach((fn) => fn(payload))

  const on: GameRoom['on'] = (type, handler) => {
    const set = listeners.get(type) ?? new Set()
    set.add(handler as (p: unknown) => void)
    listeners.set(type, set)
    const off = () => set.delete(handler as (p: unknown) => void)
    if (getCurrentScope()) onScopeDispose(off)
    return off
  }

  const mock = mockPhase()
  if (mock) {
    state.value = MOCK_STATES[mock]()
    connected.value = true
    return {
      state: readonly(state) as Readonly<Ref<GameState>>,
      role: readonly(role),
      connected: readonly(connected),
      joinError: readonly(joinError),
      remainingMs,
      isMock: true,
      send: (type, payload) => console.info('[mock send]', type, payload),
      on,
      dispose: () => clearInterval(ticker),
    }
  }

  const client = new Client(serverUrl())

  const attach = (r: Room) => {
    room = r
    connected.value = true
    joinError.value = null
    sessionStorage.setItem(tokenKey(join!.role), r.reconnectionToken)
    r.onStateChange((s) => {
      state.value = normalize((s as { toJSON(): Record<string, unknown> }).toJSON())
    })
    r.onMessage('*', (type, payload) => emit(String(type), payload))
    r.onDrop(() => (connected.value = false))
    r.onReconnect(() => {
      connected.value = true
      sessionStorage.setItem(tokenKey(join!.role), r.reconnectionToken)
    })
    r.onLeave(() => {
      connected.value = false
      room = null
      // Seat expired or server restarted: join again after a short pause.
      if (!disposed) setTimeout(connect, 2000)
    })
  }

  async function connect() {
    if (!join || disposed) return
    api
      .time()
      .then(({ now: serverNow }) => (serverOffset = serverNow - Date.now()))
      .catch(() => {})

    const token = sessionStorage.getItem(tokenKey(join.role))
    if (token) {
      try {
        return attach(await client.reconnect(token))
      } catch {
        sessionStorage.removeItem(tokenKey(join.role))
      }
    }
    try {
      attach(await client.join(ROOM_NAME, join))
    } catch (e) {
      joinError.value = e instanceof Error ? e.message : String(e)
      // Name problems need the user to change something; other errors retry.
      if (!joinError.value.startsWith('NAME_INVALID') && !disposed) setTimeout(connect, 3000)
    }
  }

  void connect()

  return {
    state: readonly(state) as Readonly<Ref<GameState>>,
    role: readonly(role),
    connected: readonly(connected),
    joinError: readonly(joinError),
    remainingMs,
    isMock: false,
    send: (type, payload) => room?.send(type, payload ?? {}),
    on,
    dispose: () => {
      disposed = true
      clearInterval(ticker)
      sessionStorage.removeItem(tokenKey(join!.role))
      void room?.leave(true)
    },
  }
}
