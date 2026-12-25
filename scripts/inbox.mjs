#!/usr/bin/env node
// Usage: npm run inbox [-- --json] [--no-extract]
// Lists every file in sources/inbox/ with its type, size, page count and the first lines of text,
// so the intake agent can sort the files by content instead of guessing from the names.
// First unpacks any .zip in the inbox (see scripts/archives.mjs; --no-extract skips this). Otherwise read-only. Uses pdfinfo/pdftotext and unzip when they are installed; skips the text sample otherwise.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
import { extractInboxArchives } from "./archives.mjs";
const inbox = path.join(root, "sources", "inbox");
const asJson = process.argv.includes("--json");

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith(".")) return [];
    const f = path.join(dir, e.name);
    return e.isDirectory() ? walk(f) : [f];
  });
const squash = (s) => s.replace(/\s+/g, " ").trim().slice(0, 400);
const xmlText = (xml) => [...xml.matchAll(/<(?:a:t|w:t)[^>]*>([^<]*)</g)].map((m) => m[1]).join(" ");

function describe(file) {
  const ext = path.extname(file).slice(1).toLowerCase();
  const size = fs.statSync(file).size;
  const info = { file: path.relative(root, file), ext, kb: Math.round(size / 1024), pages: null, sample: "" };
  if (ext === "pdf") {
    const pages = run("pdfinfo", [file])?.match(/^Pages:\s+(\d+)/m)?.[1];
    info.pages = pages ? Number(pages) : null;
    const text = run("pdftotext", ["-l", "2", "-layout", file, "-"]);
    info.sample = text ? squash(text) : "";
    if (!info.sample) info.sample = "(no text layer: scanned or handwritten, read it as an image)";
  } else if (ext === "pptx") {
    const slides = run("unzip", ["-Z1", file])?.split("\n").filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)) ?? [];
    info.pages = slides.length || null;
    const first = run("unzip", ["-p", file, "ppt/slides/slide1.xml"]);
    const second = run("unzip", ["-p", file, "ppt/slides/slide2.xml"]);
    info.sample = squash(xmlText((first ?? "") + (second ?? "")));
  } else if (ext === "docx") {
    const xml = run("unzip", ["-p", file, "word/document.xml"]);
    info.sample = xml ? squash(xmlText(xml)) : "";
  } else if (ext === "ipynb") {
    try {
      const nb = JSON.parse(fs.readFileSync(file, "utf8"));
      info.pages = nb.cells?.length ?? null;
      const first = nb.cells?.find((c) => c.cell_type === "markdown");
      info.sample = squash((first?.source ?? []).join(""));
    } catch {
      info.sample = "(invalid notebook)";
    }
  } else if (["png", "jpg", "jpeg", "webp", "heic", "gif"].includes(ext)) {
    info.sample = "(image: scan or photo, read it as an image)";
  } else if (["txt", "md", "csv", "py", "tex", "json"].includes(ext)) {
    info.sample = squash(fs.readFileSync(file, "utf8").slice(0, 1000));
  }
  return info;
}

if (!process.argv.includes("--no-extract")) {
  const r = extractInboxArchives();
  for (const x of r.extracted) console.error(`extracted ${x.zip} -> sources/inbox/${x.folder}/ (${x.files} files)`);
  for (const x of r.failed) console.error(`could not extract ${x.zip}: ${x.reason}`);
}
if (!fs.existsSync(inbox)) {
  console.error("sources/inbox/ does not exist. Run: npm run init");
  process.exit(1);
}
const files = walk(inbox).sort().map(describe);
if (asJson) {
  console.log(JSON.stringify(files, null, 2));
} else if (!files.length) {
  console.log("sources/inbox/ is empty. Drop the course files there, then run /fill-module.");
} else {
  for (const f of files) {
    console.log(`${f.file}  [${f.ext || "?"}, ${f.kb} KB${f.pages ? `, ${f.pages} ${f.ext === "ipynb" ? "cells" : f.ext === "pptx" ? "slides" : "pages"}` : ""}]`);
    if (f.sample) console.log(`    ${f.sample}`);
  }
  console.log(`\n${files.length} file${files.length === 1 ? "" : "s"}.`);
}
