# Figma asset sync — design

Status: draft for Kaiwhan's approval, 1 Jan 2027.

## Intent

Kaiwhan draws every game asset himself and wants to spend as little effort as possible getting them into
the game. He puts art into Figma; Claude pulls it, files it in the repo and wires it into the database
content, then opens a PR. Kaiwhan only merges and runs `db:seed`. This repeats every time new art lands.

## Goals

1. One **`Assets` page** in the design file (`vuac01peMgJooM9hxItOaZ`) is the single source of game art,
   organised so every asset's role is readable from its layer name.
2. A repeatable **sync** (run by Claude through the Figma MCP tools when Kaiwhan asks "ดึง asset ใหม่")
   that exports changed assets, writes them into the repo and updates the content JSON.
3. **Database assets** (anything Back Office edits or game data points to) get URLs in
   `packages/shared/data/*.json` and reach the DB through `db:seed`.
4. **Screen decoration** (logo, backgrounds, frames, stickers, tutorial/intro art) lands in the web app's
   source so screens can import it, never in the DB.
5. **Cosmetic positions** (`cosmetic_positions`) are measured from Figma, not typed by hand.
6. Sync reports what it could not do (low resolution, unnamed layer, missing form) instead of guessing.

## Non-goals

- Audio (BGM/SFX/call voices): not in Figma. Handled separately.
- Building screens or changing how screens use the art (owned by ฝน/บอย).
- Deleting DB rows: an asset removed from Figma is reported, never deleted (Back Office soft-deletes).
- A sync Kaiwhan runs alone on his machine (would need a Figma token). Possible later.

## Anti-goals

- Blurry art in the game (export below display size).
- Sync silently overwriting data Kaiwhan typed in JSON (names, money effects, rates).
- A second source of truth (art copied by hand into the repo outside the sync).

## Approaches considered (storage)

| | How | Trade-off |
| --- | --- | --- |
| **1. Repo + served by our server (chosen)** | PNGs in `apps/web/public/assets/...`, JSON holds `/assets/...` paths, `db:seed` writes them to the DB | No keys needed, Claude does it all in one PR, art versioned in git. Repo grows (tens of MB); art changes need a deploy (Render deploys on merge). |
| 2. Upload to Supabase Storage during sync | Sync uploads with the service role key | Small repo; but Claude has no key, so Kaiwhan would run it every time. |
| 3. Repo + `db:seed` uploads to Storage | Both | Extra moving parts; seed needs the Storage key every run. |

Kaiwhan picked 1. Back Office uploads still go to Supabase Storage; both kinds of URL work side by side.

## The `Assets` page (Kaiwhan agreed: option ก)

Claude creates it once and copies the existing art into it; design pages stay untouched.
One top-level frame per group; each asset is a **frame whose name is its path** (lowercase, `/`-separated):

| Path | Meaning | DB target |
| --- | --- | --- |
| `monster/<id>/form1` … `form4` | Monster species `<id>` (1–4), each form | `monsters.form1Url`–`form4Url` |
| `monster/<id>/egg` | Egg that hatches species `<id>` | `monsters.eggUrl` |
| `item/<id>` | Desire item (shoe, bag, phone, watch) | `desire_items.imageUrl` |
| `cosmetic/<category>/<id>` | Cosmetic; category = one of the 8 (`head`…`rug`) | `cosmetics.imageUrl` |
| `reward/<id>` | Wheel reward item | `reward_items.imageUrl` |
| `caller/<slug>` | Caller portrait for call events | `events.callerImageUrl` (events reference a slug) |
| `ui/<name>` | Screen decoration (logo, bg, frames, stamp) | none — bundled in web source |
| `emoji/<id>` | Voter stickers | none — ids in `packages/shared` |
| `fit/<monsterId>/form<n>` | Fitting room: the monster form with cosmetics placed on it | `cosmetic_positions` (measured) |

Rules Kaiwhan follows when adding art (written on the page itself as a note): put the image inside a frame
in the right group, name the frame by the table, keep the original (non-scaled-down) image. Thai display
names are not in Figma: Claude proposes them in the JSON, Kaiwhan corrects in Back Office or JSON.

## Sync

1. Read the `Assets` page: list every path frame, its image hash and size.
2. Compare with `packages/shared/data/assets-manifest.json` (path → node id, image hash, output file,
   pixel size). Unchanged hashes are skipped.
3. Export each changed asset: take the original image fill, crop to the visible (non-transparent) area,
   scale so the long edge is at most **1024 px**, save PNG. Warn when the source is smaller than the
   largest size the design shows it at (e.g. a TV cosmetic up to ~770 px).
4. Write files: DB assets to `apps/web/public/assets/<path>.png`; `ui/*` to `apps/web/src/assets/ui/`;
   `emoji/*` to `apps/web/src/assets/emoji/` plus ids in `packages/shared`.
5. Update content JSON: set only URL fields (`form1Url`, `eggUrl`, `imageUrl`, `callerImageUrl`).
   New ids get a new JSON row with a proposed Thai name and safe defaults (cosmetic category from the path,
   reward `rate: 1`). Never touch other fields.
6. Measure `fit/*` frames: for each cosmetic on a monster form, store x, y (centre, 0–1 of the monster
   frame), scale (relative to its default size), rotation → `cosmetics.json` `positions`.
7. Update the manifest, run `pnpm --filter @dwtp/shared test` (content references) and typecheck, open a
   PR listing added / changed / warnings.

## Constraints

- Display sizes today: monster up to 526×422 (iPad), cosmetics up to ~770 px (TV), items ~320 px.
- Existing art is Procreate exports at 2388×1668 with the object inside → crop is required.
- Some art is low-res (e.g. monster `3.1` source 299×209) → warn, still export.
- Folder ownership (AGENTS.md §2): `packages/shared/**` is Kaiwhan's; `apps/web/public/assets` and
  `apps/web/src/assets` are new shared folders for art Kaiwhan draws; screens keep their owners.
- `db:seed` overwrites URL fields for seeded ids (an image uploaded in Back Office for a seeded id is
  replaced by the Figma one on the next seed). Documented, accepted.

## Left to the builder

Exact crop/scale code, manifest field names, how the fitting-room measurement handles rotation, note text
on the Figma page, PR description format.

## Implementation notes (1 Jan 2027, decided while building)

- Kaiwhan's Procreate canvases are often **sheets**: several cosmetics (or all four desire items) on one
  2388×1668 canvas. Each asset frame on the `Assets` page is therefore a **crop window** (a clipped frame
  holding the whole sheet image, moved so only one drawing shows). A frame whose own fill is an image works too.
- The Figma MCP `export` bakes an opaque background into PNGs, so the sync never uses exports. It reads each
  frame's crop window with `apps/server/src/assets/figma-reader.js`, downloads the original image, and cuts
  the window locally. Pieces of neighbouring drawings that a window edge cuts through are dropped.
- Change detection uses `<imageHash>:<crop window>`, so moving a window also re-exports the asset.
- `ui/*` keeps up to 2400 px (full-screen backgrounds); everything else 1024 px.
- Blur warning thresholds: cosmetic 300 px (cosmetics are drawn at a fraction of the monster's size).
- Fit positions: x, y = cosmetic centre as a fraction of the monster frame, allowed range −1..2 (a pet floats
  beside the monster); scale = cosmetic width / monster width; rotation in degrees clockwise. The shared
  schema was widened from 0..1 to −1..2 for this.
- First sync: 106 assets, 72 cosmetics (ids 1–12 reuse the old sample rows by category; 4, 8 and 11 were
  renamed to match the art), one fitting room `fit/1/form4` measured from the Badend iPad screen.
