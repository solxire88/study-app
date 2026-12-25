#!/usr/bin/env node
// Usage: node scripts/archives.mjs        (also runs inside `npm run inbox` and `npm run fill`)
// Unpacks every .zip in sources/inbox/ into sources/inbox/<zip name>/ and moves the zip to
// sources/inbox/.archives/ (nothing is deleted). Needs the `unzip` command.
//  - A zip at the top of an unpacked archive (or of its single top folder) is unpacked too, one level deep.
//    Zips deeper down stay zipped: they are usually datasets that a lab needs.
//  - Entries that are absolute or climb out with ".." make the whole archive be refused.
//  - __MACOSX/ and .DS_Store are dropped, and symbolic links are removed after unpacking.
//  - A zip modified in the last `minAgeMs` is skipped, so a file still being copied is not read half done.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const inbox = path.join(root, "sources", "inbox");
const archives = path.join(inbox, ".archives");
const indexFile = path.join(archives, "index.json");

export const readArchiveIndex = () => {
  try {
    return JSON.parse(fs.readFileSync(indexFile, "utf8"));
  } catch {
    return {};
  }
};

const uniqueDir = (base) => {
  let d = base;
  for (let i = 2; fs.existsSync(d); i++) d = `${base} (${i})`;
  return d;
};
function countAndClean(dir) {
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isSymbolicLink()) fs.unlinkSync(f);
    else if (e.isDirectory()) n += countAndClean(f);
    else if (e.name === ".DS_Store") fs.unlinkSync(f);
    else n++;
  }
  return n;
}
const zipsIn = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && /\.zip$/i.test(e.name)).map((e) => path.join(dir, e.name))
    : [];

function extractOne(zip, depth, minAgeMs, report, index) {
  const rel = path.relative(inbox, zip);
  if (Date.now() - fs.statSync(zip).mtimeMs < minAgeMs) return;
  const list = spawnSync("unzip", ["-Z1", zip], { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 });
  if (list.error || list.status !== 0) return void report.failed.push({ zip: rel, reason: list.error ? "the unzip command is not installed" : "not a readable zip (corrupt or password protected)" });
  const bad = list.stdout.split("\n").find((n) => n && (path.isAbsolute(n) || n.split(/[\\/]/).includes("..")));
  if (bad) return void report.failed.push({ zip: rel, reason: `unsafe entry "${bad}", archive refused` });

  const dest = uniqueDir(path.join(path.dirname(zip), path.basename(zip).replace(/\.zip$/i, "")));
  fs.mkdirSync(dest, { recursive: true });
  const r = spawnSync("unzip", ["-o", "-q", zip, "-d", dest, "-x", "__MACOSX/*", "*/__MACOSX/*", "*.DS_Store"], { encoding: "utf8" });
  if (r.status !== 0 && r.status !== 1) {
    fs.rmSync(dest, { recursive: true, force: true });
    return void report.failed.push({ zip: rel, reason: (r.stderr || "unzip failed").trim().split("\n")[0] });
  }
  const files = countAndClean(dest);
  fs.mkdirSync(archives, { recursive: true });
  const kept = path.join(archives, path.basename(zip));
  fs.renameSync(zip, fs.existsSync(kept) ? uniqueDir(kept.replace(/\.zip$/i, "")) + ".zip" : kept);
  const folder = path.relative(inbox, dest);
  index[folder] = { zip: path.basename(zip), files };
  report.extracted.push({ zip: rel, folder, files });
  if (depth < 1) {
    // Archives usually hold one top folder: look for zips at the top of the unpacked content, not deeper.
    const top = fs.readdirSync(dest, { withFileTypes: true });
    const base = top.length === 1 && top[0].isDirectory() ? path.join(dest, top[0].name) : dest;
    for (const inner of zipsIn(base)) extractOne(inner, depth + 1, 0, report, index);
  }
}

export function extractInboxArchives({ minAgeMs = 0, skip = [] } = {}) {
  const report = { extracted: [], failed: [] };
  if (!fs.existsSync(inbox)) return report;
  const index = readArchiveIndex();
  // Top level and plain sub-folders of the inbox, but never the archive store or unpacked output of this run.
  const walk = (dir) => {
    for (const z of zipsIn(dir)) if (!skip.includes(path.relative(inbox, z))) extractOne(z, 0, minAgeMs, report, index);
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory() || e.name.startsWith(".")) continue;
      const rel = path.relative(inbox, path.join(dir, e.name));
      // Never walk into folders that came out of an archive (this run or an earlier one).
      if (Object.keys(index).some((k) => k === rel || k.startsWith(rel + "/"))) continue;
      walk(path.join(dir, e.name));
    }
  };
  walk(inbox);
  if (report.extracted.length) {
    fs.mkdirSync(archives, { recursive: true });
    fs.writeFileSync(indexFile, JSON.stringify(index, null, 2) + "\n");
  }
  return report;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = extractInboxArchives();
  for (const x of r.extracted) console.log(`extracted ${x.zip} -> sources/inbox/${x.folder}/ (${x.files} files)`);
  for (const x of r.failed) console.error(`could not extract ${x.zip}: ${x.reason}`);
  if (!r.extracted.length && !r.failed.length) console.log("No zip files in sources/inbox/.");
  process.exit(r.failed.length ? 1 : 0);
}
