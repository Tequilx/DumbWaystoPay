// Colyseus schema for the `stage` room. Mirrors GameState in @dwtp/shared.
// Field names must stay identical to the shared type: screens read state.toJSON() as GameState.
import { ArraySchema, Schema, type } from '@colyseus/schema'
import type { MonsterForm, Phase, RoundType } from '@dwtp/shared'
import { DEFAULT_BASE_NEED, DEFAULT_START_MONEY, formForNeed } from '@dwtp/shared'

export class PlayerSchema extends Schema {
  @type('string') monsterId: string | null = null
  @type('string') monsterName = ''
  @type('uint8') form: MonsterForm = formForNeed(DEFAULT_BASE_NEED)
  @type('uint8') need = DEFAULT_BASE_NEED
  @type('int32') money = DEFAULT_START_MONEY
  @type('int32') moneyDeltaLastRound = 0
  @type(['string']) cosmeticIds = new ArraySchema<string>()
}

export class CurrentEventSchema extends Schema {
  @type('string') eventId = ''
  @type('uint8') index = 0
  @type('string') category: RoundType = 'message'
  @type('string') title = ''
  @type('string') callerName?: string
  @type('string') callerNumber?: string
  @type('string') audioUrl?: string
}

export class VoteOptionSchema extends Schema {
  @type('string') eventId = ''
  @type('string') title = ''
  @type('string') category: RoundType = 'message'
}

export class VotingSchema extends Schema {
  /** 0 on the wire means null (schema numbers cannot be null). Use votingRound() to read. */
  @type('uint8') round = 0
  @type('uint8') pick: 1 | 2 = 2
  @type([VoteOptionSchema]) options = new ArraySchema<VoteOptionSchema>()
  @type('uint16') votedCount = 0
}

export class ViewersSchema extends Schema {
  @type('uint16') voters = 0
  @type('uint8') tv = 0
}

export class EndingSchema extends Schema {
  @type('string') result: 'win' | 'lose' | 'special' = 'lose'
  @type('string') cardToken = ''
}

export class StageState extends Schema {
  @type('string') phase: Phase = 'idle'
  @type('string') gameId: string | null = null
  @type('uint8') round = 0
  @type(['string']) roundTypes = new ArraySchema<RoundType>()
  /** ms epoch; float64 because epoch ms does not fit in int32. */
  @type('float64') endsAt = 0
  @type(PlayerSchema) player = new PlayerSchema()
  @type(CurrentEventSchema) currentEvent?: CurrentEventSchema
  @type(VotingSchema) voting = new VotingSchema()
  @type(ViewersSchema) viewers = new ViewersSchema()
  @type(EndingSchema) ending?: EndingSchema
}
