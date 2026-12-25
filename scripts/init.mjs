#!/usr/bin/env node
// Usage: npm run init                      (asks a few questions)
//        npm run init -- --title "Réseaux" --lang fr [--accent "#3D5AF1"] [--widgets "where useful"] --yes
// Sets up a fresh clone for one module in one go:
//   1. empties the sample content (runs reset-content; only when the sample module is still there)
//   2. writes the accent into content/module.config.ts
//   3. writes .claude/module.settings.json, the single settings file the AI helpers read
//   4. creates sources/inbox/ where you drop the course files
// Never deletes a module that already has its own chapters.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { spawnSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const configFile = path.join(root, "content", "module.config.ts");
const settingsFile = path.join(root, ".claude", "module.settings.json");
const WIDGET_POLICIES = ["where useful", "every exercise", "none"];

function fail(msg) {
  console.error(`\x1b[31m✖ ${msg}\x1b[0m`);
  process.exit(1);
}

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const yes = args.includes("--yes");

const config = fs.readFileSync(configFile, "utf8");
const hasSample = /slug:\s*["'](linear-algebra|algorithms|software-design)["']/.test(config) || fs.existsSync(path.join(root, "components", "interactive", "samples"));
const hasOwnChapters = !hasSample && /slug:\s*["']/.test(config);

let existing = {};
if (fs.existsSync(settingsFile)) {
  try {
    existing = JSON.parse(fs.readFileSync(settingsFile, "utf8"));
  } catch {
    fail(`${path.relative(root, settingsFile)} is not valid JSON. Fix or delete it first.`);
  }
}

const rl = process.stdin.isTTY && !yes ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
async function ask(question, fallback) {
  if (!rl) return fallback;
  const hint = fallback ? ` [${fallback}]` : "";
  const answer = (await rl.question(`${question}${hint}: `)).trim();
  return answer || fallback;
}

const currentTitle = config.match(/title:\s*"([^"]*)"/)?.[1];
const title = flag("title") ?? (await ask("Module title", hasOwnChapters ? currentTitle : undefined));
if (!title?.trim()) fail('A module title is required: npm run init -- --title "Deep Learning"');
const lang = flag("lang") ?? (await ask("Course language (BCP 47: en, fr, pt-BR)", existing.lang ?? "en"));
if (!/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(lang)) fail(`"${lang}" is not a language tag like "en", "fr" or "pt-BR".`);
const accent = flag("accent") ?? (await ask("Accent colour (hex, empty keeps the default)", existing.accent ?? ""));
if (accent && !/^#[0-9a-fA-F]{6}$/.test(accent)) fail(`"${accent}" is not a hex colour like #3D5AF1.`);
const widgets = flag("widgets") ?? (await ask(`Widgets in exercise solutions (${WIDGET_POLICIES.join(" / ")})`, existing.widgets ?? "where useful"));
if (!WIDGET_POLICIES.includes(widgets)) fail(`widgets must be one of: ${WIDGET_POLICIES.join(", ")}.`);

if (hasSample) {
  console.log("\nThe sample module (Sílabo tour) is still here. It will be deleted: chapters, exam, sample widgets.");
  const answer = rl ? (await rl.question('Type "reset" to continue: ')).trim() : yes ? "reset" : "";
  if (answer !== "reset") fail("Cancelled. Nothing was changed.");
  const run = spawnSync("node", [path.join(root, "scripts", "reset-content.mjs"), title.trim(), lang], { input: "reset\n", stdio: ["pipe", "inherit", "inherit"], encoding: "utf8" });
  if (run.status !== 0) fail("reset-content failed.");
} else if (hasOwnChapters) {
  console.log("\nThis module already has chapters. Keeping them, only updating the settings.");
}
rl?.close();

// Accent and language in module.config.ts.
let next = fs.readFileSync(configFile, "utf8");
if (accent) next = /^\s*(\/\/\s*)?accent:.*$/m.test(next) ? next.replace(/^(\s*)(\/\/\s*)?accent:.*$/m, `$1accent: "${accent}",`) : next.replace(/(title:.*\n)/, `$1  accent: "${accent}",\n`);
if (lang !== "en" || /^\s*lang:/m.test(next)) next = /^\s*(\/\/\s*)?lang:.*$/m.test(next) ? next.replace(/^(\s*)(\/\/\s*)?lang:.*$/m, `$1lang: "${lang}",`) : next.replace(/(title:.*\n)/, `$1  lang: "${lang}",\n`);
if (hasOwnChapters) next = next.replace(/title:\s*"[^"]*"/, `title: ${JSON.stringify(title.trim())}`);
fs.writeFileSync(configFile, next);

// Single settings file for the AI helpers.
const settings = {
  title: title.trim(),
  lang,
  ...(accent ? { accent } : {}),
  widgets,
  slugStyle: existing.slugStyle ?? "chapterN",
  readingLevel: existing.readingLevel ?? "simple words, short bullets",
  labFormat: existing.labFormat ?? "notebook",
  examIdPattern: existing.examIdPattern ?? "<year>-<kind>-ex<N>",
  pieces: existing.pieces ?? ["lesson", "quiz", "cards", "td", "tp", "cheatsheet", "exam"],
  parallel: existing.parallel ?? false,
  notes: existing.notes ?? "",
  ...(existing.agent ? { agent: existing.agent } : {}),
};
fs.mkdirSync(path.dirname(settingsFile), { recursive: true });
fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2) + "\n");

const inbox = path.join(root, "sources", "inbox");
fs.mkdirSync(inbox, { recursive: true });
if (!fs.existsSync(path.join(inbox, ".gitkeep"))) fs.writeFileSync(path.join(inbox, ".gitkeep"), "");

console.log(`\n\x1b[32m✔ Ready:\x1b[0m "${title.trim()}" (${lang})`);
console.log(`  settings  ${path.relative(root, settingsFile)}`);
console.log(`  inbox     sources/inbox/   <- drop every course file here, any names`);
console.log("\nNext: open Claude Code here and run  /fill-module   (or  npm run status  to see progress)");
