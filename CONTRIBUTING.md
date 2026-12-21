# Adding a recipe

1. Pick the topic from [`topics.json`](topics.json). A new topic is a change to that file in its own pull request, with the reason; two topics for the same subject is the drift the fixed list exists to stop.
2. Create `<topic>/<recipe>/`. The folder name is kebab-case and says what the reader builds (`reading-web-pages`, not `part-02`). Never start it with a number: the order inside a series goes in `recipe.json`.
3. Add the files every recipe has:
   - `README.md`: what the recipe does, the commands to run it and the keys it needs.
   - `package.json` with `"private": true` and a `typecheck` script, and the `package-lock.json` from `npm install`, so readers get the versions the article ran.
   - `recipe.json` (below).
   - The recorded output the article quotes, next to the code that produced it.
4. Run `npm run index` to regenerate the tables, then `npm run check` and `npm test`.

## `recipe.json`

```json
{
  "title": "Four ways to read a web page",
  "summary": "One or two sentences on what the reader builds. At most 240 characters.",
  "tags": ["web-fetch", "firecrawl"],
  "published": "2026-12-21",
  "series": { "id": "building-agents", "part": 2 },
  "env": ["FIRECRAWL_API_KEY"],
  "articles": [{ "channel": "devto", "url": "https://dev.to/..." }]
}
```

- `series` is optional. Its `id` comes from [`series.json`](series.json), and two recipes cannot claim the same part.
- `env` lists every environment variable the recipe reads. Use an empty list when it needs none.
- `articles` starts empty and gets one entry per channel once the article is out. Channels: `blog`, `devto`, `medium`, `linkedin`, `x`, `hashnode`.
- Unknown keys fail the check, so a typo cannot hide a field.

## What CI checks

`scripts/cookbook.mjs check` validates the layout and every `recipe.json`, and fails when a generated README differs from what `write` would produce. The typecheck jobs run one per topic, which keeps the job count small however many recipes exist. On a pull request they cover only the recipes the change touched; a change to the tooling, the workflow or a vocabulary file checks everything.
