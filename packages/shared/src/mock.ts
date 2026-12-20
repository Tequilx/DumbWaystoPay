// Mock states so screens can be built before the server is ready.
// Open any screen with ?mock=<phase>, e.g. /tv?mock=roundPlaying
import type { GameState, Phase } from './types.ts'
import { DEFAULT_START_MONEY } from './rules.ts'

export function emptyGameState(): GameState {
  return {
    phase: 'idle',
    gameId: null,
    round: 0,
    roundTypes: [],
    endsAt: 0,
    player: {
      monsterId: null,
      monsterName: '',
      form: 2,
      need: 50,
      money: DEFAULT_START_MONEY,
      moneyDeltaLastRound: 0,
      cosmeticIds: [],
    },
    currentEvent: null,
    voting: { round: null, pick: 2, options: [], votedCount: 0 },
    viewers: { voters: 0, tv: 0 },
    ending: null,
  }
}

const inGame = (overrides: Partial<GameState>): GameState => ({
  ...emptyGameState(),
  gameId: 'mock-game',
  roundTypes: ['message', 'call', 'message', 'call', 'message'],
  viewers: { voters: 12, tv: 1 },
  ...overrides,
  player: { ...emptyGameState().player, monsterId: 'mock-monster', ...overrides.player },
})

const in20s = () => Date.now() + 20_000

export const MOCK_STATES: Record<Phase, () => GameState> = {
  idle: () => ({ ...emptyGameState(), viewers: { voters: 3, tv: 1 } }),
  chooseItem: () => inGame({ phase: 'chooseItem' }),
  hatching: () => inGame({ phase: 'hatching' }),
  naming: () => inGame({ phase: 'naming' }),
  monsterInfo: () =>
    inGame({ phase: 'monsterInfo', player: { ...emptyGameState().player, monsterName: 'Mickey' } }),
  roundPlaying: () =>
    inGame({
      phase: 'roundPlaying',
      round: 2,
      endsAt: in20s(),
      player: {
        ...emptyGameState().player,
        monsterName: 'Mickey',
        need: 60,
        money: 6500,
        moneyDeltaLastRound: -1500,
        cosmeticIds: ['mock-crown'],
      },
      currentEvent: {
        eventId: 'mock-call-1',
        index: 0,
        category: 'call',
        title: 'เจ้าหน้าที่ธนาคารแจ้งว่าบัญชีของคุณถูกระงับ',
        callerName: 'ธนาคารกรุงเทพ',
        callerNumber: '02-123-4567',
      },
      voting: {
        round: 3,
        pick: 2,
        votedCount: 3,
        options: [
          { eventId: 'v1', title: 'ลงทุนคริปโตได้ผลตอบแทน 300% ใน 7 วัน', category: 'message' },
          { eventId: 'v2', title: 'สมัครงานออนไลน์ กดไลก์ได้เงิน', category: 'message' },
          { eventId: 'v3', title: 'ลุ้นรับ iZone ฟรี แค่โอนค่าส่ง', category: 'message' },
          { eventId: 'v4', title: 'แชร์ลูกโซ่ออมทอง ปันผลทุกสัปดาห์', category: 'message' },
          { eventId: 'v5', title: 'กู้เงินด่วน ไม่เช็คบูโร', category: 'message' },
        ],
      },
    }),
  roundSummary: () =>
    inGame({
      phase: 'roundSummary',
      round: 2,
      player: {
        ...emptyGameState().player,
        monsterName: 'Mickey',
        need: 70,
        form: 2,
        money: 5000,
        moneyDeltaLastRound: -1500,
        cosmeticIds: ['mock-crown'],
      },
    }),
  ending: () =>
    inGame({
      phase: 'ending',
      round: 5,
      player: { ...emptyGameState().player, monsterName: 'Mickey', need: 40, form: 2, money: 3200 },
      ending: { result: 'win', cardToken: 'mock-card-token' },
    }),
  card: () =>
    inGame({
      phase: 'card',
      round: 5,
      player: { ...emptyGameState().player, monsterName: 'Mickey', need: 40, form: 2, money: 3200 },
      ending: { result: 'win', cardToken: 'mock-card-token' },
    }),
}

export function isPhase(value: unknown): value is Phase {
  return typeof value === 'string' && value in MOCK_STATES
}
