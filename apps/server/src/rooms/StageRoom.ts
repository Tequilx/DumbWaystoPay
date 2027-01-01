// The single `stage` room that stays open for the whole event. Each game gets a new gameId,
// so the TV and voters never need to rejoin and the QR on the TV never changes.
// See AGENTS.md sections 5-7.
//
// Game flow: startGame loads the content (published events, settings, items) once, then every
// step runs from memory. Writes to the database go through `record()`, one at a time, and never
// hold up the game: a failed write is logged and play goes on.
import { randomBytes, randomUUID } from 'node:crypto'
import { type Client, Room, ServerError } from '@colyseus/core'
import type { Delayed } from '@colyseus/core'
import { z } from 'zod'
import {
  type ClientMessages,
  type ClientMessageType,
  CLIENT_MESSAGE_ROLE,
  clampNeed,
  DEFAULT_BASE_NEED,
  decisionEffect,
  type Decision,
  EMOJI_COOLDOWN_MS,
  endingForNeed,
  type ErrorCode,
  formForNeed,
  IDLE_TIMEOUT_SECONDS,
  type Phase,
  type RandomFn,
  RECONNECT_SECONDS,
  type Role,
  randomRoundTypes,
  type RoundType,
  type ServerMessages,
  tallyVotes,
  timeoutDecision,
  TOTAL_ROUNDS,
  validateName,
  VOTE_PICK,
} from '@dwtp/shared'
import { ArraySchema } from '@colyseus/schema'
import { env } from '../env.ts'
import { type GameContent, type GameEvent, loadContent } from '../game/content.ts'
import { pickRound1, pickVoteOptions, pickVotedRound, type RoundEvent } from '../game/picker.ts'
import { defaultRecorder, type GameRecorder, type GameSnapshot } from '../game/recorder.ts'
import {
  CurrentEventSchema,
  EndingSchema,
  PlayerSchema,
  StageState,
  VoteOptionSchema,
  VotingSchema,
} from './StageState.ts'

export const STAGE_ROOM = 'stage'

/** Used when settings hold 0 or nothing for a timer. */
const FALLBACK_SECONDS = 20

/** What the room reads and writes. Tests swap these. */
export interface StageDeps {
  loadContent: () => Promise<GameContent>
  recorder: GameRecorder
  random: RandomFn
}

interface ClientData {
  role: Role
  voterName?: string
  /** voters row for the current game (a voter gets a new row each game). */
  voterId?: string
  voterGameId?: string | null
  lastEmojiAt: number
}
type StageClient = Client<{ userData: ClientData }>

interface Ballots {
  round: number
  type: RoundType
  options: GameEvent[]
  /** Normalised names of voters who voted: a rejoin under the same name cannot vote again. */
  voted: Set<string>
  picks: string[]
}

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
  static deps: StageDeps = { loadContent, recorder: defaultRecorder(), random: Math.random }

  override state = new StageState()
  override maxClients = 200
  override autoDispose = false

  private idleTimer: Delayed | undefined
  private eventTimer: Delayed | undefined
  private starting = false

  // Per game, server-only (never in state: it would tell which events are scams).
  private content: GameContent | null = null
  private used = new Set<number>()
  private roundEvents: RoundEvent[] = []
  private eventIndex = 0
  private decided = true
  private ballots: Ballots | null = null
  private winners: GameEvent[] = []
  private rewardsDrawn = new Map<string, number>()
  private writes: Promise<void> = Promise.resolve()

  private get deps() {
    return StageRoom.deps
  }

  override onCreate() {
    // Register every client message with zod validation and a role check.
    for (const type of Object.keys(MessageSchemas) as ClientMessageType[]) {
      this.onMessage(type, MessageSchemas[type], (client: StageClient, payload) => {
        const role = client.userData?.role
        if (role !== CLIENT_MESSAGE_ROLE[type]) {
          return this.sendError(client, 'WRONG_ROLE', `${type} is not allowed for ${role}`)
        }
        return this.handlers[type].call(this, client, payload as never)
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
    if (auth.role === 'voter') {
      const voter = { id: randomUUID(), gameId: this.state.gameId, name: auth.voterName ?? '' }
      client.userData.voterId = voter.id
      client.userData.voterGameId = voter.gameId
      this.record('saveVoter', (r) => r.saveVoter(voter))
    }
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
    [K in ClientMessageType]: (
      this: StageRoom,
      client: StageClient,
      msg: ClientMessages[K],
    ) => void | Promise<void>
  } = {
    async startGame(client) {
      if (!this.expectPhase(client, 'idle')) return
      if (this.starting) return this.sendError(client, 'WRONG_PHASE', 'a game is starting')
      this.starting = true
      let content: GameContent
      try {
        content = await this.deps.loadContent()
      } finally {
        this.starting = false
      }
      if (this.state.phase !== 'idle') return

      this.content = content
      this.used = new Set()
      this.roundEvents = []
      this.ballots = null
      this.winners = []
      this.rewardsDrawn = new Map()

      const gameId = randomUUID()
      this.state.gameId = gameId
      this.state.round = 0
      this.state.roundTypes = new ArraySchema(...randomRoundTypes(this.deps.random))
      this.state.player = new PlayerSchema()
      this.state.player.need = DEFAULT_BASE_NEED
      this.state.player.form = formForNeed(DEFAULT_BASE_NEED)
      this.state.player.money = content.settings.startMoney
      this.state.voting = new VotingSchema()
      this.state.ending = undefined
      this.state.currentEvent = undefined
      const roundTypes = [...this.state.roundTypes]
      this.record('createGame', (r) => r.createGame({ id: gameId, roundTypes, ...this.snapshot() }))
      this.attachVoters(gameId)
      this.setPhase('chooseItem')
    },

    chooseItem(client, { itemId }) {
      if (!this.expectPhase(client, 'chooseItem')) return
      const item = this.content?.items.find((i) => String(i.id) === itemId)
      const monster = item && this.content?.monsters.find((m) => m.id === item.monsterId)
      if (!item || !monster) return this.sendError(client, 'ITEM_INVALID', `no item ${itemId}`)
      const player = this.state.player
      player.monsterId = String(monster.id)
      player.need = clampNeed(monster.baseNeed)
      player.form = formForNeed(player.need)
      const gameId = this.state.gameId!
      const m = { desireItemId: item.id, monsterId: monster.id, ...this.snapshot() }
      this.record('setMonster', (r) => r.setMonster(gameId, m))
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
      const gameId = this.state.gameId!
      this.record('setName', (r) => r.setName(gameId, result.name))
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

    decide(client, { eventId, decision }) {
      if (!this.expectPhase(client, 'roundPlaying')) return
      if (this.decided || this.state.currentEvent?.eventId !== eventId) {
        return this.sendError(client, 'ALREADY_DECIDED', `event ${eventId} is not open`)
      }
      this.touchIdleTimer()
      this.resolve(decision, false)
    },

    endGame(client) {
      if (!this.expectPhase(client, 'card')) return
      this.resetToIdle()
    },

    vote(client, { round, eventIds }) {
      const b = this.ballots
      if (!b || b.round !== round) {
        return this.sendError(client, 'VOTE_INVALID', `round ${round} is not open for voting`)
      }
      const optionIds = new Set(b.options.map((o) => String(o.id)))
      const unique = new Set(eventIds)
      if (
        unique.size !== eventIds.length ||
        eventIds.length !== VOTE_PICK[b.type] ||
        !eventIds.every((id) => optionIds.has(id))
      ) {
        return this.sendError(
          client,
          'VOTE_INVALID',
          `pick ${VOTE_PICK[b.type]} different options of round ${round}`,
        )
      }
      const data = client.userData!
      const key = (data.voterName ?? '').toLowerCase()
      if (b.voted.has(key)) return this.sendError(client, 'ALREADY_VOTED', `round ${round}`)
      b.voted.add(key)
      b.picks.push(...eventIds)
      this.state.voting.votedCount = b.voted.size
      this.sendToRole('tv', 'voteCast', { voterName: data.voterName ?? '', round })

      const gameId = this.state.gameId
      const voterId = this.voterIdFor(client)
      if (gameId && voterId) {
        const ids = eventIds.map(Number)
        this.record('saveVotes', (r) => r.saveVotes({ voterId, gameId, round, eventIds: ids }))
      }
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

    async spinReward(client) {
      const { phase, gameId } = this.state
      if ((phase !== 'ending' && phase !== 'card') || !gameId) {
        return this.sendError(client, 'WRONG_PHASE', 'spin after the game ends')
      }
      const rewards = this.content?.rewards ?? []
      if (rewards.length === 0) return this.sendError(client, 'WRONG_PHASE', 'no reward items')
      const key = `${gameId}:${(client.userData!.voterName ?? '').toLowerCase()}`
      let rewardItemId = this.rewardsDrawn.get(key) ?? weightedPick(rewards, this.deps.random).id
      this.rewardsDrawn.set(key, rewardItemId)
      const voterId = this.voterIdFor(client)
      if (voterId) {
        try {
          // The database keeps the first draw: after a restart the voter still gets the same one.
          rewardItemId = await this.deps.recorder.saveReward({ voterId, gameId, rewardItemId })
          this.rewardsDrawn.set(key, rewardItemId)
        } catch (err) {
          console.error('[stage] saveReward failed:', err)
        }
      }
      const reward = rewards.find((r) => r.id === rewardItemId) ?? rewards[0]!
      client.send('reward', {
        rewardItemId: String(reward.id),
        name: reward.name,
        imageUrl: reward.imageUrl ?? '',
      } satisfies ServerMessages['reward'])
    },
  }

  // ---- game flow -----------------------------------------------------------

  private startRound(round: number) {
    const content = this.content
    if (!content) return
    this.state.round = round
    this.state.player.moneyDeltaLastRound = 0
    const type = this.state.roundTypes[round - 1] ?? 'message'
    this.roundEvents =
      round === 1
        ? pickRound1(content.events, this.used, this.deps.random)
        : pickVotedRound(type, this.winners, content.events, this.used, this.deps.random)
    this.winners = []
    for (const r of this.roundEvents) this.used.add(r.event.id)

    this.setPhase('roundPlaying')
    // Voters vote one round ahead; round 5 has no vote.
    if (round < TOTAL_ROUNDS) this.openVoting(round + 1)
    else this.state.voting = new VotingSchema()

    if (this.roundEvents.length === 0) return this.endRound()
    this.showEvent(0)
  }

  private showEvent(index: number) {
    const { event } = this.roundEvents[index]!
    this.eventIndex = index
    this.decided = false
    const ce = new CurrentEventSchema()
    ce.eventId = String(event.id)
    ce.index = index
    ce.category = event.category
    ce.title = event.title
    if (event.category === 'call') {
      if (event.callerName) ce.callerName = event.callerName
      if (event.audioUrl) ce.audioUrl = event.audioUrl
    }
    this.state.currentEvent = ce

    const s = this.content!.settings
    const seconds =
      (event.category === 'call' ? s.callSeconds : s.decisionSeconds) || FALLBACK_SECONDS
    this.state.endsAt = Date.now() + seconds * 1000
    this.eventTimer?.clear()
    this.eventTimer = this.clock.setTimeout(
      () => this.resolve(timeoutDecision(event.category, event.kind), true),
      seconds * 1000,
    )
  }

  /** Apply a decision to the open event (by the player or by the timer), then move on. */
  private resolve(decision: Decision, byTimeout: boolean) {
    if (this.decided || this.state.phase !== 'roundPlaying') return
    this.decided = true
    this.eventTimer?.clear()
    this.eventTimer = undefined

    const { event, source } = this.roundEvents[this.eventIndex]!
    const player = this.state.player
    const effect = decisionEffect(
      event.kind,
      decision,
      event.effectMoney,
      event.effectNeed ?? this.content!.settings.defaultNeedStep,
    )
    const before = player.need
    player.need = clampNeed(before + effect.needDelta)
    player.form = formForNeed(player.need)
    player.money += effect.moneyDelta
    player.moneyDeltaLastRound += effect.moneyDelta
    let cosmeticId: string | undefined
    if (effect.dropsCosmetic && event.dropCosmeticId != null) {
      cosmeticId = String(event.dropCosmeticId)
      if (!player.cosmeticIds.includes(cosmeticId)) player.cosmeticIds.push(cosmeticId)
    }

    this.broadcast('decisionResult', {
      eventId: String(event.id),
      decision,
      byTimeout,
      wasScam: event.kind === 'scam',
      moneyDelta: effect.moneyDelta,
      needDelta: player.need - before,
      ...(cosmeticId ? { cosmeticId } : {}),
    } satisfies ServerMessages['decisionResult'])

    const gameId = this.state.gameId!
    const record = {
      gameId,
      round: this.state.round,
      index: this.eventIndex,
      eventId: event.id,
      source,
      decision,
      byTimeout,
      balanceAfter: player.money,
      needAfter: player.need,
    }
    const after = this.snapshot()
    this.record('saveDecision', (r) => r.saveDecision(record, after))

    if (this.eventIndex + 1 < this.roundEvents.length) this.showEvent(this.eventIndex + 1)
    else this.endRound()
  }

  private endRound() {
    this.state.currentEvent = undefined
    this.closeVoting()
    this.setPhase('roundSummary')
  }

  private openVoting(round: number) {
    const type = this.state.roundTypes[round - 1] ?? 'message'
    const taken = new Set([...this.used])
    const options = pickVoteOptions(type, this.content!.events, taken, this.deps.random)
    const voting = new VotingSchema()
    if (options.length > 0) {
      voting.round = round
      voting.pick = VOTE_PICK[type]
      for (const o of options) {
        const opt = new VoteOptionSchema()
        opt.eventId = String(o.id)
        opt.title = o.title
        opt.category = o.category
        voting.options.push(opt)
      }
      this.ballots = { round, type, options, voted: new Set(), picks: [] }
    } else {
      this.ballots = null
    }
    this.state.voting = voting
  }

  /** Close the open vote: top 2 / top 1, ties and no votes broken at random. */
  private closeVoting() {
    const b = this.ballots
    this.ballots = null
    this.state.voting = new VotingSchema()
    if (!b) return
    const ids = tallyVotes(
      b.options.map((o) => String(o.id)),
      b.picks,
      VOTE_PICK[b.type],
      this.deps.random,
    )
    this.winners = ids.map((id) => b.options.find((o) => String(o.id) === id)!)
    this.broadcast('voteResult', { round: b.round, eventIds: ids })
  }

  private finishGame() {
    const ending = new EndingSchema()
    ending.result = endingForNeed(this.state.player.need)
    ending.cardToken = randomBytes(16).toString('base64url')
    this.state.ending = ending
    this.state.currentEvent = undefined
    this.state.voting = new VotingSchema()
    const gameId = this.state.gameId!
    const r = { result: ending.result, cardToken: ending.cardToken, ...this.snapshot() }
    this.record('finishGame', (rec) => rec.finishGame(gameId, r))
    this.setPhase('ending')
  }

  resetToIdle() {
    this.idleTimer?.clear()
    this.eventTimer?.clear()
    this.eventTimer = undefined
    const gameId = this.state.gameId
    if (gameId && !this.state.ending) this.record('abortGame', (r) => r.abortGame(gameId))
    this.decided = true
    this.ballots = null
    this.winners = []
    this.roundEvents = []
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

  // ---- voters ----------------------------------------------------------------

  /** A new game started: voters who joined between games join it; the others get a new row. */
  private attachVoters(gameId: string) {
    for (const c of this.clientsWithRole('voter')) {
      const data = c.userData!
      if (data.voterId && data.voterGameId === null) {
        const voterId = data.voterId
        this.record('attachVoter', (r) => r.attachVoter(voterId, gameId))
      } else {
        const voter = { id: randomUUID(), gameId, name: data.voterName ?? '' }
        data.voterId = voter.id
        this.record('saveVoter', (r) => r.saveVoter(voter))
      }
      data.voterGameId = gameId
    }
  }

  private voterIdFor(client: StageClient): string | undefined {
    const data = client.userData
    return data?.voterGameId === this.state.gameId ? data?.voterId : undefined
  }

  // ---- helpers -------------------------------------------------------------

  private snapshot(): GameSnapshot {
    const p = this.state.player
    return { money: p.money, need: p.need, form: p.form, cosmeticIds: p.cosmeticIds.map(Number) }
  }

  /** Queue a database write. Writes run in order; a failure is logged and never stops the game. */
  private record(what: string, write: (r: GameRecorder) => Promise<unknown>) {
    const recorder = this.deps.recorder
    this.writes = this.writes
      .then(() => write(recorder))
      .then(
        () => undefined,
        (err) => console.error(`[stage] ${what} failed:`, err),
      )
  }

  /** Resolves when every queued write has finished (tests use it). */
  flushWrites(): Promise<void> {
    return this.writes
  }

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
    this.eventTimer?.clear()
  }
}

/** Weighted random pick by `rate` (higher = more often). */
export function weightedPick<T extends { rate: number }>(items: readonly T[], random: RandomFn): T {
  const total = items.reduce((sum, i) => sum + Math.max(0, i.rate), 0)
  let roll = random() * total
  for (const item of items) {
    roll -= Math.max(0, item.rate)
    if (roll < 0) return item
  }
  return items[items.length - 1]!
}
