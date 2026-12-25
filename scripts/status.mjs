#!/usr/bin/env node
// Usage: npm run status [-- --json]
// Prints what is filled and what is empty, per chapter, and which source files feed each piece.
// Read-only. The AI helpers use `--json` to resume a run.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const root = path.resolve(import.meta.dirname, "..");
const asJson = process.argv.includes("--json");
const read = (...p) => {
  const f = path.join(root, ...p);
  return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
};
const countFiles = (dir) => {
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    n += e.isDirectory() ? countFiles(path.join(dir, e.name)) : 1;
  }
  return n;
};

const config = read("content", "module.config.ts") ?? "";
const title = config.match(/title:\s*"([^"]*)"/)?.[1] ?? "(untitled)";
const chapters = [...config.matchAll(/\{\s*slug:\s*"([^"]+)"\s*,\s*title:\s*"([^"]*)"([^}]*)\}/g)].map((m) => ({
  slug: m[1],
  title: m[2],
  examEligible: /examEligible:\s*true/.test(m[3]),
}));
const isSample = chapters.some((c) => ["linear-algebra", "algorithms", "software-design"].includes(c.slug));

function exercises(src) {
  if (src == null) return { state: "missing", n: 0 };
  try {
    const list = matter(src).data.exercises;
    const n = Array.isArray(list) ? list.length : 0;
    return { state: n ? "filled" : "empty", n };
  } catch {
    return { state: "invalid", n: 0 };
  }
}
function lessonState(src) {
  if (src == null) return { state: "missing", n: 0 };
  const body = matter(src).content.trim();
  if (!body || /Write the lesson here\./.test(body)) return { state: "empty", n: 0 };
  return { state: "filled", n: body.split(/\s+/).length };
}
function jsonList(src, key) {
  if (src == null) return { state: "missing", n: 0 };
  try {
    const n = JSON.parse(src)[key]?.length ?? 0;
    return { state: n ? "filled" : "empty", n };
  } catch {
    return { state: "invalid", n: 0 };
  }
}
function cheatState(src) {
  if (src == null) return { state: "missing", n: 0 };
  if (!src.trim() || /label="Example" tex="a\^2 \+ b\^2 = c\^2"/.test(src)) return { state: "empty", n: 0 };
  const n = (src.match(/<(Formula|Card|Note)\b/g) ?? []).length;
  return { state: n ? "filled" : "empty", n };
}

const rows = chapters.map((c) => {
  const dir = ["content", "chapters", c.slug];
  const src = (d) => countFiles(path.join(root, "sources", c.slug, d));
  const sources = { lecture: src("lecture"), td: src("td"), solution: src("solution"), tp: src("tp"), summaries: src("summaries") };
  const pieces = {
    lesson: lessonState(read(...dir, "lesson.mdx")),
    quiz: jsonList(read(...dir, "quiz.json"), "questions"),
    cards: jsonList(read(...dir, "cards.json"), "cards"),
    td: exercises(read(...dir, "td.mdx")),
    tp: exercises(read(...dir, "tp.mdx")),
    cheatsheet: cheatState(read(...dir, "cheatsheet.mdx")),
  };
  const needs = { lesson: sources.lecture, quiz: sources.lecture, cards: sources.lecture, td: sources.td, tp: sources.tp, cheatsheet: sources.lecture };
  const todo = Object.keys(pieces).filter((k) => pieces[k].state !== "filled" && needs[k] > 0);
  return { ...c, sources, pieces, todo };
});

const examSrc = read("content", "exam.mdx");
const exam = { ...exercises(examSrc), sourceFolders: fs.existsSync(path.join(root, "sources", "exams")) ? fs.readdirSync(path.join(root, "sources", "exams"), { withFileTypes: true }).filter((e) => e.isDirectory()).length : 0 };
const inbox = countFiles(path.join(root, "sources", "inbox"));
const planFile = read("sources", "PLAN.md");
const plan = planFile ? (/^Status:\s*approved/im.test(planFile) ? "approved" : "draft") : "none";
const settings = fs.existsSync(path.join(root, ".claude", "module.settings.json"));
const sourceChapters = fs.existsSync(path.join(root, "sources"))
  ? fs.readdirSync(path.join(root, "sources"), { withFileTypes: true }).filter((e) => e.isDirectory() && !["inbox", "exams"].includes(e.name) && !chapters.some((c) => c.slug === e.name)).map((e) => e.name)
  : [];

const report = { module: title, sample: isSample, settings, inbox, plan, chapters: rows, exam, sourceFoldersWithoutChapter: sourceChapters };
if (asJson) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

const cell = (p) => (p.state === "filled" ? String(p.n) : p.state === "empty" ? "." : p.state === "invalid" ? "!" : "x");
console.log(`\n${title}${isSample ? "  (sample content: run npm run init)" : ""}`);
console.log(`settings file: ${settings ? "yes" : "no (npm run init)"}   inbox: ${inbox} file${inbox === 1 ? "" : "s"}   plan: ${plan}\n`);
if (!rows.length) console.log("No chapters yet. Run /fill-module, or: npm run new-chapter <slug> \"Title\"\n");
else {
  const w = Math.max(...rows.map((r) => r.slug.length), 7);
  console.log(`${"chapter".padEnd(w)}  lesson  quiz  cards  td  tp  sheet   sources (lec/td/sol/tp)`);
  for (const r of rows) {
    const p = r.pieces;
    const s = r.sources;
    console.log(`${r.slug.padEnd(w)}  ${cell(p.lesson).padStart(6)}  ${cell(p.quiz).padStart(4)}  ${cell(p.cards).padStart(5)}  ${cell(p.td).padStart(2)}  ${cell(p.tp).padStart(2)}  ${cell(p.cheatsheet).padStart(5)}   ${s.lecture}/${s.td}/${s.solution}/${s.tp}${r.todo.length ? `   todo: ${r.todo.join(", ")}` : ""}`);
  }
  console.log("\nnumbers = words / questions / cards / exercises / blocks.   . = empty   x = file missing   ! = invalid");
}
console.log(`exam: ${exam.n} exercise${exam.n === 1 ? "" : "s"}, ${exam.sourceFolders} source folder${exam.sourceFolders === 1 ? "" : "s"}`);
if (sourceChapters.length) console.log(`source folders without a chapter: ${sourceChapters.join(", ")}`);
const left = rows.reduce((n, r) => n + r.todo.length, 0);
console.log(left ? `\n${left} piece${left === 1 ? "" : "s"} with sources still empty.` : rows.length ? "\nNothing left that has a source file." : "");
