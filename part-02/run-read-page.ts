// Runs the read_page tool live on the same 20 pages and the 2 private addresses.
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'

import { readPageTool, words as countWords } from './read-page.js'

const sites: string[] = JSON.parse(readFileSync('sites.json', 'utf8'))
mkdirSync('results', { recursive: true })
const out = `results/read-page-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`
for (const url of [...sites, 'http://169.254.169.254/latest/meta-data/', 'http://localhost:3000/']) {
  await new Promise((r) => setTimeout(r, 7000)) // stay under the Firecrawl rate limit
  const started = Date.now()
  const result = JSON.parse(String(await readPageTool.handler({ url })))
  const words = countWords(result.content ?? '')
  const row = { at: new Date().toISOString(), url, via: result.via, ok: result.ok === true, error: result.error ?? null,
    chars: (result.content ?? '').length, words, ms: Date.now() - started }
  appendFileSync(out, `${JSON.stringify(row)}\n`)
  console.log(`${row.via.padEnd(9)} ${String(words).padStart(6)} words ${row.error ?? ''} ${url}`)
}
