# Bonus Challenges Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Question-bank CRUD on a PrimeVue DataTable with a published-only public API, a `/login` page with
role-gated `/docs/api`, and image upload to Supabase Storage shown in the Back Office table.

**Architecture:** Two new columns (`events.published`, `admins.role`) via a Drizzle migration. New Hono
OpenAPI routes in `apps/server/src/http/{admin,public,upload}.ts`; the session JWT gains `role` and its cookie
moves to path `/`. Web: new `/login` route, `/admin` rebuilt on PrimeVue (admin screens only).

**Tech Stack:** Hono + @hono/zod-openapi, Drizzle (postgres-js), Supabase Storage REST, Vue 3 + PrimeVue 4
(Aura), node:test.

**Spec:** `docs/superpowers/specs/2026-12-26-bonus-challenges-design.md`

## Global Constraints

- Colyseus stays 0.17; no Laravel/Inertia; Back Office talks to the server REST only.
- No public API returns `kind`, `effectMoney`, `effectNeed` or `dropCosmeticId`.
- Deletes are soft (`deleted_at`).
- UI text Thai; code, names, comments English. `<script setup lang="ts">`.
- Service role key server-only (never in apps/web or `VITE_*`).
- Upload: png, jpeg, webp, gif only; ≤ 5 MB; path `uploads/<uuid>.<ext>`.
- Public routes rate-limited 60/min/IP.
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` +
  `Claude-Session: https://claude.ai/code/session_01SVNkkwo2WVGtGsNs7ryCFs`.

## Review Focus

- Old cookies (path `/api`, no `role`) after deploy: a JWT without `role` is an invalid session, so the user
  logs in again instead of getting the wrong rights. Test in Task 2.
- Editing a scam question to good must clear `dropCosmeticId` (else check constraint 500) → validation returns
  400 with a Thai-readable message, not 500. Test in Task 3.
- `PUT`/`DELETE` on an id that is soft-deleted or missing → 404. Test in Task 3.
- Upload without Storage configured → 503 `storage is off`, not a crash. Test in Task 4.
- Search text with `%`/`_` on the public API is escaped like the admin list. Test in Task 3.

---

### Task 1: Schema columns, seed and admin:create role

**Files:**
- Modify: `apps/server/src/db/schema.ts`, `apps/server/src/db/seed.ts`, `apps/server/src/db/create-admin.ts`,
  `packages/shared/src/content.ts`, `packages/shared/src/content.test.ts`
- Create: `apps/server/drizzle/0002_*.sql` (generated)

**Interfaces:**
- Produces: `adminRole = pgEnum('admin_role', ['admin','staff'])`; `admins.role` (not null, default `'admin'`);
  `events.published` (boolean not null default true); `EventContent.published: boolean` (default true);
  `EventInput` = `EventContent` without `id` (exported from `@dwtp/shared/content`) for the admin API.

- [ ] Step 1: test in content.test.ts — `EventContent.parse({...scamEvent})` has `published === true`;
  `EventInput.safeParse({kind:'good', dropCosmeticId: 3, ...})` fails; `EventInput.safeParse({category:'message',
  callerName:'x', ...})` fails (callerName only for calls).
- [ ] Step 2: `pnpm --filter @dwtp/shared test` → FAIL.
- [ ] Step 3: add fields/refinements; schema columns; `pnpm --filter @dwtp/server db:generate`.
- [ ] Step 4: `create-admin.ts` accepts optional 3rd arg `admin|staff` (default admin), upserts role.
- [ ] Step 5: shared tests PASS; migrate + seed + `admin:create a@x.com password1 staff` on local Postgres OK.
- [ ] Step 6: commit.

### Task 2: Session role, cookie path, docs gate

**Files:**
- Modify: `apps/server/src/http/session.ts`, `apps/server/src/http/admin.ts` (login/me), `apps/server/src/http/app.ts`
- Create: `apps/server/src/http/docsGate.test.ts`; server `test` script `node --test --experimental-strip-types src/**/*.test.ts`

**Interfaces:**
- Produces: `AdminSession { adminId: string; email: string; role: 'admin' | 'staff' }`;
  `requireRole(role)` middleware; `/api/admin/me` → `{ email, role }`; cookie path `/`.
- Docs gate on `/docs/api*` and `/api/openapi.json`: no session → 302 `/login?next=/docs/api`
  (openapi.json → 401 JSON); staff → 403 (Thai HTML / JSON); admin → served.

- [ ] Step 1: tests with `startSession` on a fake context or a signed token cookie and `app.request`:
  no cookie → 302 to `/login?next=/docs/api`; staff token → 403; admin token → 200; token without role → 302.
- [ ] Step 2: run → FAIL. Step 3: implement. Step 4: PASS. Step 5: commit.

### Task 3: Events CRUD + public list

**Files:**
- Modify: `apps/server/src/http/admin.ts`, `apps/server/src/http/public.ts`
- Create: `apps/server/src/http/events.test.ts` (runs against `TEST_DATABASE_URL`, skipped when unset)

**Interfaces:**
- `GET /api/admin/events` adds query `published?: 'true'|'false'`; rows add `published`, `callerImageUrl`, `audioUrl`.
- `POST /api/admin/events` body `EventInput` → 201 `AdminEvent`; 400 `{error}` on invalid; unknown cosmetic → 400.
- `PUT /api/admin/events/{id}` body `EventInput` → 200; 404 missing/deleted.
- `DELETE /api/admin/events/{id}` → 200 `{ok:true}` (sets deletedAt); 404 missing.
- `GET /api/admin/cosmetics` → `{ data: {id, name, category}[] }` (not deleted).
- `GET /api/events?search&page` (rate 60) → `{ data: {id,title,category}[], total, page, perPage }`, published
  and not deleted only.

- [ ] Step 1: tests (local Postgres, seeded): create → appears in admin list; update scam→good without
  clearing cosmetic → 400; delete → gone from both lists, PUT after delete → 404; unpublished not in public list;
  public row keys exactly `['category','id','title']`; search `%` returns 0 rows.
- [ ] Step 2: FAIL. Step 3: implement. Step 4: PASS. Step 5: commit.

### Task 4: Upload to Supabase Storage

**Files:**
- Create: `apps/server/src/http/upload.ts`, `apps/server/src/storage.ts`, `apps/server/src/storage.test.ts`
- Modify: `apps/server/src/http/admin.ts` (mount), `docs/supabase.md` (bucket steps), `docs/render.md` (env)

**Interfaces:**
- `uploadImage(file: File): Promise<{ url: string }>` in storage.ts — `POST ${SUPABASE_URL}/storage/v1/object/${bucket}/uploads/<uuid>.<ext>`
  with `Authorization: Bearer <service key>`, `x-upsert: false`, content-type of the file; returns
  `${SUPABASE_URL}/storage/v1/object/public/${bucket}/uploads/<uuid>.<ext>`.
- `POST /api/admin/upload` multipart `file` → 201 `{url}`; 400 wrong type / >5 MB; 503 storage off; 502 Storage error.

- [ ] Step 1: tests with `globalThis.fetch` stubbed: correct URL/headers; `.exe` → 400; 6 MB → 400; no env → 503.
- [ ] Step 2: FAIL. Step 3: implement. Step 4: PASS. Step 5: commit.

### Task 5: Web — /login, PrimeVue admin table, form, upload

**Files:**
- Modify: `apps/web/package.json` (primevue, @primeuix/themes, primeicons), `apps/web/src/main.ts` (PrimeVue
  only via the admin screen plugin install is fine globally), `apps/web/src/router/index.ts` (`/login`),
  `apps/web/src/lib/api.ts`, `apps/web/src/screens/admin/*`
- Create: `apps/web/src/screens/admin/LoginScreen.vue`, `AdminEventForm.vue`

**Interfaces:**
- api.ts adds `createEvent(input)`, `updateEvent(id,input)`, `deleteEvent(id)`, `adminCosmetics()`,
  `uploadImage(file) → {url}`, `publicEvents(query)`; `me()` returns `{email, role}`.
- `/login?next=` → on success `location.assign(next ?? '/admin')` (full load so `/docs/api` works).
- `/admin` without session → `router.replace('/login?next=/admin')`.

- [ ] Step 1: Playwright script (prod build, local Postgres): login at /login → /admin shows 10 rows with
  thumbnails column; add a question with an uploaded image (Storage stubbed by a local fake endpoint via
  `SUPABASE_URL`) → row visible; edit title → updated; delete after confirm → gone; staff login → /docs/api 403;
  admin → Swagger loads.
- [ ] Step 2: implement. Step 3: script passes; `pnpm typecheck lint format:check build` pass. Step 4: commit.

### Task 6: Docs, Figma, PR

- [ ] AGENTS.md sections 7/8 (new routes, columns, role); FigJam Backend board rows for `published`, `role`.
- [ ] Push `backend`, open PR → main, subscribe, give Kaiwhan manual steps (bucket, env, Render).
