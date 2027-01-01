// Plays the room over real WebSockets: a Colyseus server on a random port and @colyseus/sdk
// clients, with in-memory content and recorder (no database needed).
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, test } from 'node:test'
import { matchMaker, Server } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import { Client, type Room } from '@colyseus/sdk'
import type { ServerMessages } from '@dwtp/shared'
import { env } from '../env.ts'
import { contentFromJson, type GameContent } from '../game/content.ts'
import { MemoryRecorder } from '../game/recorder.ts'
import { STAGE_ROOM, StageRoom } from './StageRoom.ts'

let server: Server
let url = ''
let stage: StageRoom
let recorder: MemoryRecorder
let content: GameContent
const rooms: Room[] = []

before(async () => {
  env.KIOSK_TOKENS.push('test-kiosk')
  server = new Server({ transport: new WebSocketTransport(), greet: false })
  server.define(STAGE_ROOM, StageRoom)
  await server.listen(0)
  const port = (server.transport.server!.address() as AddressInfo).port
  url = `http://127.0.0.1:${port}`
  const listing = await matchMaker.createRoom(STAGE_ROOM, {})
  stage = matchMaker.getLocalRoomById(listing.roomId) as StageRoom
})

after(async () => {
  await leaveAll()
  stage.resetToIdle()
  await server.gracefullyShutdown(false).catch(() => {})
})

beforeEach(async () => {
  await leaveAll()
  stage.resetToIdle()
  content = contentFromJson()
  recorder = new MemoryRecorder()
  StageRoom.deps = { loadContent: async () => content, recorder, random: Math.random }
})

/** leave() never settles on a room that already left, so do not wait on it for long. */
async function leaveAll() {
  const wait = (r: Room) =>
    Promise.race([r.leave().catch(() => {}), new Promise((ok) => setTimeout(ok, 200))])
  await Promise.all(rooms.splice(0).map(wait))
}

async function join(options: object): Promise<Room> {
  const room = await new Client(url).join(STAGE_ROOM, options)
  rooms.push(room)
  return room
}

/** Resolves on the next message of this type. */
function next<K extends keyof ServerMessages>(room: Room, type: K): Promise<ServerMessages[K]> {
  return new Promise((resolve) => {
    const off = room.onMessage(type, (m: ServerMessages[K]) => {
      off()
      resolve(m)
    })
  })
}

async function until(check: () => boolean, ms = 3000) {
  const end = Date.now() + ms
  while (!check()) {
    if (Date.now() > end) throw new Error('timed out waiting')
    await new Promise((r) => setTimeout(r, 10))
  }
}

const s = () => stage.state

async function playToRound1(ipad: Room) {
  ipad.send('startGame', {})
  await until(() => s().phase === 'chooseItem')
  ipad.send('chooseItem', { itemId: String(content.items[0]!.id) })
  await until(() => s().phase === 'hatching')
  ipad.send('hatched', {})
  await until(() => s().phase === 'naming')
  ipad.send('setName', { name: 'มอนทดสอบ' })
  await until(() => s().phase === 'monsterInfo')
  ipad.send('next', {})
  await until(() => s().phase === 'roundPlaying')
}

test('iPad plays round 1 while 2 voters pick round 2; round 2 uses the voted events', async () => {
  const ipad = await join({ role: 'ipad', kioskToken: 'test-kiosk' })
  const tv = await join({ role: 'tv' })
  const v1 = await join({ role: 'voter', voterName: 'เอ' })
  const v2 = await join({ role: 'voter', voterName: 'บี' })

  await playToRound1(ipad)
  const item = content.items[0]!
  const monster = content.monsters.find((m) => m.id === item.monsterId)!
  assert.equal(s().player.monsterId, String(monster.id))
  assert.equal(s().player.money, content.settings.startMoney)
  assert.equal(s().round, 1)
  assert.ok(s().endsAt > Date.now())

  // Voting for round 2 is open while round 1 plays.
  assert.equal(s().voting.round, 2)
  const type2 = s().roundTypes[1]!
  assert.equal(s().voting.pick, type2 === 'message' ? 2 : 1)
  const options = s().voting.options.map((o) => o.eventId)
  assert.equal(options.length, type2 === 'message' ? 5 : 3)
  const chosen = options.slice(0, s().voting.pick)

  const casts: ServerMessages['voteCast'][] = []
  tv.onMessage('voteCast', (m: ServerMessages['voteCast']) => casts.push(m))
  v1.send('vote', { round: 2, eventIds: chosen })
  v2.send('vote', { round: 2, eventIds: chosen })
  await until(() => s().voting.votedCount === 2)

  // A second vote from the same voter is refused.
  const err = next(v1, 'error')
  v1.send('vote', { round: 2, eventIds: chosen })
  assert.equal((await err).code, 'ALREADY_VOTED')

  // Play round 1: 3 message events.
  const round1Ids: string[] = []
  const voteResult = next(tv, 'voteResult')
  for (let i = 0; i < 3; i++) {
    const ev = s().currentEvent!
    assert.equal(ev.index, i)
    assert.equal(ev.category, 'message')
    round1Ids.push(ev.eventId)
    const result = next(ipad, 'decisionResult')
    ipad.send('decide', { eventId: ev.eventId, decision: 'reject' })
    const r = await result
    assert.equal(r.eventId, ev.eventId)
    assert.equal(r.byTimeout, false)
  }
  await until(() => s().phase === 'roundSummary')
  assert.deepEqual([...(await voteResult).eventIds].sort(), [...chosen].sort())
  assert.equal(s().voting.round, 0)
  assert.equal(casts.length, 2)
  assert.equal(new Set(round1Ids).size, 3)

  // Round 2 holds the voted events, never one from round 1.
  ipad.send('next', {})
  await until(() => s().phase === 'roundPlaying' && s().round === 2)
  const shown = new Set<string>()
  const count = type2 === 'message' ? 3 : 1
  for (let i = 0; i < count; i++) {
    const ev = s().currentEvent!
    shown.add(ev.eventId)
    const done = next(ipad, 'decisionResult')
    ipad.send('decide', { eventId: ev.eventId, decision: 'accept' })
    await done
  }
  for (const id of chosen) assert.ok(shown.has(id), `voted event ${id} is played in round 2`)
  for (const id of round1Ids) assert.ok(!shown.has(id))

  await stage.flushWrites()
  const game = recorder.games.get(s().gameId!)!
  assert.equal(game.monsterId, monster.id)
  assert.equal(recorder.decisions.length, 3 + count)
  assert.ok(
    recorder.decisions.filter((d) => d.round === 2 && d.source === 'vote').length === chosen.length,
  )
  assert.equal(recorder.votes.length, chosen.length * 2)
  assert.equal([...recorder.voters.values()].filter((v) => v.gameId === s().gameId).length, 2)
})

test('the same event cannot be decided twice', async () => {
  const ipad = await join({ role: 'ipad', kioskToken: 'test-kiosk' })
  await playToRound1(ipad)
  const first = s().currentEvent!.eventId
  const result = next(ipad, 'decisionResult')
  ipad.send('decide', { eventId: first, decision: 'accept' })
  await result
  const err = next(ipad, 'error')
  ipad.send('decide', { eventId: first, decision: 'accept' })
  assert.equal((await err).code, 'ALREADY_DECIDED')
})

test('a timeout decides for the player: scam message = accept, good message = reject', async () => {
  content.settings.decisionSeconds = 0.2
  const ipad = await join({ role: 'ipad', kioskToken: 'test-kiosk' })
  const results: ServerMessages['decisionResult'][] = []
  ipad.onMessage('decisionResult', (m: ServerMessages['decisionResult']) => results.push(m))
  await playToRound1(ipad)
  await until(() => s().phase === 'roundSummary' && results.length === 3)
  for (const r of results) {
    assert.equal(r.byTimeout, true)
    assert.equal(r.decision, r.wasScam ? 'accept' : 'reject')
  }
  assert.equal(results.filter((r) => r.wasScam).length, 2)
})

test('an unknown item is refused with ITEM_INVALID', async () => {
  const ipad = await join({ role: 'ipad', kioskToken: 'test-kiosk' })
  ipad.send('startGame', {})
  await until(() => s().phase === 'chooseItem')
  const err = next(ipad, 'error')
  ipad.send('chooseItem', { itemId: '99999' })
  assert.equal((await err).code, 'ITEM_INVALID')
  assert.equal(s().phase, 'chooseItem')
})

test('a vote with the wrong number of picks or a foreign option is refused', async () => {
  const ipad = await join({ role: 'ipad', kioskToken: 'test-kiosk' })
  const v = await join({ role: 'voter', voterName: 'ซี' })
  await playToRound1(ipad)
  const err1 = next(v, 'error')
  v.send('vote', { round: 2, eventIds: ['99999'] })
  assert.equal((await err1).code, 'VOTE_INVALID')
  const err2 = next(v, 'error')
  v.send('vote', { round: 3, eventIds: [s().voting.options[0]!.eventId] })
  assert.equal((await err2).code, 'VOTE_INVALID')
  assert.equal(s().voting.votedCount, 0)
})

test('a failing database never stalls the game', async () => {
  const fail = async () => {
    throw new Error('db down')
  }
  StageRoom.deps.recorder = Object.assign(new MemoryRecorder(), {
    createGame: fail,
    setMonster: fail,
    saveDecision: fail,
  })
  const quiet = console.error
  console.error = () => {}
  try {
    const ipad = await join({ role: 'ipad', kioskToken: 'test-kiosk' })
    await playToRound1(ipad)
    const result = next(ipad, 'decisionResult')
    ipad.send('decide', { eventId: s().currentEvent!.eventId, decision: 'reject' })
    await result
    assert.equal(s().currentEvent!.index, 1)
    await stage.flushWrites()
  } finally {
    console.error = quiet
  }
})

test('a voter who leaves and joins again under the same name cannot vote twice', async () => {
  const ipad = await join({ role: 'ipad', kioskToken: 'test-kiosk' })
  const v = await join({ role: 'voter', voterName: 'ดี' })
  await playToRound1(ipad)
  const pick = s()
    .voting.options.slice(0, s().voting.pick)
    .map((o) => o.eventId)
  v.send('vote', { round: 2, eventIds: pick })
  await until(() => s().voting.votedCount === 1)
  await v.leave()
  const again = await join({ role: 'voter', voterName: 'ดี' })
  const err = next(again, 'error')
  again.send('vote', { round: 2, eventIds: pick })
  assert.equal((await err).code, 'ALREADY_VOTED')
})
