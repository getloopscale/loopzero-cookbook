import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { INDEX_END, INDEX_START, loadCookbook, matrix, render } from "./cookbook.mjs";

const manifest = (over = {}) => ({
  title: "Read a page",
  summary: "Reads one page.",
  tags: ["web-fetch"],
  published: "2026-12-21",
  env: ["FIRECRAWL_API_KEY"],
  articles: [],
  ...over,
});

function cookbook(recipes) {
  const root = mkdtempSync(join(tmpdir(), "cookbook-"));
  writeFileSync(join(root, "topics.json"), JSON.stringify({ web: "Reading the web", agents: "The loop" }));
  writeFileSync(join(root, "series.json"), JSON.stringify({ basics: { title: "Basics", summary: "From zero." } }));
  for (const [dir, files] of Object.entries(recipes)) {
    mkdirSync(join(root, dir), { recursive: true });
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(join(root, dir, name), typeof content === "string" ? content : JSON.stringify(content));
    }
  }
  return root;
}

const files = (m = manifest(), pkg = { private: true, scripts: { typecheck: "tsc --noEmit" } }) => ({
  "recipe.json": m,
  "package.json": pkg,
  "package-lock.json": {},
  "README.md": "# x\n",
});

test("a well-formed recipe loads without problems", () => {
  const book = loadCookbook(cookbook({ "web/read-a-page": files() }));
  assert.deepEqual(book.problems, []);
  assert.equal(book.recipes.length, 1);
});

test("a folder that is not a topic is rejected", () => {
  const book = loadCookbook(cookbook({ "browsing/read-a-page": files() }));
  assert.match(book.problems.join("\n"), /browsing\/: not a topic in topics.json/);
});

test("a numbered folder is rejected so order stays in recipe.json", () => {
  const book = loadCookbook(cookbook({ "web/02-read-a-page": files() }));
  assert.match(book.problems.join("\n"), /must not start with a number/);
});

test("a recipe without a lockfile is rejected", () => {
  const { "package-lock.json": _, ...rest } = files();
  const book = loadCookbook(cookbook({ "web/read-a-page": rest }));
  assert.match(book.problems.join("\n"), /missing package-lock.json/);
});

test("unknown keys, bad dates and an unknown series are each reported", () => {
  const m = manifest({ published: "21/12/2026", series: { id: "nope", part: 1 }, extra: true });
  const text = loadCookbook(cookbook({ "web/read-a-page": files(m) })).problems.join("\n");
  assert.match(text, /unknown key "extra"/);
  assert.match(text, /published must be a date/);
  assert.match(text, /series.id must be one of series.json/);
});

test("a package that could be published or has no typecheck script is rejected", () => {
  const text = loadCookbook(cookbook({ "web/read-a-page": files(manifest(), { scripts: {} }) })).problems.join("\n");
  assert.match(text, /"private": true/);
  assert.match(text, /typecheck script/);
});

test("two recipes claiming the same series part are rejected", () => {
  const m = manifest({ series: { id: "basics", part: 1 } });
  const book = loadCookbook(cookbook({ "web/a": files(m), "agents/b": files(m) }));
  assert.match(book.problems.join("\n"), /series basics part 1 is already/);
});

test("an article on an unknown channel is rejected", () => {
  const m = manifest({ articles: [{ channel: "myspace", url: "https://example.com" }] });
  const book = loadCookbook(cookbook({ "web/a": files(m) }));
  assert.match(book.problems.join("\n"), /channel "myspace"/);
});

test("render writes the topic index and replaces only the marked part of the root README", () => {
  const m = manifest({ series: { id: "basics", part: 1 }, articles: [{ channel: "devto", url: "https://dev.to/x" }] });
  const book = loadCookbook(cookbook({ "web/read-a-page": files(m) }));
  const out = render(book, `# Cookbook\n\nintro\n\n${INDEX_START}\nold\n${INDEX_END}\n\nfooter\n`);
  assert.match(out["README.md"], /^# Cookbook\n\nintro\n\n/);
  assert.match(out["README.md"], /\n\nfooter\n$/);
  assert.doesNotMatch(out["README.md"], /\nold\n/);
  assert.match(out["README.md"], /\| 1 \| \[Read a page\]\(web\/read-a-page\) \| \[devto\]\(https:\/\/dev.to\/x\) \|/);
  assert.match(out["web/README.md"], /\| \[Read a page\]\(read-a-page\) \| Reads one page. \| `FIRECRAWL_API_KEY` \|/);
  assert.equal(out["agents/README.md"], undefined);
});

test("matrix groups by topic and narrows to the recipes a change touched", () => {
  const book = loadCookbook(cookbook({ "web/a": files(), "web/b": files(), "agents/c": files() }));
  assert.deepEqual(matrix(book.recipes), [
    { topic: "agents", recipes: "agents/c" },
    { topic: "web", recipes: "web/a web/b" },
  ]);
  assert.deepEqual(matrix(book.recipes, ["web/b/read-page.ts", "web/README.md"]), [{ topic: "web", recipes: "web/b" }]);
  assert.deepEqual(matrix(book.recipes, ["README.md"]), []);
  assert.equal(matrix(book.recipes, ["scripts/cookbook.mjs"]).length, 2);
});
