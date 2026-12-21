#!/usr/bin/env node
// Usage: npm run new-chapter <slug> ["Chapter title"]
// Creates content/chapters/<slug>/ with stub files and adds it to content/module.config.ts.
import fs from "node:fs";
import path from "node:path";

const [slug, ...titleParts] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const configFile = path.join(root, "content", "module.config.ts");
const MARKER = "// new-chapter:insert";

function fail(msg) {
  console.error(`\x1b[31m✖ ${msg}\x1b[0m`);
  process.exit(1);
}

if (!slug) fail('Usage: npm run new-chapter <slug> ["Chapter title"]');
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) fail(`"${slug}" is not kebab-case (a-z, 0-9, hyphens).`);

const dir = path.join(root, "content", "chapters", slug);
if (fs.existsSync(dir)) fail(`content/chapters/${slug}/ already exists.`);

const config = fs.readFileSync(configFile, "utf8");
if (new RegExp(`slug:\\s*["']${slug}["']`).test(config)) fail(`"${slug}" is already in module.config.ts.`);
if (!config.includes(MARKER)) fail(`Marker "${MARKER}" not found in content/module.config.ts.`);

const title =
  titleParts.join(" ").trim() ||
  slug.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());

const files = {
  "lesson.mdx": `---
objectives: []
prerequisites: []
# tldr: One-sentence summary.
# readingMinutes: 5
---

## First section

Write the lesson here.
`,
  "quiz.json": `{\n  "questions": []\n}\n`,
  "cards.json": `{\n  "cards": []\n}\n`,
  "td.mdx": `---
# An empty exercise list hides the TD tab. See CLAUDE.md for the exercise format.
exercises: []
---
`,
  "tp.mdx": `---
# An empty exercise list hides the TP tab. Delete this file if the chapter has no TP.
exercises: []
---
`,
  "cheatsheet.mdx": `<Formulas title="Key formulas">
  <Formula label="Example" tex="a^2 + b^2 = c^2" />
</Formulas>
`,
};

fs.mkdirSync(dir, { recursive: true });
for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), body);

const indent = config.split("\n").find((l) => l.includes(MARKER)).match(/^\s*/)[0];
const entry = `${indent}{ slug: ${JSON.stringify(slug)}, title: ${JSON.stringify(title)} },\n`;
fs.writeFileSync(configFile, config.replace(new RegExp(`^${indent}${MARKER}`, "m"), `${entry}${indent}${MARKER}`));

console.log(`\x1b[32m✔ Created content/chapters/${slug}/\x1b[0m (lesson, quiz, cards, td, tp, cheatsheet)`);
console.log(`  Added "${title}" to content/module.config.ts`);
