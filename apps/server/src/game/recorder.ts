// Saves what happens in a game. The room never waits on these writes for game flow:
// a failed write is logged and the game goes on (see StageRoom.record).
import { and, eq, isNull, sql } from 'drizzle-orm'
import type { Decision, EndingResult, RoundType } from '@dwtp/shared'
import { db } from '../db/client.ts'
import { gameEvents, games, voterRewards, voters, votes } from '../db/schema.ts'

export interface GameSnapshot {
  money: number
  need: number
  form: number
  cosmeticIds: number[]
}

export interface DecisionRecord {
  gameId: string
  round: number
  index: number
  eventId: number
  source: 'vote' | 'random'
  decision: Decision
  byTimeout: boolean
  balanceAfter: number
  needAfter: number
}

export interface GameRecorder {
  createGame(g: { id: string; roundTypes: RoundType[] } & GameSnapshot): Promise<void>
  setMonster(
    gameId: string,
    m: { desireItemId: number; monsterId: number } & GameSnapshot,
  ): Promise<void>
  setName(gameId: string, name: string): Promise<void>
  saveDecision(d: DecisionRecord, after: GameSnapshot): Promise<void>
  finishGame(
    gameId: string,
    r: { result: EndingResult; cardToken: string } & GameSnapshot,
  ): Promise<void>
  abortGame(gameId: string): Promise<void>
  /** A voter row per voter per game (gameId null = joined between games). */
  saveVoter(v: { id: string; gameId: string | null; name: string }): Promise<void>
  /** Move a voter who joined between games into the game that just started. */
  attachVoter(voterId: string, gameId: string): Promise<void>
  saveVotes(v: {
    voterId: string
    gameId: string
    round: number
    eventIds: number[]
  }): Promise<void>
  /** Returns the reward already drawn for this voter and game, or stores the new one. */
  saveReward(v: { voterId: string; gameId: string; rewardItemId: number }): Promise<number>
}

export class PgRecorder implements GameRecorder {
  private get db() {
    if (!db) throw new Error('no database')
    return db
  }
  async createGame(g: { id: string; roundTypes: RoundType[] } & GameSnapshot) {
    await this.db.insert(games).values(g)
  }
  async setMonster(gameId: string, m: { desireItemId: number; monsterId: number } & GameSnapshot) {
    await this.db.update(games).set(m).where(eq(games.id, gameId))
  }
  async setName(gameId: string, name: string) {
    await this.db.update(games).set({ monsterName: name }).where(eq(games.id, gameId))
  }
  async saveDecision(d: DecisionRecord, after: GameSnapshot) {
    await this.db.transaction(async (tx) => {
      await tx.insert(gameEvents).values({ ...d, decidedAt: new Date() })
      await tx.update(games).set(after).where(eq(games.id, d.gameId))
    })
  }
  async finishGame(gameId: string, r: { result: EndingResult; cardToken: string } & GameSnapshot) {
    await this.db
      .update(games)
      .set({ ...r, endedAt: new Date() })
      .where(eq(games.id, gameId))
  }
  async abortGame(gameId: string) {
    await this.db
      .update(games)
      .set({ aborted: true, endedAt: new Date() })
      .where(and(eq(games.id, gameId), isNull(games.result)))
  }
  async saveVoter(v: { id: string; gameId: string | null; name: string }) {
    await this.db.insert(voters).values(v)
  }
  async attachVoter(voterId: string, gameId: string) {
    await this.db
      .update(voters)
      .set({ gameId })
      .where(and(eq(voters.id, voterId), isNull(voters.gameId)))
  }
  async saveVotes(v: { voterId: string; gameId: string; round: number; eventIds: number[] }) {
    await this.db
      .insert(votes)
      .values(
        v.eventIds.map((eventId) => ({
          voterId: v.voterId,
          gameId: v.gameId,
          round: v.round,
          eventId,
        })),
      )
      .onConflictDoNothing()
  }
  async saveReward(v: { voterId: string; gameId: string; rewardItemId: number }) {
    const [row] = await this.db
      .insert(voterRewards)
      .values(v)
      .onConflictDoUpdate({
        target: [voterRewards.voterId, voterRewards.gameId],
        // keep the first draw: a no-op update so RETURNING gives the stored row
        set: { rewardItemId: sql`${voterRewards.rewardItemId}` },
      })
      .returning({ rewardItemId: voterRewards.rewardItemId })
    return row!.rewardItemId
  }
}

/** Keeps everything in memory. Used when there is no database, and by tests. */
export class MemoryRecorder implements GameRecorder {
  games = new Map<string, Record<string, unknown>>()
  decisions: DecisionRecord[] = []
  voters = new Map<string, { id: string; gameId: string | null; name: string }>()
  votes: { voterId: string; gameId: string; round: number; eventId: number }[] = []
  rewards = new Map<string, number>()

  async createGame(g: { id: string; roundTypes: RoundType[] } & GameSnapshot) {
    this.games.set(g.id, { ...g })
  }
  async setMonster(gameId: string, m: object) {
    Object.assign(this.games.get(gameId) ?? {}, m)
  }
  async setName(gameId: string, name: string) {
    Object.assign(this.games.get(gameId) ?? {}, { monsterName: name })
  }
  async saveDecision(d: DecisionRecord, after: GameSnapshot) {
    this.decisions.push(d)
    Object.assign(this.games.get(d.gameId) ?? {}, after)
  }
  async finishGame(gameId: string, r: object) {
    Object.assign(this.games.get(gameId) ?? {}, r)
  }
  async abortGame(gameId: string) {
    const g = this.games.get(gameId)
    if (g && !g.result) g.aborted = true
  }
  async saveVoter(v: { id: string; gameId: string | null; name: string }) {
    this.voters.set(v.id, { ...v })
  }
  async attachVoter(voterId: string, gameId: string) {
    const v = this.voters.get(voterId)
    if (v && v.gameId === null) v.gameId = gameId
  }
  async saveVotes(v: { voterId: string; gameId: string; round: number; eventIds: number[] }) {
    for (const eventId of v.eventIds)
      this.votes.push({ voterId: v.voterId, gameId: v.gameId, round: v.round, eventId })
  }
  async saveReward(v: { voterId: string; gameId: string; rewardItemId: number }) {
    const key = `${v.voterId}:${v.gameId}`
    if (!this.rewards.has(key)) this.rewards.set(key, v.rewardItemId)
    return this.rewards.get(key)!
  }
}

export const defaultRecorder = (): GameRecorder => (db ? new PgRecorder() : new MemoryRecorder())
