// Game rules. The server is the only place that runs these; screens only display state.
// See AGENTS.md section 5.
import type { Decision, EndingResult, EventKind, MonsterForm, RoundType } from './types.ts'

export const TOTAL_ROUNDS = 5
export const DEFAULT_START_MONEY = 8000
export const DEFAULT_BASE_NEED = 50
export const DEFAULT_NEED_STEP = 10
export const NEED_MIN = 0
export const NEED_MAX = 100

/** Round 1: 2 scam messages + 1 good message, no voting. */
export const ROUND1_SCAM_MESSAGES = 2
/** Message rounds always show 3 messages. */
export const MESSAGES_PER_ROUND = 3
/** Rounds 2-5 contain this many call rounds; the rest are message rounds. */
export const CALL_ROUNDS = 2

export const VOTE_OPTIONS = { message: 5, call: 3 } as const satisfies Record<RoundType, number>
export const VOTE_PICK = { message: 2, call: 1 } as const satisfies Record<RoundType, 1 | 2>

/** Seconds the server holds a seat after a disconnect. */
export const RECONNECT_SECONDS = { ipad: 120, voter: 60, tv: 60 } as const
/** No action for this long closes the game and returns to idle. */
export const IDLE_TIMEOUT_SECONDS = 180

export const EMOJI_COOLDOWN_MS = 1000
export const TV_MAX_FLOATING_EMOJI = 15

export const NAME_MAX_LENGTH = 12

export function clampNeed(need: number): number {
  return Math.min(NEED_MAX, Math.max(NEED_MIN, need))
}

/** 0-29 -> 1, 30-79 -> 2, 80-99 -> 3, 100 -> 4 */
export function formForNeed(need: number): MonsterForm {
  const n = clampNeed(need)
  if (n >= 100) return 4
  if (n >= 80) return 3
  if (n >= 30) return 2
  return 1
}

/** special = 0, win < 50, lose >= 50 */
export function endingForNeed(need: number): EndingResult {
  const n = clampNeed(need)
  if (n === 0) return 'special'
  if (n < 50) return 'win'
  return 'lose'
}

/**
 * Decision used when the timer runs out:
 * calls and good messages count as reject, scam messages count as accept.
 */
export function timeoutDecision(category: RoundType, kind: EventKind): Decision {
  if (category === 'call') return 'reject'
  return kind === 'scam' ? 'accept' : 'reject'
}

export interface DecisionEffect {
  needDelta: number
  moneyDelta: number
  /** True when the event's cosmetic should be put on the monster. */
  dropsCosmetic: boolean
}

/**
 * | event | accept                           | reject   |
 * | scam  | need +step, money +effect, drop  | need -step |
 * | good  | need -step, money +effect        | no change |
 */
export function decisionEffect(
  kind: EventKind,
  decision: Decision,
  effectMoney: number,
  effectNeed: number | null | undefined,
): DecisionEffect {
  const step = effectNeed ?? DEFAULT_NEED_STEP
  if (kind === 'scam') {
    return decision === 'accept'
      ? { needDelta: step, moneyDelta: effectMoney, dropsCosmetic: true }
      : { needDelta: -step, moneyDelta: 0, dropsCosmetic: false }
  }
  return decision === 'accept'
    ? { needDelta: -step, moneyDelta: effectMoney, dropsCosmetic: false }
    : { needDelta: 0, moneyDelta: 0, dropsCosmetic: false }
}

export type RandomFn = () => number

function shuffle<T>(items: readonly T[], random: RandomFn): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/** Round 1 is always 'message'; rounds 2-5 get 2 calls and 2 messages in random order. */
export function randomRoundTypes(random: RandomFn = Math.random): RoundType[] {
  const rest: RoundType[] = shuffle(['call', 'call', 'message', 'message'], random)
  return ['message', ...rest]
}

/**
 * Pick the winning options: top `pick` by vote count, ties broken randomly,
 * and a random pick when nobody voted.
 */
export function tallyVotes(
  optionIds: readonly string[],
  votes: readonly string[],
  pick: number,
  random: RandomFn = Math.random,
): string[] {
  const counts = new Map(optionIds.map((id) => [id, 0]))
  for (const id of votes) {
    if (counts.has(id)) counts.set(id, counts.get(id)! + 1)
  }
  // Shuffle first so the stable sort breaks ties randomly.
  return shuffle(optionIds, random)
    .sort((a, b) => counts.get(b)! - counts.get(a)!)
    .slice(0, pick)
}

export { shuffle }
