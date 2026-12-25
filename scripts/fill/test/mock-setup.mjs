#!/usr/bin/env node
// Usage: node scripts/fill/test/mock-setup.mjs [dir]   (default /tmp/fill-mock)
// Builds a throwaway clone of this repo with a mock course in sources/inbox/ and a slow fake agent,
// so you can try `npm run fill` without a real agent. Prints the folder; run `npm run fill` in it.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const repo = path.resolve(import.meta.dirname, "..", "..", "..");
const dir = path.resolve(process.argv[2] ?? "/tmp/fill-mock");
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: repo, encoding: "utf8" }).split("\n").filter(Boolean);
for (const f of files) {
  if (f.startsWith("docs/") || !fs.existsSync(path.join(repo, f))) continue;
  fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
  fs.copyFileSync(path.join(repo, f), path.join(dir, f));
}
fs.symlinkSync(path.join(repo, "node_modules"), path.join(dir, "node_modules"));
execFileSync("git", ["init", "-q"], { cwd: dir });

// Fresh clone state: sample module still present, no settings file. The Setup step is part of the test.
const inbox = path.join(dir, "sources", "inbox");
fs.mkdirSync(inbox, { recursive: true });
const course = {
  "ch1-counting-lecture.md": "# Counting\n\nPermutations and combinations. n choose k = n! / (k! (n-k)!).\nWorked example: choose 2 of 5.\n",
  "ch1-counting-td.md": "# TD 1\n\nExercise 1. How many ways to pick 3 books from 7?\n",
  "ch2-conditional-lecture.md": "# Conditional probability\n\nP(A|B) = P(A and B) / P(B). Independence. Bayes rule.\n",
  "ch2-conditional-td.md": "# TD 2\n\nExercise 1. Two dice are rolled. Given the sum is 7, what is P(first die is 3)?\n",
  "ch3-random-variables-lecture.md": "# Random variables\n\nExpectation and variance. E[X] = sum x P(X=x).\n",
  "notes-misc.txt": "Random scribbles. Cannot be placed in any chapter.\n",
};
for (const [name, text] of Object.entries(course)) fs.writeFileSync(path.join(inbox, name), text);
// Only the agent is preconfigured. Title, language and the rest come from the Setup form.
fs.mkdirSync(path.join(dir, ".claude"), { recursive: true });
const agent = { preset: "claude", command: `node ${path.join(repo, "scripts", "fill", "test", "mock-agent.mjs")} {prompt}`, timeoutMin: 5 };
fs.writeFileSync(path.join(dir, ".claude", "module.settings.json"), JSON.stringify({ agent }, null, 2) + "\n");
console.log(dir);
