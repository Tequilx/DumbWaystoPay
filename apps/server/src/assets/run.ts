// Applies images pulled from the Figma `Assets` page to the repo. See docs/assets.md.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ContentBundle, contentProblems } from '@dwtp/shared/content'
import {
  applyFit,
  applyUrl,
  fitPositions,
  measureFit,
  type ArtBox,
  type ContentFiles,
  type IncomingFit,
} from './content.ts'
import { processImage, type CropWindow } from './image.ts'
import { outputFor, parseAssetPath } from './paths.ts'

export type Incoming = {
  assets: { path: string; nodeId: string; hash: string; file: string; crop?: CropWindow }[]
  fits: IncomingFit[]
}
export type ManifestEntry = {
  nodeId: string
  hash: string
  file: string
  width: number
  height: number
  art?: ArtBox
}
export type Report = {
  added: string[]
  changed: string[]
  unchanged: string[]
  skipped: string[]
  warnings: string[]
  missing: string[]
  callers: string[]
}

const DATA = 'packages/shared/data'
const FILES = {
  monsters: 'monsters.json',
  desireItems: 'desire-items.json',
  cosmetics: 'cosmetics.json',
  rewardItems: 'reward-items.json',
} as const

export async function runApply(opts: { incomingDir: string; repoRoot: string }): Promise<Report> {
  const { incomingDir, repoRoot } = opts
  const dataPath = (name: string) => path.join(repoRoot, DATA, name)
  const readJson = (name: string) => JSON.parse(readFileSync(dataPath(name), 'utf8'))
  const writeIfChanged = (file: string, value: unknown) => {
    const text = JSON.stringify(value, null, 2) + '\n'
    if (!existsSync(file) || readFileSync(file, 'utf8') !== text) writeFileSync(file, text)
  }

  const incoming: Incoming = JSON.parse(
    readFileSync(path.join(incomingDir, 'incoming.json'), 'utf8'),
  )
  const manifestFile = dataPath('assets-manifest.json')
  const manifest: Record<string, ManifestEntry> = existsSync(manifestFile)
    ? JSON.parse(readFileSync(manifestFile, 'utf8'))
    : {}
  const content = Object.fromEntries(
    Object.entries(FILES).map(([k, f]) => [k, readJson(f)]),
  ) as ContentFiles
  const r: Report = {
    added: [],
    changed: [],
    unchanged: [],
    skipped: [],
    warnings: [],
    missing: [],
    callers: [],
  }

  for (const a of incoming.assets ?? []) {
    const target = parseAssetPath(a.path)
    if (!target) {
      r.skipped.push(`${a.path}: bad path`)
      continue
    }
    const out = outputFor(target)
    const abs = path.join(repoRoot, out.file)
    const old = manifest[a.path]
    if (old && old.hash === a.hash && old.art && existsSync(abs)) {
      r.unchanged.push(a.path)
    } else {
      const img = await processImage(
        readFileSync(path.join(incomingDir, a.file)),
        out.maxEdge,
        a.crop,
      )
      if (!img) {
        r.warnings.push(`${a.path}: image is fully transparent, skipped`)
        continue
      }
      mkdirSync(path.dirname(abs), { recursive: true })
      writeFileSync(abs, img.png)
      manifest[a.path] = {
        nodeId: a.nodeId,
        hash: a.hash,
        file: out.file,
        width: img.width,
        height: img.height,
        art: img.art,
      }
      ;(old ? r.changed : r.added).push(a.path)
      if (img.sourceLongEdge < out.minDisplay)
        r.warnings.push(
          `${a.path}: source is ${img.sourceLongEdge}px, screens show it up to ${out.minDisplay}px (may look blurry)`,
        )
    }
    if (target.kind === 'caller') r.callers.push(`${a.path} → ${out.url}`)
    if (out.url) r.warnings.push(...applyUrl(content, target, out.url))
  }

  const seen = new Set((incoming.assets ?? []).map((a) => a.path))
  r.missing = Object.keys(manifest).filter((p) => !seen.has(p))

  // Measured on each piece's trimmed art (from the manifest, when it is the same image).
  // Scale is the cosmetic's width as a fraction of the monster's width.
  const artOf = (p: string, image: string) => {
    const e = manifest[p]
    return e?.art && e.hash.startsWith(`${image}:`) ? e.art : null
  }
  for (const f of incoming.fits ?? []) {
    const { frame, warnings } = measureFit(f, artOf)
    r.warnings.push(
      ...warnings,
      ...applyFit(
        content,
        fitPositions(frame, () => frame.monster.width),
      ),
    )
  }

  const bundle = ContentBundle.parse({
    settings: readJson('settings.json'),
    events: readJson('events.json'),
    ...content,
  })
  const problems = contentProblems(bundle)
  if (problems.length) throw new Error('content JSON has problems:\n' + problems.join('\n'))

  for (const [k, f] of Object.entries(FILES))
    writeIfChanged(dataPath(f), content[k as keyof ContentFiles])
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)))
  writeIfChanged(manifestFile, sorted)
  return r
}

export function reportMarkdown(r: Report): string {
  const section = (title: string, lines: string[]) =>
    lines.length
      ? `### ${title} (${lines.length})\n\n${lines.map((l) => `- ${l}`).join('\n')}\n`
      : ''
  return [
    section('Added', r.added),
    section('Changed', r.changed),
    section('Warnings', r.warnings),
    section('Skipped', r.skipped),
    section('In the manifest but not in Figma', r.missing),
    section('Caller portraits to assign to events', r.callers),
    `Unchanged: ${r.unchanged.length}\n`,
  ]
    .filter(Boolean)
    .join('\n')
}
