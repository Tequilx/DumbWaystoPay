// REST API (Hono + OpenAPI). Mounted under /api on the same HTTP server as Colyseus.
// See AGENTS.md section 7 (REST). Docs: /docs/api (Swagger UI), spec: /api/openapi.json.
import { OpenAPIHono } from '@hono/zod-openapi'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { env } from '../env.ts'
import { adminRoutes } from './admin.ts'
import { publicRoutes } from './public.ts'
import { readSession, SESSION_COOKIE } from './session.ts'

export const api = new OpenAPIHono().basePath('/api')

if (env.CORS_ORIGINS.length > 0) {
  api.use('*', cors({ origin: env.CORS_ORIGINS, credentials: true }))
}

api.route('/', publicRoutes)
api.route('/admin', adminRoutes)

// Monster card data for /card/:token (public, token is hard to guess).
api.get('/card/:token', (c) => {
  // TODO(Kaiwhan): look up games.cardToken
  return c.json({ error: 'not implemented' }, 501)
})

api.get('/voter-card/:gameId/:voterId', (c) => {
  // TODO(Kaiwhan): voter_rewards + reward_items
  return c.json({ error: 'not implemented' }, 501)
})

api.openAPIRegistry.registerComponent('securitySchemes', 'cookieAuth', {
  type: 'apiKey',
  in: 'cookie',
  name: SESSION_COOKIE,
  description: 'Log in with POST /api/admin/login first; the browser then sends this cookie.',
})
// API docs are for admins only (the Laravel Gate 'viewApiDocs' equivalent).
api.use('/openapi.json', async (c, next) => {
  const admin = await readSession(c)
  if (!admin) return c.json({ error: 'unauthorized' }, 401)
  if (admin.role !== 'admin') return c.json({ error: 'forbidden' }, 403)
  await next()
})
api.doc('/openapi.json', {
  openapi: '3.0.0',
  info: {
    title: 'Dumb Ways to Pay API',
    version: '1.0.0',
    description:
      'Public endpoints need no login (60 requests/min per IP). Admin endpoints need ' +
      'POST /api/admin/login first. This document is visible to role admin only.',
  },
})

// --- /docs/api: Swagger UI, self-hosted (no CDN) -------------------------------

const swaggerDir = path.dirname(
  createRequire(import.meta.url).resolve('swagger-ui-dist/package.json'),
)
const swaggerAsset = (file: string) => readFileSync(path.join(swaggerDir, file))
const swaggerCss = swaggerAsset('swagger-ui.css')
const swaggerJs = swaggerAsset('swagger-ui-bundle.js')
const docsHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Dumb Ways to Pay API</title>
    <link rel="stylesheet" href="/docs/api/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/api/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({ url: '/api/openapi.json', dom_id: '#swagger-ui', withCredentials: true })
    </script>
  </body>
</html>`

const forbiddenHtml = `<!doctype html>
<html lang="th"><head><meta charset="utf-8" /><title>ไม่มีสิทธิ์</title></head>
<body style="font-family: sans-serif; padding: 2rem">
  <h1>ไม่มีสิทธิ์เปิดเอกสาร API</h1>
  <p>เอกสาร API เปิดได้เฉพาะบัญชีที่มีสิทธิ์ admin</p>
  <p><a href="/admin">กลับไป Back Office</a></p>
</body></html>`

/** Served by index.ts at /docs/api, outside /api so it is a normal page. */
export const docsApp = new Hono()
docsApp.get('/docs/api', async (c) => {
  const admin = await readSession(c)
  if (!admin) return c.redirect('/login?next=/docs/api', 302)
  if (admin.role !== 'admin') return c.html(forbiddenHtml, 403)
  return c.html(docsHtml)
})
docsApp.get('/docs/api/swagger-ui.css', (c) =>
  c.body(swaggerCss, 200, { 'Content-Type': 'text/css', 'Cache-Control': 'public, max-age=86400' }),
)
docsApp.get('/docs/api/swagger-ui-bundle.js', (c) =>
  c.body(swaggerJs, 200, {
    'Content-Type': 'text/javascript',
    'Cache-Control': 'public, max-age=86400',
  }),
)

export type Api = typeof api
