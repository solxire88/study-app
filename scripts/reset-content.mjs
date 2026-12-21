#!/usr/bin/env node
// Usage: npm run reset-content "Module title" [lang]
// Empties /content for a new module: deletes every chapter, exam.mdx, public/content/ and the sample module's demo
// widgets (components/interactive/samples/ and their registry lines), then writes a fresh content/module.config.ts. Asks you to type "reset" first (or pipe it: `echo reset | npm run reset-content ...`).
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";

const [title, lang] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const contentDir = path.join(root, "content");

function fail(msg) {
  console.error(`\x1b[31m✖ ${msg}\x1b[0m`);
  process.exit(1);
}

if (!title?.trim()) fail('Usage: npm run reset-content "Module title" [lang]   e.g. npm run reset-content "Réseaux" fr');
if (lang && !/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(lang)) fail(`"${lang}" is not a language tag like "en", "fr" or "pt-BR".`);

const registryFile = path.join(root, "components", "interactive", "registry.ts");
const targets = [
  path.join(contentDir, "chapters"),
  path.join(contentDir, "exam.mdx"),
  path.join(root, "public", "content"),
  path.join(root, "components", "interactive", "samples"),
].filter((p) => fs.existsSync(p));
const registrySrc = fs.existsSync(registryFile) ? fs.readFileSync(registryFile, "utf8") : "";
const SAMPLE_BLOCK = /^[ \t]*\/\/ sample:start[^\n]*\n[\s\S]*?^[ \t]*\/\/ sample:end[^\n]*\n/gm;
const hasSampleLines = SAMPLE_BLOCK.test(registrySrc);

const chapters = fs.existsSync(path.join(contentDir, "chapters"))
  ? fs.readdirSync(path.join(contentDir, "chapters"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
  : [];

console.log("This deletes:");
for (const p of targets) console.log(`  - ${path.relative(root, p)}${p.endsWith("chapters") ? `/ (${chapters.join(", ") || "empty"})` : ""}`);
if (hasSampleLines) console.log("  - the sample widget lines in components/interactive/registry.ts");
console.log(`and rewrites content/module.config.ts with the title "${title.trim()}"${lang ? ` and lang "${lang}"` : ""}.`);
console.log('Type "reset" to continue:');

const rl = readline.createInterface({ input: process.stdin, terminal: false });
const answer = await new Promise((resolve) => {
  rl.once("line", (line) => resolve(line.trim()));
  rl.once("close", () => resolve(""));
});
rl.close();
if (answer !== "reset") fail("Cancelled. Nothing was changed.");

for (const p of targets) fs.rmSync(p, { recursive: true, force: true });
if (hasSampleLines) fs.writeFileSync(registryFile, registrySrc.replace(SAMPLE_BLOCK, ""));
fs.mkdirSync(path.join(contentDir, "chapters"), { recursive: true });
fs.writeFileSync(path.join(contentDir, "chapters", ".gitkeep"), "");

const config = `// FILLED PER CLONE. The module title and the chapter order.
// \`npm run new-chapter <slug>\` adds entries above the marker line.
const config = {
  title: ${JSON.stringify(title.trim())},
  // accent: "#3D5AF1", // optional: one colour recolours the whole app (light and dark)
  ${lang ? "" : "// "}lang: ${JSON.stringify(lang ?? "fr")}, // optional: language of the course content (default "en"); UI labels stay English
  chapters: [
    // new-chapter:insert
  ],
};

export default config;
`;
fs.writeFileSync(path.join(contentDir, "module.config.ts"), config);

console.log(`\x1b[32m✔ Content reset.\x1b[0m Next: npm run new-chapter <slug> "Chapter title"`);
