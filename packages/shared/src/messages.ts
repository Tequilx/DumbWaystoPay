// Message names and payloads. Screens use these names only, never string literals.
// See AGENTS.md section 7.
import type { Decision } from './types.ts'

// ---- client -> server ---------------------------------------------------

export interface ClientMessages {
  startGame: Record<string, never>
  chooseItem: { itemId: string }
  hatched: Record<string, never>
  setName: { name: string }
  next: Record<string, never>
  decide: { eventId: string; decision: Decision }
  endGame: Record<string, never>
  vote: { round: number; eventIds: string[] }
  emoji: { emojiId: string }
  spinReward: Record<string, never>
}
export type ClientMessageType = keyof ClientMessages

/** Which role may send each message. The server enforces this. */
export const CLIENT_MESSAGE_ROLE = {
  startGame: 'ipad',
  chooseItem: 'ipad',
  hatched: 'ipad',
  setName: 'ipad',
  next: 'ipad',
  decide: 'ipad',
  endGame: 'ipad',
  vote: 'voter',
  emoji: 'voter',
  spinReward: 'voter',
} as const satisfies Record<ClientMessageType, 'ipad' | 'voter'>

// ---- server -> client (for animations; state stays the source of truth) --

export interface ServerMessages {
  decisionResult: {
    eventId: string
    decision: Decision
    byTimeout: boolean
    wasScam: boolean
    moneyDelta: number
    needDelta: number
    cosmeticId?: string
  }
  voteCast: { voterName: string; round: number }
  voteResult: { round: number; eventIds: string[] }
  emoji: { voterName: string; emojiId: string }
  reward: { rewardItemId: string; name: string; imageUrl: string }
  error: { code: ErrorCode; message: string }
}
export type ServerMessageType = keyof ServerMessages

export const ERROR_CODES = [
  'NAME_INVALID',
  'ALREADY_VOTED',
  'NOT_KIOSK',
  'WRONG_ROLE',
  'WRONG_PHASE',
  'ALREADY_DECIDED',
  'VOTE_INVALID',
  'RATE_LIMITED',
  'GAME_BUSY',
  /** chooseItem: the item does not exist, was deleted, or its monster was deleted. */
  'ITEM_INVALID',
] as const
export type ErrorCode = (typeof ERROR_CODES)[number]
