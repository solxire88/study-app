#!/usr/bin/env node
// Usage: npm run parallel -- prepare <slug...>   copy the repo into .parallel/<slug>/ so chapters can be filled side by side
//        npm run parallel -- collect <slug...>   bring each finished chapter back into the main repo
//        npm run parallel -- clean               delete .parallel/
// Why: every chapter writer edits components/interactive/registry.ts and builds into out/, so two writers in one
// folder collide. Each copy is a private workspace (node_modules and sources are symlinked, not copied).
// collect copies back: content/chapters/<slug>/, public/content/<slug>/, and the widget files the copy added,
// then merges the registry lines of all copies (union). It stops on a widget name clash and changes nothing then.
// No git commits are made. Run `npm run build` in the main repo afterwards: copies only run validate and typecheck.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const par = path.join(root, ".parallel");
const [cmd, ...slugs] = process.argv.slice(2);
const SKIP = new Set(["node_modules", ".next", "out", ".git", ".parallel", ".playwright-mcp", ".vercel", "sources"]);
const registryRel = path.join("components", "interactive", "registry.ts");

function fail(msg) {
  console.error(`\x1b[31m✖ ${msg}\x1b[0m`);
  process.exit(1);
}
const walk = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
    : [];

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const a = path.join(from, e.name);
    const b = path.join(to, e.name);
    if (e.isDirectory()) copyTree(a, b);
    else fs.copyFileSync(a, b);
  }
}

function needSlugs() {
  if (!slugs.length) fail("Give at least one chapter slug.");
  const config = fs.readFileSync(path.join(root, "content", "module.config.ts"), "utf8");
  for (const s of slugs) if (!new RegExp(`slug:\\s*["']${s}["']`).test(config)) fail(`"${s}" is not in content/module.config.ts. Create it first: npm run new-chapter ${s} "Title"`);
}

if (cmd === "prepare") {
  needSlugs();
  for (const s of slugs) {
    const dir = path.join(par, s);
    if (fs.existsSync(dir)) fail(`.parallel/${s}/ already exists. Collect or clean it first.`);
    copyTree(root, dir);
    fs.symlinkSync(path.join(root, "node_modules"), path.join(dir, "node_modules"), "dir");
    fs.symlinkSync(path.join(root, "sources"), path.join(dir, "sources"), "dir");
    console.log(`\x1b[32m✔\x1b[0m .parallel/${s}/  (work only on chapter "${s}" there; run validate and typecheck, not build)`);
  }
} else if (cmd === "collect") {
  needSlugs();
  const mainRegistry = fs.readFileSync(path.join(root, registryRel), "utf8");
  const mainWidgets = new Set(fs.readdirSync(path.join(root, "components", "interactive")));
  const newWidgets = new Map(); // file name -> slug that made it
  const regLines = [];
  for (const s of slugs) {
    const dir = path.join(par, s);
    if (!fs.existsSync(dir)) fail(`.parallel/${s}/ does not exist. Run prepare first.`);
    for (const f of fs.readdirSync(path.join(dir, "components", "interactive"))) {
      if (mainWidgets.has(f)) continue;
      if (newWidgets.has(f)) fail(`Widget file ${f} was made by both "${newWidgets.get(f)}" and "${s}". Rename one, then collect again. Nothing was changed.`);
      newWidgets.set(f, s);
    }
    const reg = fs.readFileSync(path.join(dir, registryRel), "utf8");
    const mainLines = new Set(mainRegistry.split("\n"));
    regLines.push(...reg.split("\n").filter((l) => !mainLines.has(l) && l.trim()));
  }
  const names = new Map();
  for (const l of regLines) {
    const key = l.match(/^\s*(?:import\s+\{?\s*(\w+)|(\w+)\s*[,:])/);
    const name = key?.[1] ?? key?.[2];
    if (name && /^\s*import/.test(l)) {
      if (names.has(name) && names.get(name) !== l) fail(`Two chapters import a different "${name}". Rename one widget. Nothing was changed.`);
      names.set(name, l);
    }
  }
  // All checks passed: apply.
  for (const s of slugs) {
    const dir = path.join(par, s);
    for (const rel of [path.join("content", "chapters", s), path.join("public", "content", s)]) {
      if (!fs.existsSync(path.join(dir, rel))) continue;
      fs.rmSync(path.join(root, rel), { recursive: true, force: true });
      copyTree(path.join(dir, rel), path.join(root, rel));
    }
    // The copy's module.config.ts may carry flags (examEligible, lang) set while filling: keep the main one.
  }
  for (const [file] of newWidgets) {
    const from = path.join(par, newWidgets.get(file), "components", "interactive", file);
    const to = path.join(root, "components", "interactive", file);
    if (fs.statSync(from).isDirectory()) copyTree(from, to);
    else fs.copyFileSync(from, to);
  }
  let reg = mainRegistry;
  const imports = [...new Set(regLines.filter((l) => /^\s*import\b/.test(l)))];
  const entries = [...new Set(regLines.filter((l) => !/^\s*import\b/.test(l) && /^\s*[\w"']+\s*[:,]/.test(l)))];
  const lastImport = [...reg.matchAll(/^import .*$/gm)].pop();
  if (imports.length && lastImport) reg = reg.slice(0, lastImport.index + lastImport[0].length) + "\n" + imports.join("\n") + reg.slice(lastImport.index + lastImport[0].length);
  const close = reg.lastIndexOf("}");
  if (entries.length && close > 0) reg = reg.slice(0, close).replace(/\s*$/, "\n") + entries.join("\n") + "\n" + reg.slice(close);
  fs.writeFileSync(path.join(root, registryRel), reg);
  console.log(`\x1b[32m✔ Collected\x1b[0m ${slugs.join(", ")}: ${newWidgets.size} new widget file(s), ${imports.length} registry import(s).`);
  console.log("Next: npm run typecheck && npm run validate && npm run build   then: npm run parallel -- clean");
} else if (cmd === "clean") {
  fs.rmSync(par, { recursive: true, force: true });
  console.log("\x1b[32m✔\x1b[0m .parallel/ removed");
} else {
  fail("Usage: npm run parallel -- prepare|collect <slug...>   or   npm run parallel -- clean");
}
