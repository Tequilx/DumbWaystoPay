// Which events a round shows and which a vote offers. Pure: the random source is passed in.
import {
  MESSAGES_PER_ROUND,
  ROUND1_SCAM_MESSAGES,
  type RandomFn,
  type RoundType,
  shuffle,
  VOTE_OPTIONS,
  VOTE_PICK,
} from '@dwtp/shared'
import type { GameEvent } from './content.ts'

export interface RoundEvent {
  event: GameEvent
  source: 'vote' | 'random'
}

const pool = (
  events: readonly GameEvent[],
  used: ReadonlySet<number>,
  kind: GameEvent['kind'],
  category: RoundType,
) => events.filter((e) => e.kind === kind && e.category === category && !used.has(e.id))

/** Round 1: 2 scam messages + 1 good message, in random order. */
export function pickRound1(
  events: readonly GameEvent[],
  used: ReadonlySet<number>,
  random: RandomFn,
): RoundEvent[] {
  const scams = shuffle(pool(events, used, 'scam', 'message'), random).slice(
    0,
    ROUND1_SCAM_MESSAGES,
  )
  const good = shuffle(pool(events, used, 'good', 'message'), random).slice(
    0,
    MESSAGES_PER_ROUND - scams.length,
  )
  return shuffle(
    [...scams, ...good].map((event) => ({ event, source: 'random' as const })),
    random,
  )
}

/**
 * Rounds 2-5: the vote winners (top 2 messages or top 1 call), plus one random good message
 * in message rounds, in random order. Missing winners are filled with random scams.
 */
export function pickVotedRound(
  type: RoundType,
  winners: readonly GameEvent[],
  events: readonly GameEvent[],
  used: ReadonlySet<number>,
  random: RandomFn,
): RoundEvent[] {
  const picked: RoundEvent[] = winners.map((event) => ({ event, source: 'vote' }))
  const taken = new Set([...used, ...winners.map((w) => w.id)])
  // No vote was held (or it had too few options): fill with random scams of this type.
  const missing = VOTE_PICK[type] - picked.length
  if (missing > 0) {
    const extra = shuffle(pool(events, taken, 'scam', type), random).slice(0, missing)
    for (const event of extra) {
      picked.push({ event, source: 'random' })
      taken.add(event.id)
    }
  }
  if (type === 'message') {
    const good = shuffle(pool(events, taken, 'good', 'message'), random).slice(
      0,
      MESSAGES_PER_ROUND - picked.length,
    )
    picked.push(...good.map((event) => ({ event, source: 'random' as const })))
  }
  return shuffle(picked, random)
}

/** Vote options for a round: scam events of its type that the game has not used yet. */
export function pickVoteOptions(
  type: RoundType,
  events: readonly GameEvent[],
  used: ReadonlySet<number>,
  random: RandomFn,
): GameEvent[] {
  return shuffle(pool(events, used, 'scam', type), random).slice(0, VOTE_OPTIONS[type])
}
