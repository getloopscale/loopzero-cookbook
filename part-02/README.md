# Part 2: four ways to read a web page

Files:

- `four-calls.ts` runs the four setups (raw fetch, fetch with Readability, Firecrawl whole page, Firecrawl main content) on one URL.
- `experiment.ts` runs the four setups on the 20 URLs in `sites.json` plus two private addresses, and writes one JSON line per call to a new file in `results/`.
- `read-page.ts` is the `read_page` tool: the readable fetch first, Firecrawl when the fetch fails or returns fewer than 200 words.
- `run-read-page.ts` runs `read_page` on the same URLs.
- `agent.ts` is an agent with `read_page` as its only tool.

```bash
npm ci
export FIRECRAWL_API_KEY=...
export OPENROUTER_API_KEY=...   # only for agent.ts
npx tsx experiment.ts
npx tsx run-read-page.ts
npx tsx agent.ts "Compare what https://supabase.com/ and https://go.dev/doc/ say they offer, in two sentences each."
```

`experiment.ts` waits 7 seconds before each Firecrawl call to stay under the rate limit we hit, so a full run takes about 6 minutes. It uses about 40 Firecrawl requests; `run-read-page.ts` uses one per page that falls back.

`results/` holds the runs the article reports, recorded on December 21, 2026: `results.jsonl` (the four setups), `read-page.jsonl` (`read_page`), `robots-check.txt`, and the two terminal transcripts. The records keep counts and timings, not the page bodies. Pages change, so your numbers will differ.
