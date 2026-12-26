// One Node process serves REST (/api), Colyseus (matchmaking + WebSocket) and, in production,
// the built web app. One origin means one tunnel in dev and one Caddy site on the server.
import path from 'node:path'
import { Server, matchMaker } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import { getRequestListener } from '@hono/node-server'
import express from 'express'
import { env } from './env.ts'
import { api, docsApp } from './http/app.ts'
import { STAGE_ROOM, StageRoom } from './rooms/StageRoom.ts'

const honoListener = getRequestListener(api.fetch)
const docsListener = getRequestListener(docsApp.fetch)

const server = new Server({
  transport: new WebSocketTransport({ pingInterval: 5000, pingMaxRetries: 3 }),
  greet: false,
  express: (app) => {
    app.use((req, res, next) => {
      if (req.url.startsWith('/api/') || req.url === '/api') return void honoListener(req, res)
      // API docs page; checked before the web app's SPA fallback below.
      if (req.path === '/docs/api' || req.path.startsWith('/docs/api/'))
        return void docsListener(req, res)
      next()
    })
    if (env.WEB_DIST_DIR) {
      const dist = path.resolve(env.WEB_DIST_DIR)
      app.use(express.static(dist))
      // SPA fallback for /ipad, /tv, /vote, /admin, /card/:token
      app.get(/^\/(?!api\/|matchmake\/|docs\/api(?:$|\/)).*/, (_req, res) =>
        res.sendFile(path.join(dist, 'index.html')),
      )
    }
  },
})

server.define(STAGE_ROOM, StageRoom)

await server.listen(env.PORT)
// The stage room stays open for the whole event; clients join it, never create it.
await matchMaker.createRoom(STAGE_ROOM, {})
console.log(`[server] listening on :${env.PORT} (stage room ready)`)
console.log(
  env.DATABASE_URL
    ? `[server] database: configured (${new URL(env.DATABASE_URL).host})`
    : '[server] database: off (DATABASE_URL is empty in apps/server/.env)',
)
