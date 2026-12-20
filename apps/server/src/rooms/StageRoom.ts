// The single `stage` room that stays open for the whole event. Each game gets a new gameId,
// so the TV and voters never need to rejoin and the QR on the TV never changes.
// See AGENTS.md section 6.
//
// Status (base setup): roles, auth, reconnection, viewer counts, phase flow and emoji are wired.
// TODO(Kaiwhan): load events from DB, run rounds (decide + timers), voting, endings, persistence.
import { randomBytes, randomUUID } from 'node:crypto'
import { type Client, Room, ServerError } from '@colyseus/core'
import type { Delayed } from '@colyseus/core'
import { z } from 'zod'
import {
  type ClientMessages,
  type ClientMessageType,
  CLIENT_MESSAGE_ROLE,
  DEFAULT_BASE_NEED,
  DEFAULT_START_MONEY,
  EMOJI_COOLDOWN_MS,
  type ErrorCode,
  formForNeed,
  IDLE_TIMEOUT_SECONDS,
  type Phase,
  RECONNECT_SECONDS,
  type Role,
  randomRoundTypes,
  type ServerMessages,
  TOTAL_ROUNDS,
  validateName,
} from '@dwtp/shared'
import { ArraySchema } from '@colyseus/schema'
import { env } from '../env.ts'
import { EndingSchema, PlayerSchema, StageState, VotingSchema } from './StageState.ts'

export const STAGE_ROOM = 'stage'

interface ClientData {
  role: Role
  voterName?: string
  lastEmojiAt: number
}
type StageClient = Client<{ userData: ClientData }>

const JoinOptionsSchema = z.discriminatedUnion('role', [
  z.object({ role: z.literal('ipad'), kioskToken: z.string().min(1) }),
  z.object({ role: z.literal('tv') }),
  z.object({ role: z.literal('voter'), voterName: z.string() }),
])

const empty = z.object({}).passthrough()
const MessageSchemas = {
  startGame: empty,
  chooseItem: z.object({ itemId: z.string().min(1) }),
  hatched: empty,
  setName: z.object({ name: z.string() }),
  next: empty,
  decide: z.object({ eventId: z.string(), decision: z.enum(['accept', 'reject']) }),
  endGame: empty,
  vote: z.object({ round: z.number().int(), eventIds: z.array(z.string()).min(1).max(2) }),
  emoji: z.object({ emojiId: z.string().min(1).max(32) }),
  spinReward: empty,
} satisfies Record<ClientMessageType, z.ZodType>

export class StageRoom extends Room<{ state: StageState }> {
  override state = new StageState()
  override maxClients = 200
  override autoDispose = false

  private idleTimer: Delayed | undefined

  override onCreate() {
    // Register every client message with zod validation and a role check.
    for (const type of Object.keys(MessageSchemas) as ClientMessageType[]) {
      this.onMessage(type, MessageSchemas[type], (client: StageClient, payload) => {
        const role = client.userData?.role
        if (role !== CLIENT_MESSAGE_ROLE[type]) {
          return this.sendError(client, 'WRONG_ROLE', `${type} is not allowed for ${role}`)
        }
        this.handlers[type].call(this, client, payload as never)
      })
    }
  }

  // ---- join / leave ------------------------------------------------------

  override onAuth(_client: Client, rawOptions: unknown) {
    const parsed = JoinOptionsSchema.safeParse(rawOptions)
    if (!parsed.success) throw new ServerError(400, 'invalid join options')
    const options = parsed.data

    if (options.role === 'ipad') {
      if (!env.KIOSK_TOKENS.includes(options.kioskToken)) {
        throw new ServerError(403, 'NOT_KIOSK')
      }
      if (this.clientsWithRole('ipad').length > 0) {
        throw new ServerError(409, 'GAME_BUSY')
      }
      return { role: 'ipad' as const }
    }

    if (options.role === 'voter') {
      const taken = this.clientsWithRole('voter').map((c) => c.userData!.voterName ?? '')
      const result = validateName(options.voterName, taken)
      if (!result.ok) throw new ServerError(422, `NAME_INVALID:${result.error}`)
      return { role: 'voter' as const, voterName: result.name }
    }

    return { role: 'tv' as const }
  }

  override onJoin(
    client: StageClient,
    _options: unknown,
    auth: { role: Role; voterName?: string },
  ) {
    client.userData = { role: auth.role, voterName: auth.voterName, lastEmojiAt: 0 }
    this.updateViewers()
  }

  /** Connection dropped without consent: hold the seat so the client can come back. */
  override onDrop(client: StageClient) {
    const role = client.userData?.role ?? 'tv'
    this.allowReconnection(client, RECONNECT_SECONDS[role])
  }

  override onReconnect() {
    this.updateViewers()
  }

  override onLeave(_client: StageClient, _code?: number) {
    this.updateViewers()
  }

  // ---- message handlers --------------------------------------------------

  private handlers: {
    [K in ClientMessageType]: (this: StageRoom, client: StageClient, msg: ClientMessages[K]) => void
  } = {
    startGame(client) {
      if (!this.expectPhase(client, 'idle')) return
      this.state.gameId = randomUUID()
      this.state.round = 0
      this.state.roundTypes = new ArraySchema(...randomRoundTypes())
      this.state.player = new PlayerSchema()
      this.state.player.need = DEFAULT_BASE_NEED // TODO: settings / monster.baseNeed
      this.state.player.form = formForNeed(DEFAULT_BASE_NEED)
      this.state.player.money = DEFAULT_START_MONEY // TODO: settings.startMoney
      this.state.voting = new VotingSchema()
      this.state.ending = undefined
      this.state.currentEvent = undefined
      this.setPhase('chooseItem')
    },

    chooseItem(client, { itemId }) {
      if (!this.expectPhase(client, 'chooseItem')) return
      // TODO: look up desire_items -> monsterId and the monster's baseNeed.
      this.state.player.monsterId = itemId
      this.setPhase('hatching')
    },

    hatched(client) {
      if (!this.expectPhase(client, 'hatching')) return
      this.setPhase('naming')
    },

    setName(client, { name }) {
      if (!this.expectPhase(client, 'naming')) return
      const result = validateName(name)
      if (!result.ok) return this.sendError(client, 'NAME_INVALID', result.error)
      this.state.player.monsterName = result.name
      this.setPhase('monsterInfo')
    },

    next(client) {
      const { phase, round } = this.state
      if (phase === 'monsterInfo') return this.startRound(1)
      if (phase === 'roundSummary') {
        return round < TOTAL_ROUNDS ? this.startRound(round + 1) : this.finishGame()
      }
      if (phase === 'ending') return this.setPhase('card')
      this.sendError(client, 'WRONG_PHASE', `next is not allowed in ${phase}`)
    },

    decide(client) {
      if (!this.expectPhase(client, 'roundPlaying')) return
      // TODO: apply decisionEffect() to the current event, broadcast decisionResult,
      // move to the next event or to roundSummary, and save to game_events.
      this.sendError(client, 'WRONG_PHASE', 'decide is not implemented yet')
    },

    endGame(client) {
      if (!this.expectPhase(client, 'card')) return
      this.resetToIdle()
    },

    vote(client) {
      // TODO: check voting.round, pick count, options and ALREADY_VOTED; store in votes.
      this.sendError(client, 'VOTE_INVALID', 'vote is not implemented yet')
    },

    emoji(client, { emojiId }) {
      const data = client.userData!
      const now = Date.now()
      if (now - data.lastEmojiAt < EMOJI_COOLDOWN_MS) {
        return this.sendError(client, 'RATE_LIMITED', 'emoji cooldown')
      }
      data.lastEmojiAt = now
      this.sendToRole('tv', 'emoji', { voterName: data.voterName ?? '', emojiId })
    },

    spinReward(client) {
      // TODO: weighted pick from reward_items, once per voter per game (voter_rewards).
      this.sendError(client, 'WRONG_PHASE', 'spinReward is not implemented yet')
    },
  }

  // ---- game flow -----------------------------------------------------------

  private startRound(round: number) {
    this.state.round = round
    this.state.player.moneyDeltaLastRound = 0
    // TODO: pick events for this round (round 1: 2 scam + 1 good; later: vote winners + good),
    // set currentEvent and endsAt, and schedule the timeout with this.clock.setTimeout.
    this.setPhase('roundPlaying')
  }

  private finishGame() {
    // TODO: endingForNeed(), save the game and card token to the DB.
    const ending = new EndingSchema()
    ending.result = 'lose'
    ending.cardToken = randomBytes(16).toString('base64url')
    this.state.ending = ending
    this.state.currentEvent = undefined
    this.setPhase('ending')
  }

  resetToIdle() {
    this.idleTimer?.clear()
    this.state.phase = 'idle'
    this.state.gameId = null
    this.state.round = 0
    this.state.roundTypes = new ArraySchema()
    this.state.endsAt = 0
    this.state.player = new PlayerSchema()
    this.state.currentEvent = undefined
    this.state.voting = new VotingSchema()
    this.state.ending = undefined
  }

  private setPhase(phase: Phase) {
    this.state.phase = phase
    this.state.endsAt = 0
    this.touchIdleTimer()
  }

  /** Close the game after IDLE_TIMEOUT_SECONDS without any iPad action. */
  private touchIdleTimer() {
    this.idleTimer?.clear()
    if (this.state.phase === 'idle') return
    this.idleTimer = this.clock.setTimeout(() => this.resetToIdle(), IDLE_TIMEOUT_SECONDS * 1000)
  }

  // ---- helpers -------------------------------------------------------------

  private expectPhase(client: StageClient, phase: Phase): boolean {
    if (this.state.phase === phase) return true
    this.sendError(client, 'WRONG_PHASE', `expected ${phase}, got ${this.state.phase}`)
    return false
  }

  private clientsWithRole(role: Role): StageClient[] {
    return (this.clients as unknown as StageClient[]).filter((c) => c.userData?.role === role)
  }

  private updateViewers() {
    this.state.viewers.voters = this.clientsWithRole('voter').length
    this.state.viewers.tv = this.clientsWithRole('tv').length
  }

  private sendError(client: StageClient, code: ErrorCode, message: string) {
    client.send('error', { code, message } satisfies ServerMessages['error'])
  }

  private sendToRole<K extends keyof ServerMessages>(
    role: Role,
    type: K,
    payload: ServerMessages[K],
  ) {
    for (const c of this.clientsWithRole(role)) c.send(type, payload)
  }

  /** Staff reset from the Back Office (POST /api/admin/stage/reset). */
  async adminReset() {
    this.resetToIdle()
  }

  override async onDispose() {
    this.idleTimer?.clear()
  }
}
