# Figma asset sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Game art drawn in Figma lands in the repo as cropped PNGs with its URLs in the content JSON, through one repeatable command Claude runs after pulling images with the Figma MCP.

**Architecture:** Claude reads the Figma `Assets` page (use_figma / download_assets), saves each raw image into a scratch folder with an `incoming.json` list. A server-side script `assets:apply` crops/resizes the images with `sharp`, writes them under `apps/web/public/assets` (DB assets) or `apps/web/src/assets` (ui/emoji), sets URL fields in `packages/shared/data/*.json`, turns `fit/*` measurements into cosmetic positions, updates `assets-manifest.json`, and prints a report for the PR.

**Tech Stack:** Node 22 + tsx, sharp, zod, node:test. Figma MCP (`use_figma`, `download_assets`, `get_screenshot`).

**Spec:** `docs/superpowers/specs/2027-01-01-figma-asset-sync-design.md`

## Global Constraints

- Figma design file `vuac01peMgJooM9hxItOaZ`; create page `Assets`; never modify the design pages.
- Asset frame names (lowercase, `/`-separated): `monster/<id>/form1..form4`, `monster/<id>/egg`, `item/<id>`, `cosmetic/<category>/<id>`, `reward/<id>`, `caller/<slug>`, `ui/<name>`, `emoji/<id>`, `fit/<monsterId>/form<n>`. `<id>` is the integer id used in the JSON.
- `<category>` is one of `head face back accessory weapon pet prop rug`.
- Output: DB assets → `apps/web/public/assets/<path>.png`, URL `/assets/<path>.png`; `ui/*` → `apps/web/src/assets/ui/<name>.png`; `emoji/*` → `apps/web/src/assets/emoji/<id>.png`.
- Crop to the non-transparent bounding box, then scale down (never up) so the long edge ≤ 1024 px, PNG output.
- Warn (do not fail) when the cropped source long edge is below its display size: monster form 526, egg 400, item 320, cosmetic 770, reward 300, caller 200, ui/emoji none.
- The sync only sets URL fields (`form1Url`–`form4Url`, `eggUrl`, `imageUrl`) and cosmetic `positions`; every other JSON field is kept. New ids get a row with a placeholder Thai name `"(ตั้งชื่อ) <path>"` and defaults. It never deletes a JSON row; paths present in the manifest but missing from incoming are reported as `missing`.
- `caller/*` files are written but not assigned to events automatically; the report lists them for manual assignment.
- `sharp` is a devDependency of `@dwtp/server` only. Nothing is imported into `apps/web` code.
- Commits end with the two attribution lines from AGENTS/session rules.

## Review Focus

1. A frame name with a typo (`cosmetic/hat/3`, `monster/1/form5`) → reported as `skipped: bad path`, nothing written.
2. A new cosmetic path whose id already exists with another category → category in JSON is kept, report says `category differs`.
3. An image that is fully transparent → skipped with a warning, no 0×0 PNG.
4. Re-running with the same incoming (same hashes) → no file rewritten, JSON byte-identical.
5. `fit/*` cosmetic rotated in Figma → rotation carried in degrees, x/y still the cosmetic centre.

---

### Task 1: Path rules

**Files:**
- Create: `apps/server/src/assets/paths.ts`
- Test: `apps/server/src/assets/paths.test.ts`

**Interfaces:**
- Produces:
  - `type AssetTarget = { kind: 'monsterForm'; monsterId: number; form: 1|2|3|4 } | { kind: 'egg'; monsterId: number } | { kind: 'item' | 'reward'; id: number } | { kind: 'cosmetic'; category: CosmeticCategory; id: number } | { kind: 'caller' | 'ui' | 'emoji'; name: string }`
  - `parseAssetPath(path: string): AssetTarget | null`
  - `outputFor(t: AssetTarget): { file: string /* repo-relative */; url: string | null; minDisplay: number }`

- [ ] **Step 1: Write failing tests** — `parseAssetPath('monster/1/form2')` → `{kind:'monsterForm',monsterId:1,form:2}`; `'cosmetic/head/3'` → cosmetic head 3; `'caller/blue-hair'` → caller; `'cosmetic/hat/3'`, `'monster/1/form5'`, `'item/x'`, `'Monster/1/form1'` → `null`. `outputFor` of monster form → `file: 'apps/web/public/assets/monster/1/form2.png'`, `url: '/assets/monster/1/form2.png'`, `minDisplay: 526`; of `ui/logo` → `file: 'apps/web/src/assets/ui/logo.png'`, `url: null`.
- [ ] **Step 2:** Run `pnpm --filter @dwtp/server exec tsx --test src/assets/paths.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement with one regex per kind; category list from `COSMETIC_CATEGORIES` in `@dwtp/shared`.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `assets: path rules for the Figma Assets page`.

### Task 2: Image processing

**Files:**
- Modify: `apps/server/package.json` (devDependency `sharp`, script `"assets:apply": "tsx src/assets/apply.ts"`)
- Create: `apps/server/src/assets/image.ts`
- Test: `apps/server/src/assets/image.test.ts`

**Interfaces:**
- Produces: `processImage(input: Buffer): Promise<{ png: Buffer; width: number; height: number; sourceLongEdge: number } | null>` (null = fully transparent)

- [ ] **Step 1: Failing tests** (build inputs with sharp in the test): 2388×1668 transparent canvas with a 600×300 opaque rect at (100,200) → output 600×300, `sourceLongEdge` 600; 3000×1000 opaque → 1024×341; fully transparent 50×50 → `null`; 100×80 opaque → 100×80 (no upscale).
- [ ] **Step 2:** `pnpm --filter @dwtp/server add -D sharp`, run test → FAIL.
- [ ] **Step 3:** Implement: `sharp(input).ensureAlpha().trim({ threshold: 0 })` is not alpha-only, so compute the alpha bbox from `raw()` pixels, then `extract` + `resize({ width/height: 1024, fit: 'inside', withoutEnlargement: true })` + `png({ compressionLevel: 9 })`.
- [ ] **Step 4:** Test → PASS.
- [ ] **Step 5:** Commit `assets: crop and resize images`.

### Task 3: Content JSON update and fit positions

**Files:**
- Create: `apps/server/src/assets/content.ts`
- Test: `apps/server/src/assets/content.test.ts`

**Interfaces:**
- Consumes: `AssetTarget`, `outputFor` (Task 1).
- Produces:
  - `type ContentFiles = { monsters: any[]; desireItems: any[]; cosmetics: any[]; rewardItems: any[] }` (raw JSON arrays)
  - `applyUrl(c: ContentFiles, t: AssetTarget, url: string): string[]` (mutates, returns report lines: `new row`, `category differs`, or `no row` for egg/form of unknown monster and item of unknown id — items need a monsterId so unknown items are reported, not created)
  - `type FitCosmetic = { cosmeticId: number; cx: number; cy: number; width: number; rotation: number }` (Figma absolute coords of the cosmetic's centre, its width, degrees)
  - `type FitFrame = { monsterId: number; form: 1|2|3|4; monster: { x: number; y: number; width: number; height: number }; cosmetics: FitCosmetic[] }`
  - `fitPositions(f: FitFrame, defaultWidth: (cosmeticId: number) => number): { cosmeticId: number; position: { monsterId; form; x; y; scale; rotation } }[]` — x = (cx − monster.x)/monster.width, y likewise with height, rounded to 4 decimals; scale = width / defaultWidth(cosmeticId) rounded to 3; rotation rounded to 1 decimal.
  - `applyFit(c: ContentFiles, results): void` — replaces the position with the same monsterId+form, keeps others.

- [ ] **Step 1: Failing tests** — applyUrl sets `form2Url` and leaves `species` unchanged; new `cosmetic/pet/20` adds `{id:20,name:'(ตั้งชื่อ) cosmetic/pet/20',category:'pet',imageUrl:'/assets/cosmetic/pet/20.png',positions:[]}`; existing cosmetic 3 (face) with path `cosmetic/head/3` → url set, category kept, report contains `category differs`; `item/9` unknown → report `no row`, nothing added; new reward gets `rate: 1`. fitPositions: monster box (0,0,500,400), cosmetic centre (250,100) width 200, default 400, rotation 15 → `{x:0.5,y:0.25,scale:0.5,rotation:15}`. applyFit replaces form-2 position, keeps form-1.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `assets: write URLs and fit positions into content JSON`.

### Task 4: apply command

**Files:**
- Create: `apps/server/src/assets/apply.ts` (CLI), `apps/server/src/assets/run.ts` (logic)
- Create: `packages/shared/data/assets-manifest.json` (`{}` initially)
- Test: `apps/server/src/assets/run.test.ts`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: `pnpm --filter @dwtp/server assets:apply <incomingDir>` where `<incomingDir>/incoming.json` is `{ assets: { path: string; nodeId: string; hash: string; file: string }[]; fits: FitFrame[] }` (file relative to incomingDir). `runApply(opts: { incomingDir: string; repoRoot: string }): Promise<Report>`, `Report = { added: string[]; changed: string[]; unchanged: string[]; skipped: string[]; warnings: string[]; missing: string[]; callers: string[] }`. Manifest entry: `{ nodeId, hash, file, width, height }` keyed by path. Cosmetic default width for fits = the cosmetic's source width stored in the manifest.

- [ ] **Step 1: Failing tests** in a temp repoRoot (copy of minimal JSON files): two assets (a monster form and a bad path) → one file written, JSON url set, `skipped` has the bad path; second run with same hashes → `unchanged`, file mtime and JSON bytes unchanged; asset below display size → `warnings` line naming the size; manifest path absent from incoming → `missing`; a caller asset → listed in `callers`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; JSON written with `JSON.stringify(x, null, 2) + '\n'`; after writing run `ContentBundle.parse` + `contentProblems` and throw if problems. CLI prints the report as Markdown. **Step 4:** Run → PASS; then `pnpm --filter @dwtp/server test` and `pnpm typecheck` → PASS.
- [ ] **Step 5:** Commit `assets: assets:apply command`.

### Task 5: Build the Figma `Assets` page

No code. Load the `/figma-use` skill before `use_figma`.

- [ ] **Step 1:** In `vuac01peMgJooM9hxItOaZ`, create page `Assets` with group frames `monster`, `item`, `cosmetic`, `reward`, `caller`, `ui`, `emoji`, `fit`, and a text note (Thai) explaining the naming table.
- [ ] **Step 2:** Clone (not move) the art: green monster forms 1–4 and egg from the final sections → `monster/1/*` (the green monster is species 1 placeholder; forms 2.x/3.x/4.x from Final-Backoffice → `monster/2..4/form<n>`); the 4 desire items → `item/1..4` (export vectors as a frame); cosmetics from Final-Backoffice BackOffice section → `cosmetic/<category>/<id>`, reusing ids 1–12 of existing `cosmetics.json` rows by category order, new ids from 13; unnamed images 79/80/82/83/90/91 and furniture → best-guess category (`prop`/`rug` for furniture), listed in the PR for Kaiwhan; caller avatars → `caller/blue-hair`, `caller/yellow-hair-glasses`; logo, RoomBg, clouds, Hay, stamp, frames → `ui/<kebab-name>`; emoji stickers → `emoji/<id>` with the ids the screens use (none defined in shared yet → use kebab names and report).
- [ ] **Step 3:** Build `fit/1/form2` with the green form-2 monster and each cosmetic placed where the design shows it (copy positions from the iPad/TV screens where a cosmetic is worn).
- [ ] **Step 4:** `get_screenshot` of the page; every frame name parses with `parseAssetPath` (dump names with use_figma, run them through a tsx one-liner) → zero `null`.

### Task 6: First sync and PR

- [ ] **Step 1:** Pull: for each asset frame, get its image (download_assets raw fill; if empty, export render at 2×) into `/tmp/asset-sync/<path>.png`; write `incoming.json` with node ids and image hashes; read fit frames' boxes with use_figma into `fits`.
- [ ] **Step 2:** `pnpm --filter @dwtp/server assets:apply /tmp/asset-sync` → report printed, no thrown content problems.
- [ ] **Step 3:** Replace the 12 invented cosmetic names only where the art clearly differs (keep names otherwise); look at 3–4 output PNGs with Read to confirm crop quality.
- [ ] **Step 4:** Docs: `docs/assets.md` (how Kaiwhan adds art, naming table, "บอก Claude ว่า ดึง asset ใหม่", then merge + `db:seed`), one paragraph in AGENTS.md §10 pointing to it.
- [ ] **Step 5:** `pnpm --filter @dwtp/server test`, `pnpm --filter @dwtp/shared test`, `pnpm typecheck`, `pnpm build` → all PASS (build proves `public/assets` copies beside Vite's own `dist/assets`).
- [ ] **Step 6:** Commit, push `backend`, open PR with the report (added / warnings / guessed categories / callers to assign), subscribe to PR activity.
