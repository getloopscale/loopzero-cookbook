# LoopZero cookbook

Runnable lessons and recipes for building AI agents in TypeScript with [LoopZero](https://github.com/getloopscale/loopzero). Every folder is a small project you can install and run on its own, with its dependencies pinned in `package-lock.json`.

## Lessons

| Track | What it covers |
|---|---|
| [building-agents](building-agents) | The agent loop, tools, the web, approvals and the rest, one lesson per article |

## Run a lesson

```bash
git clone https://github.com/getloopscale/loopzero-cookbook
cd loopzero-cookbook/building-agents/01-coding-agent
npm ci
```

Then follow the lesson's README. Lessons call real model providers and APIs, so each README lists the keys it needs; nothing here ships a key. You need Node.js 22.19.0 or newer.

## How the lessons stay correct

CI installs every lesson from its lockfile and checks its types on every pull request and once a week, so a LoopZero release that changes an API shows up as a failing build. CI does not run the lessons, since that would need provider keys. The output shown in each lesson comes from a recorded run, kept in its `results/` folder or transcript.

## License

Apache-2.0
