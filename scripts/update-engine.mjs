#!/usr/bin/env node
// Usage: npm run update-engine [remote] [branch]        (defaults: template main)
// Pulls the template-owned files from the template repo into this module clone:
//   /engine, /app, /scripts, root config files, CLAUDE.md, README.md,
//   components/interactive/builtin.ts, the built-in widget files it imports, components/interactive/lib/,
//   and the template's docs/ pages and images (added and refreshed, never deleted: a clone may keep its own).
// Never touches /content, /public/content, components/interactive/registry.ts or your own widgets.
// Works whether the clone shares git history with the template or not (e.g. GitHub "Use this template").
// One-time setup in a clone: git remote add template <url-or-path-of-the-template-repo>
import { execFileSync } from "node:child_process";

const [remote = "template", branch = "main"] = process.argv.slice(2);

const TEMPLATE_DIRS = ["engine", "app", "scripts", "components/interactive/lib"];
const TEMPLATE_FILES = [
  "next.config.ts",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "postcss.config.mjs",
  "components.json",
  ".gitignore",
  "CLAUDE.md",
  "AGENTS.md",
  "PIPELINE.md",
  "README.md",
  "components/interactive/builtin.ts",
];

function fail(msg) {
  console.error(`\x1b[31m✖ ${msg}\x1b[0m`);
  process.exit(1);
}

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function tryGit(...args) {
  try {
    return git(...args);
  } catch {
    return null;
  }
}

const lines = (s) => (s ? s.split("\n").filter(Boolean) : []);

if (tryGit("rev-parse", "--is-inside-work-tree") !== "true") fail("Not inside a git repository.");
if (git("status", "--porcelain")) fail("Uncommitted changes. Commit or stash them first, so the update is easy to review and undo.");
if (tryGit("remote", "get-url", remote) === null) {
  fail(`No git remote named "${remote}". Add it once:\n  git remote add ${remote} <url-or-path-of-the-template-repo>`);
}

console.log(`Fetching ${remote}/${branch} ...`);
try {
  execFileSync("git", ["fetch", "--quiet", remote, branch], { stdio: "inherit" });
} catch {
  fail(`Could not fetch ${remote} ${branch}.`);
}
const ref = `refs/remotes/${remote}/${branch}`;
if (tryGit("rev-parse", "--verify", "--quiet", ref) === null) fail(`${remote}/${branch} not found after fetch.`);

// Files the template has in its own zones.
const upstream = new Set(lines(git("ls-tree", "-r", "--name-only", ref, "--", ...TEMPLATE_DIRS)));
const upstreamAll = new Set(lines(git("ls-tree", "-r", "--name-only", ref)));
for (const f of TEMPLATE_FILES) if (upstreamAll.has(f)) upstream.add(f);
// docs/ holds the pages and images the README links to. Refresh them, but leave a clone's own docs alone.
for (const f of upstreamAll) if (f.startsWith("docs/")) upstream.add(f);

// Built-in widgets: whatever the template's builtin.ts imports.
const builtinSrc = tryGit("show", `${ref}:components/interactive/builtin.ts`) ?? "";
for (const [, name] of builtinSrc.matchAll(/from\s+["']\.\/([^"']+)["']/g)) {
  for (const ext of ["", ".tsx", ".ts"]) {
    const file = `components/interactive/${name}${ext}`;
    if (upstreamAll.has(file)) upstream.add(file);
  }
}

// Overwrite with the template's versions.
const files = [...upstream];
for (let i = 0; i < files.length; i += 200) git("checkout", ref, "--", ...files.slice(i, i + 200));

// Delete files the template removed from its zones.
const removed = lines(git("ls-files", "--", ...TEMPLATE_DIRS)).filter((f) => !upstream.has(f));
if (removed.length) git("rm", "--quiet", "--", ...removed);

const changed = git("status", "--short");
if (!changed) {
  console.log("\x1b[32m✔ Already up to date.\x1b[0m");
  process.exit(0);
}
console.log(changed);
const depsChanged = /package(-lock)?\.json/.test(changed);
console.log(`\x1b[32m✔ Engine updated from ${remote}/${branch}.\x1b[0m Review the changes above, then:`);
console.log(`  ${depsChanged ? "npm install && " : ""}npm run typecheck && npm run validate && npm run build`);
console.log('  git commit -m "Update engine from template"');
console.log("To undo instead: git reset --hard HEAD");
