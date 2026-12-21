// A read_page tool for an agent: a plain GET with Readability first, and Firecrawl only when that
// comes back thin or fails. Most pages never cost a credit.
import { tool } from 'loopzero/server/define'
import { createFirecrawlScrapeTool, createWebFetchTool } from 'loopzero-agents/tools'
import { createReadableContentExtractor } from 'loopzero-sdk-tools/web-fetch-readable'
import { z } from 'zod'

const MIN_WORDS = 200 // below this, try Firecrawl

const webFetch = createWebFetchTool({
  contentExtractor: createReadableContentExtractor(),
  maxExtractedChars: 200_000,
})
const scrape = createFirecrawlScrapeTool({ apiKey: process.env.FIRECRAWL_API_KEY, maxChars: 200_000 })

// Estimated words in markdown: image tags and link targets are dropped before counting.
export const words = (md: string) =>
  md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\]\([^)]*\)/g, ']')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length

export async function readPage(url: string) {
  const first = JSON.parse(String(await webFetch.handler({ url, extract_mode: 'markdown' })))
  // A private address is refused before the page is requested, and is not retried through Firecrawl.
  if (first.error === 'ssrf_blocked' || first.error === 'invalid_url') return { via: 'refused', ...first }
  if (first.ok && words(first.content) >= MIN_WORDS) return { via: 'fetch', ...first }
  const second = JSON.parse(String(await scrape.handler({ url })))
  return { via: 'firecrawl', ...second }
}

export const readPageTool = tool('read_page')
  .describe('Read one public URL. HTML pages come back as markdown. Pass the full http(s) URL.')
  .input(z.object({ url: z.string().url() }))
  .execute(async ({ url }) => JSON.stringify(await readPage(url)))
  .build()
