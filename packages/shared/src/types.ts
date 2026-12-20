// Data contract shared by server and every screen. See AGENTS.md section 7.
// Changing anything here is a contract change: ask Kaiwhan first.

export type Role = 'ipad' | 'tv' | 'voter'

export type Phase =
  | 'idle' // TV waiting screen, iPad home/tutorial/intro (client-side only)
  | 'chooseItem' // pick 1 of 4 desire items
  | 'hatching' // tap the egg until it hatches
  | 'naming' // name the monster
  | 'monsterInfo' // monster details; TV switches to the live screen from here
  | 'roundPlaying' // playing round `round` (1-5)
  | 'roundSummary' // round summary
  | 'ending' // outro + money count-up + overall summary
  | 'card' // monster card + QR

export type RoundType = 'message' | 'call'
export type EventKind = 'scam' | 'good'
export type Decision = 'accept' | 'reject'
export type EndingResult = 'win' | 'lose' | 'special'
export type MonsterForm = 1 | 2 | 3 | 4

export const COSMETIC_CATEGORIES = [
  'head',
  'face',
  'back',
  'accessory',
  'weapon',
  'pet',
  'prop',
  'rug',
] as const
export type CosmeticCategory = (typeof COSMETIC_CATEGORIES)[number]

export interface PlayerState {
  /** Template monster from the chosen desire item. */
  monsterId: string | null
  monsterName: string
  form: MonsterForm
  /** 0-100 */
  need: number
  money: number
  /** Shown on TV. */
  moneyDeltaLastRound: number
  cosmeticIds: string[]
}

export interface CurrentEvent {
  eventId: string
  /** 0-2 in a message round, 0 in a call round. */
  index: number
  category: RoundType
  title: string
  callerName?: string
  callerNumber?: string
  audioUrl?: string
}

export interface VoteOption {
  eventId: string
  title: string
  category: RoundType
}

export interface VotingState {
  /** Round currently open for voting (2-5), or null. */
  round: number | null
  /** How many options each voter must pick: 2 for message, 1 for call. */
  pick: 1 | 2
  options: VoteOption[]
  votedCount: number
}

/**
 * Every role sees the same state. It must never reveal which event is a scam
 * before the player decides.
 */
export interface GameState {
  phase: Phase
  gameId: string | null
  /** 0 before the game starts, then 1-5. */
  round: number
  /** Length 5, [0] is always 'message'. Empty before a game starts. */
  roundTypes: RoundType[]
  /** ms epoch when the current event/phase ends, 0 = no countdown. */
  endsAt: number
  player: PlayerState
  currentEvent: CurrentEvent | null
  voting: VotingState
  viewers: { voters: number; tv: number }
  ending: { result: EndingResult; cardToken: string } | null
}

// ---- join options -------------------------------------------------------

export type JoinOptions =
  { role: 'ipad'; kioskToken: string } | { role: 'tv' } | { role: 'voter'; voterName: string }
