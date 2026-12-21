# Adding a recipe

Put the recipe in a folder under its topic, named after what the reader builds: `web/reading-web-pages`, not `web/part-02`. Use an existing topic when one fits; a new topic folder needs its own README.

A recipe has:

- a README with what it does, the commands to run it and the keys to export;
- a `package.json` with `"private": true` and a `typecheck` script, plus the `package-lock.json` from `npm install`;
- the recorded output its article quotes, next to the code that produced it.

Then add a line for it to the topic README, and to the series list in the root README when it belongs to a series.

Before opening the pull request, run `npm ci` and `npm run typecheck` in the recipe folder. CI runs the same two commands on every recipe your change touches.
