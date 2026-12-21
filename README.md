# LoopZero cookbook

Recipes for building AI agents in TypeScript with [LoopZero](https://github.com/getloopscale/loopzero). Each recipe is a small project you can install and run on its own, and most of them go with an article we published.

## Topics

- [agents](agents): the agent loop and the first agents you build.
- [web](web): giving an agent the web, from fetching a page to reading it well.

## Series

**Building AI agents in TypeScript** goes from a first agent loop to a production agent, one capability per article.

1. [A coding agent in one TypeScript file](agents/coding-agent-in-one-file) ([article](https://dev.to/getloopscale/build-a-coding-agent-in-one-typescript-file-43if))
2. [Four ways to read a web page](web/reading-web-pages)

## Running a recipe

```bash
git clone https://github.com/getloopscale/loopzero-cookbook
cd loopzero-cookbook/web/reading-web-pages
npm ci
```

Then follow the recipe's README. You need Node.js 22.19.0 or newer. Recipes call real model providers and APIs, so each README says which keys to export; nothing here ships a key. Every recipe pins its dependencies in `package-lock.json`, so `npm ci` installs the versions the article ran.

CI installs every recipe a pull request touches and checks its types, and every Monday it checks all of them, so a LoopZero release that changes an API shows up as a failing build. It does not run the recipes, since that would need the keys.

## License

Apache-2.0
