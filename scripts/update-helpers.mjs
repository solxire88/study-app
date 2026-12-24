#!/usr/bin/env node
// Usage: npm run update-helpers [remote] [branch] [-- --dry-run] [-- --only-new]   (defaults: template main)
// Copies the template's AI helpers into this clone: .claude/skills/study-app-*, .claude/agents/study-app-*,
// .claude/commands/*, and sources/README.md. update-engine never touches these, because a clone may tune them.
// Your own settings live in .claude/module.settings.json, which is never overwritten, so updating is safe.
// Files that exist only in the clone (your own skills and agents) are left alone.
//   --dry-run   list what would change, write nothing
//   --only-new  add helpers the clone does not have yet, keep the ones it has
// Needs a clean git tree, so the result is one diff you can review, then undo with: git checkout .
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const flags = argv.filter((a) => a.startsWith("--"));
const [remote = "template", branch = "main"] = argv.filter((a) => !a.startsWith("--"));
const dryRun = flags.includes("--dry-run");
const onlyNew = flags.includes("--only-new");

const PREFIXES = [".claude/skills/study-app-", ".claude/agents/study-app-", ".claude/commands/"];
const EXTRA = ["sources/README.md"];

function fail(msg) {
  console.error(`\x1b[31m✖ ${msg}\x1b[0m`);
  process.exit(1);
}
const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const tryGit = (...a) => {
  try {
    return git(...a);
  } catch {
    return null;
  }
};

if (tryGit("rev-parse", "--is-inside-work-tree") !== "true") fail("Not inside a git repository.");
if (!dryRun && git("status", "--porcelain")) fail("Uncommitted changes. Commit or stash them first, so the update is easy to review and undo.");
if (tryGit("remote", "get-url", remote) === null) fail(`No git remote named "${remote}". Add it once:\n  git remote add ${remote} <url-or-path-of-the-template-repo>`);

console.log(`Fetching ${remote}/${branch} ...`);
try {
  execFileSync("git", ["fetch", "--quiet", remote, branch], { stdio: "inherit" });
} catch {
  fail(`Could not fetch ${remote} ${branch}.`);
}
const ref = `refs/remotes/${remote}/${branch}`;
if (tryGit("rev-parse", "--verify", "--quiet", ref) === null) fail(`${remote}/${branch} not found after fetch.`);

const upstream = git("ls-tree", "-r", "--name-only", ref).split("\n").filter((f) => PREFIXES.some((p) => f.startsWith(p)) || EXTRA.includes(f));
const added = [];
const changed = [];
for (const f of upstream) {
  const theirs = execFileSync("git", ["show", `${ref}:${f}`], { encoding: "buffer", maxBuffer: 20 * 1024 * 1024 });
  const exists = fs.existsSync(f);
  if (!exists) added.push(f);
  else if (!onlyNew && !fs.readFileSync(f).equals(theirs)) changed.push(f);
  else continue;
  if (dryRun) continue;
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, theirs);
}

const verb = dryRun ? "would be" : "were";
console.log(`\n${added.length} new file${added.length === 1 ? "" : "s"} ${verb} added, ${changed.length} ${verb} updated.`);
for (const f of added) console.log(`  + ${f}`);
for (const f of changed) console.log(`  ~ ${f}`);
if (!dryRun && added.length + changed.length) {
  git("add", "--", ...added, ...changed);
  console.log("\nStaged, not committed. Review with: git diff --staged   Undo with: git reset --hard HEAD");
}
if (!fs.existsSync(".claude/module.settings.json")) console.log("\nNo .claude/module.settings.json yet. Create it with: npm run init");
