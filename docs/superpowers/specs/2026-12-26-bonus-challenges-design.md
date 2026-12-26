# Bonus challenges (ใบงาน Backoffice + REST API) — design

Status: approved in thread by Kaiwhan, 26 Dec 2026.

## Intent

Kaiwhan wants to hand in all three bonus challenges of the teacher's lab today, built on our stack
(Hono + Vue + Supabase, no Laravel), so they also serve the real game afterwards.

## Goals

1. **CRUD module = question bank (`events`)**: add / edit / delete on a PrimeVue `<DataTable>` in `/admin`,
   plus a public API that returns only `published` questions.
2. **Auth + authorization**: a `/login` page; `/docs/api` (and `/api/openapi.json`) open only to a logged-in
   account with role `admin` (the Laravel `Gate::define('viewApiDocs')` equivalent).
3. **Upload to cloud**: upload an image to Supabase Storage and show the real image in the Back Office table.

## Non-goals / anti-goals

- No `kind`, money or need effect in any public API (voters would see the answer).
- No hard deletes (Back Office rule: soft delete with `deleted_at`).
- No CRUD for other tables yet; no role management screen (roles set by `admin:create`).
- Not a Design System decision: PrimeVue is used only in `/admin`; Boy may replace it later.

## Decisions (Kaiwhan agreed to these)

- New column `events.published boolean not null default true` (seeded questions stay live). Unpublished
  questions are never drawn into a game. Seed JSON accepts optional `published`.
- New column `admins.role` enum `admin | staff`, default `admin`. `admin:create <email> <password> [role]`.
  Staff can use the Back Office but not the API docs. `/api/admin/me` returns the role.
- FigJam Backend board updated with both columns.
- Image = the question's `callerImageUrl` (the photo on the incoming-call screen). Shown as a thumbnail in
  the table and editable in the form.
- Upload: `POST /api/admin/upload` (multipart `file`), images only (png, jpeg, webp, gif), ≤ 5 MB,
  stored at `<bucket>/uploads/<uuid>.<ext>` via the Storage REST API with the service role key
  (server only), returns `{ url }` (public bucket URL). Reusable for monsters / cosmetics later.
- Public API: `GET /api/events` (rate limited 60/min/IP) → published, not deleted, fields `id`, `title`,
  `category` only, with the same search + 10-per-page paging as the admin list.
- Admin API: `POST /api/admin/events`, `PUT /api/admin/events/:id`, `DELETE /api/admin/events/:id`
  (soft delete), `GET` list gains `published` filter and returns `published` + `callerImageUrl`.
  Validation = rules in `packages/shared/src/content.ts` (scam needs `dropCosmeticId`, good must not have one,
  `callerName` only for calls). `GET /api/admin/cosmetics` (id, name) for the form's dropdown.
- Login cookie path widened from `/api` to `/` so the docs route can read it.
- Docs gate: not logged in → redirect to `/login?next=/docs/api`; logged in as staff → 403 page.
- Web: route `/login` (form moved out of `/admin`); `/admin` without a session redirects to `/login`.
  `/admin` uses PrimeVue (Aura theme) DataTable with lazy server paging, search box, a Dialog form
  (title, kind, category, money, need, cosmetic, caller name, image upload with preview, audio URL,
  published switch), and a confirm before delete.

## Left to the builder

Exact PrimeVue component set, styling details, error messages (Thai), test layout.

## Manual steps for Kaiwhan

Create a public bucket `assets` in Supabase Storage; set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` in
`apps/server/.env` and Render; run `db:migrate` (Render does it on start).
