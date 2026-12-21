# Part 1: a coding agent in one TypeScript file

`agent.ts` is the agent from the article. `example/` is the small project it was asked to fix: `sum.js` skips the first number and `sum.test.js` fails until it is fixed. When we recorded `transcript.txt`, the folder also held a backup copy, `sum.js.bak`, which is why the agent reads it in the transcript.

```bash
npm ci
export OPENROUTER_API_KEY=...
cd example && npx tsx ../agent.ts "fix the failing test"
```

The agent asks before every edit and shell command. Answer `y` or `n` on stdin.
