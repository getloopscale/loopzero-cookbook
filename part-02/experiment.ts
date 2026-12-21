// Reads the same 20 public pages with four tool setups an agent can be given, and records how
// much text each hands back, how long it took and how many characters the model would receive.
// Run: FIRECRAWL_API_KEY=... npx tsx experiment.ts
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'

import { createFirecrawlScrapeTool, createWebFetchTool } from 'loopzero-agents/tools'
import { createReadableContentExtractor } from 'loopzero-sdk-tools/web-fetch-readable'

const apiKey = process.env.FIRECRAWL_API_KEY
if (!apiKey) throw new Error('Set FIRECRAWL_API_KEY to run the Firecrawl arms')

const sites: string[] = JSON.parse(readFileSync('sites.json', 'utf8'))
mkdirSync('results', { recursive: true })
const out = `results/results-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`

// Plain HTTP GET with LoopZero's private-address guard. Raw: the body as fetched.
const webFetch = createWebFetchTool()
// Same GET, then Mozilla Readability picks the main content and turndown writes it as markdown.
const webFetchReadable = createWebFetchTool({
  contentExtractor: createReadableContentExtractor(),
  maxExtractedChars: 200_000, // the same ceiling as the Firecrawl tool below
})
// Firecrawl loads the page in a browser and returns markdown.
const scrape = createFirecrawlScrapeTool({ apiKey, maxChars: 200_000 })

type Arm = 'fetch_raw' | 'fetch_readable' | 'firecrawl_page' | 'firecrawl_main'
const ARMS: Arm[] = ['fetch_raw', 'firecrawl_page', 'fetch_readable', 'firecrawl_main']

// Words a reader would see in an HTML body: scripts, styles and tags removed.
function htmlWords(html: string): number {
  const text = html
    .replace(/<(script|style|noscript|template|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
}

// Words in markdown: link and image targets removed, so a URL does not count as text.
function markdownWords(md: string): number {
  const text = md.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\]\([^)]*\)/g, ']')
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
}

function call(arm: Arm, url: string) {
  if (arm === 'fetch_raw') return webFetch.handler({ url })
  if (arm === 'fetch_readable') return webFetchReadable.handler({ url, extract_mode: 'markdown' })
  return scrape.handler({ url, only_main_content: arm === 'firecrawl_main' })
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

for (const url of [...sites, 'http://169.254.169.254/latest/meta-data/', 'http://localhost:3000/']) {
  for (const arm of ARMS) {
    // The Firecrawl plan allowed about 10 calls a minute; space the calls so none is rate limited.
    if (arm.startsWith('firecrawl') && !url.startsWith('http://')) await sleep(7000)
    const started = Date.now()
    const result = JSON.parse(String(await call(arm, url)))
    const ms = Date.now() - started
    const content: string = result.content ?? ''
    const words = !result.ok ? 0 : arm === 'fetch_raw' ? htmlWords(content) : markdownWords(content)
    const row = { at: new Date().toISOString(), arm, url, ok: result.ok === true, error: result.error ?? null,
      status: result.status_code ?? null, chars: content.length, words, ms, truncated: result.truncated ?? false }
    appendFileSync(out, `${JSON.stringify(row)}\n`)
    console.log(`${arm.padEnd(15)} ${String(words).padStart(6)} words ${String(content.length).padStart(8)} chars  ${row.error ?? ''} ${url}`)
  }
}
