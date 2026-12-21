// The four setups side by side on one page. Run: FIRECRAWL_API_KEY=... npx tsx four-calls.ts
import { createFirecrawlScrapeTool, createWebFetchTool } from 'loopzero-agents/tools'
import { createReadableContentExtractor } from 'loopzero-sdk-tools/web-fetch-readable'

const webFetch = createWebFetchTool()
const webFetchReadable = createWebFetchTool({
  contentExtractor: createReadableContentExtractor(),
  maxExtractedChars: 200_000,
})
const scrape = createFirecrawlScrapeTool({ apiKey: process.env.FIRECRAWL_API_KEY, maxChars: 200_000 })

function show(label: string, output: unknown) {
  const r = JSON.parse(String(output))
  console.log(label.padEnd(16), r.ok ? `${r.content.length} chars` : r.error, r.status_code ?? '')
}

const url = 'https://supabase.com/'
show('raw HTML', await webFetch.handler({ url }))
show('Readability', await webFetchReadable.handler({ url, extract_mode: 'markdown' }))
show('Firecrawl page', await scrape.handler({ url, only_main_content: false }))
show('Firecrawl main', await scrape.handler({ url, only_main_content: true }))
