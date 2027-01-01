// pnpm --filter @dwtp/server assets:apply <incomingDir>
// <incomingDir>/incoming.json lists images Claude pulled from the Figma `Assets` page.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { reportMarkdown, runApply } from './run.ts'

const dir = process.argv[2]
if (!dir) {
  console.error('usage: assets:apply <incomingDir>')
  process.exit(1)
}
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const report = await runApply({
  incomingDir: path.resolve(process.env.INIT_CWD ?? process.cwd(), dir),
  repoRoot,
})
console.log(reportMarkdown(report))
