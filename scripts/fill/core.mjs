// Data layer of `npm run fill`: paths, settings, agent command, plan and review parsing, prompts, jobs.
// No terminal code here. Zero dependencies.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { extractInboxArchives, readArchiveIndex } from "../archives.mjs";

export const root = path.resolve(import.meta.dirname, "..", "..");
export const settingsFile = path.join(root, ".claude", "module.settings.json");
export const planFile = path.join(root, "sources", "PLAN.md");
export const reviewFile = path.join(root, "sources", "REVIEW.md");
export const inboxDir = path.join(root, "sources", "inbox");
export const configFile = path.join(root, "content", "module.config.ts");
export const logDir = path.join(root, ".fill-logs");
export const stateFile = path.join(logDir, "state.json");
export const consentFile = path.join(logDir, "consent.json");
export const lockFile = path.join(logDir, "lock");

export const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null);
export const readJson = (f) => {
  try {
    return JSON.parse(read(f) ?? "");
  } catch {
    return null;
  }
};
export const stripAnsi = (s) => s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").replace(/\r/g, "");
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

// ------------------------------------------------------------------------------------------
// Agent command. `{prompt}` becomes ONE argument (no shell). Only the claude preset was tested.
export const PRESETS = {
  claude: "claude -p {prompt} --dangerously-skip-permissions",
  codex: "codex exec --full-auto {prompt}",
  gemini: "gemini -p {prompt} --yolo",
  opencode: "opencode run --auto {prompt}",
  copilot: "copilot -p {prompt} --allow-all-tools --no-ask-user",
};
export const INSTALL = {
  claude: "npm install -g @anthropic-ai/claude-code",
  codex: "npm install -g @openai/codex",
  gemini: "npm install -g @google/gemini-cli",
  opencode: "npm install -g opencode-ai",
  copilot: "npm install -g @github/copilot",
};
// Flag that picks the model, per agent. Empty model = the agent's own default. Not used with a custom command.
export const AGENT_NAMES = { claude: "Claude Code", codex: "Codex", gemini: "Gemini CLI", opencode: "OpenCode", copilot: "GitHub Copilot CLI" };
export const MODEL_FLAG = { claude: "--model", codex: "-m", gemini: "-m", opencode: "-m", copilot: "--model" };
export const MODEL_HINT = { claude: "e.g. opus, sonnet or claude-sonnet-5-5", codex: "e.g. gpt-5-codex", gemini: "e.g. gemini-2.5-pro", opencode: "provider/model, e.g. anthropic/claude-sonnet-5-5", copilot: "e.g. claude-sonnet-4.5" };
export const MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:\/@\[\]-]{0,79}$/;
// ------------------------------------------------------------------------------------------
// First-run checks. Each row: { id, label, ok, detail, fix }. Nothing here changes any file.
export function preflight() {
  const rows = [];
  const major = Number(process.versions.node.split(".")[0]);
  rows.push({ id: "node", label: "Node.js 20 or newer", ok: major >= 20, detail: `You have ${process.versions.node}.`, fix: "Install Node 20 or newer from nodejs.org, then run this again." });
  rows.push({ id: "deps", label: "Project packages installed", ok: fs.existsSync(path.join(root, "node_modules", "next")), detail: fs.existsSync(path.join(root, "node_modules", "next")) ? "Found." : "node_modules is " + (fs.existsSync(path.join(root, "node_modules")) ? "incomplete." : "missing."), fix: "npm install" });
  const writable = ["sources", "content"].every((d) => {
    try {
      fs.accessSync(path.join(root, d), fs.constants.W_OK);
      return true;
    } catch {
      return false;
    }
  });
  rows.push({ id: "write", label: "Folders sources and content are writable", ok: writable, detail: writable ? "Found." : "The agent and the inbox need to write there.", fix: "Check the folder permissions of this clone." });
  const cfg = agentConfig();
  const bin = tokenize(cfg.template)[0];
  const found = onPath(bin);
  rows.push({ id: "agent", label: `Coding agent "${bin}"`, ok: found, word: found ? "Found, sign-in not checked" : "Not found", detail: found ? "Not checked here. If a run fails right away, sign in once in a terminal." : `"${bin}" is not on your PATH.`, fix: INSTALL[cfg.preset] ?? "See the agent's own install docs." });
  return rows;
}

// Rough time for the pieces still to write. Real timings from earlier runs win over the guess.
const PIECE_SECS = { lesson: 600, quiz: 240, cards: 180, td: 420, tp: 420, cheatsheet: 240, exam: 600 };
export function estimateBuild(tasks, durations = []) {
  const todo = tasks.filter((x) => x.applicable && !x.filled);
  const measured = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  const seconds = todo.reduce((a, x) => a + (measured || PIECE_SECS[x.piece] || 300), 0);
  return { pieces: todo.length, seconds: Math.round(seconds), guess: !measured };
}
// Tasks for the plan as it stands, before any chapter exists, so the estimate can show on the Plan screen.
export function planTasks(plan, status) {
  const tasks = [];
  for (const c of plan?.chapters ?? []) {
    const have = status?.chapters.find((x) => x.slug === c.slug);
    for (const piece of PIECES) {
      const need = NEEDS[piece] === "lecture" ? c.lecture : NEEDS[piece] === "td" ? c.td : c.tp;
      if (need) tasks.push({ piece, applicable: true, filled: have?.pieces[piece]?.state === "filled" });
    }
  }
  if ((plan?.chapters ?? []).some((c) => c.examEligible)) tasks.push({ piece: "exam", applicable: true, filled: status?.exam?.state === "filled" });
  return tasks;
}
// Files the agent filed under sources/<slug>/, as paths relative to that folder.
export function chapterFiles(slug, limit = 80) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return [];
  const base = path.join(root, "sources", slug);
  const out = [];
  const walk = (dir, rel) => {
    let names = [];
    try {
      names = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return;
    }
    for (const e of names) {
      if (out.length >= limit) return;
      if (e.name.startsWith(".")) continue;
      if (e.isDirectory()) walk(path.join(dir, e.name), rel + e.name + "/");
      else if (e.isFile()) out.push(rel + e.name);
    }
  };
  walk(base, "");
  return out;
}
// Does a failed agent run look like a sign-in problem? `quick` also counts a failure within a few seconds.
const AUTH_RE = /not logged in|log ?in\b|sign(ed)?[ -]?in|authenticat|unauthori[sz]ed|\b401\b|api key|credentials/i;
export function looksUnsigned(job, quick = false) {
  if (!job || job.active || job.code === 0) return false;
  const text = job.lines.slice(-40).join("\n");
  if (/could not start/i.test(text)) return false;
  if (AUTH_RE.test(text)) return true;
  return quick && (job.ended ?? Date.now()) - job.started < 8000 && !/\[(stopped|timed)/.test(text);
}
export function humanTime(sec) {
  const m = Math.max(1, Math.round(sec / 60));
  return m < 90 ? `${m} min` : `${Math.round(m / 6) / 10} h`;
}
export const WIDGETS = ["where useful", "every exercise", "none"];

export function tokenize(cmd) {
  const out = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m;
  while ((m = re.exec(cmd))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}
export function onPath(bin) {
  if (!bin) return false;
  if (bin.includes(path.sep)) return fs.existsSync(bin);
  const exts = process.platform === "win32" ? ["", ".cmd", ".exe", ".bat"] : [""];
  return (process.env.PATH ?? "").split(path.delimiter).some((d) => exts.some((e) => d && fs.existsSync(path.join(d, bin + e))));
}
export const loadSettings = () => readJson(settingsFile);
export function saveSettings(patch) {
  const s = loadSettings();
  if (!s) return false;
  fs.writeFileSync(settingsFile, JSON.stringify({ ...s, ...patch }, null, 2) + "\n");
  return true;
}
export function agentConfig() {
  const a = loadSettings()?.agent ?? {};
  const preset = a.preset && PRESETS[a.preset] ? a.preset : (Object.keys(PRESETS).find((k) => onPath(k)) ?? "claude");
  return { preset, model: a.model || "", template: a.command || PRESETS[preset], timeoutMin: a.timeoutMin ?? 45 };
}
export function setAgentPreset(preset) {
  const s = loadSettings();
  if (!s) return false;
  const agent = { ...(s.agent ?? {}), preset };
  delete agent.command;
  return saveSettings({ agent });
}
export const agentBin = () => tokenize(agentConfig().template)[0];
export function setAgentModel(model) {
  const s = loadSettings();
  if (!s) return false;
  const agent = { ...(s.agent ?? {}) };
  if (model) agent.model = model;
  else delete agent.model;
  return saveSettings({ agent });
}
export function agentArgv(prompt) {
  const c = agentConfig();
  const parts = tokenize(c.template);
  const flag = MODEL_FLAG[c.preset];
  // The model flag goes just before the prompt, after any subcommand (opencode run -m x ...).
  if (c.model && flag && c.template === PRESETS[c.preset] && MODEL_RE.test(c.model)) parts.splice(Math.max(1, parts.indexOf("{prompt}")), 0, flag, c.model);
  return parts.map((p) => (p === "{prompt}" ? prompt : p));
}

// Consent is remembered per clone for one exact command, in a gitignored file.
export const hasConsent = () => readJson(consentFile)?.command === agentConfig().template;
export function giveConsent() {
  fs.mkdirSync(logDir, { recursive: true });
  fs.writeFileSync(consentFile, JSON.stringify({ command: agentConfig().template }) + "\n");
}

// ------------------------------------------------------------------------------------------
// Status, inbox
function nodeJson(script, args = []) {
  const r = spawnSync(process.execPath, [path.join(root, "scripts", script), ...args], { cwd: root, encoding: "utf8", maxBuffer: 50 * 1024 * 1024 });
  if (r.status !== 0) return null;
  try {
    return JSON.parse(r.stdout);
  } catch {
    return null;
  }
}
export const getStatus = () => nodeJson("status.mjs", ["--json"]);
// Unpack zips first (a zip still being copied is left for the next poll), then list the inbox.
export const archiveFailed = new Map();
export function getInbox(onReport) {
  const rep = extractInboxArchives({ minAgeMs: 2000, skip: [...archiveFailed.keys()] });
  for (const f of rep.failed) archiveFailed.set(f.zip, f.reason);
  if (onReport && (rep.extracted.length || rep.failed.length)) onReport(rep);
  const r = nodeJson("inbox.mjs", ["--json", "--no-extract"]);
  return Array.isArray(r) ? r : (r?.files ?? []);
}
const KINDS = { pdf: "PDF", pptx: "Slides (PPTX)", ppt: "Slides (PPT)", docx: "Word document", doc: "Word document", ipynb: "Notebook", txt: "Text", md: "Text", csv: "Data file", png: "Image", jpg: "Image", jpeg: "Image", webp: "Image", zip: "Archive" };
export function describeFile(f) {
  const name = (f.file ?? "").replace(/^sources\/inbox\//, "");
  const kind = KINDS[f.ext] ?? (f.ext ? f.ext.toUpperCase() : "File");
  const bits = [kind];
  if (f.pages) bits.push(`${f.pages} pages`);
  let from = "";
  const top = (f.file ?? "").replace(/^sources\/inbox\//, "").split("/")[0];
  const hit = readArchiveIndex()[top];
  if (hit) from = `from ${hit.zip}`;
  let warn = "";
  if ((f.ext === "pdf" && !f.sample) || ["png", "jpg", "jpeg", "webp"].includes(f.ext)) warn = "scan or photo: read as an image, slower";
  return { name, text: bits.join(", "), warn, from };
}

// Copy pasted or dropped paths into the inbox. Returns the number of files copied.
export function parsePastedPaths(text) {
  const out = [];
  const re = /'([^']*)'|"([^"]*)"|((?:\\.|[^\s\\])+)/g;
  let m;
  while ((m = re.exec(text.trim()))) {
    let p = m[1] ?? m[2] ?? m[3].replace(/\\(.)/g, "$1");
    if (p.startsWith("file://")) p = decodeURIComponent(p.slice(7));
    out.push(p);
  }
  return out;
}
export function importPaths(paths) {
  fs.mkdirSync(inboxDir, { recursive: true });
  let n = 0;
  const skipped = [];
  const copy = (src, dest) => {
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
      fs.mkdirSync(dest, { recursive: true });
      for (const e of fs.readdirSync(src)) if (!e.startsWith(".")) copy(path.join(src, e), path.join(dest, e));
    } else {
      let target = dest;
      for (let i = 2; fs.existsSync(target); i++) target = dest.replace(/(\.[^.]*)?$/, ` (${i})$1`);
      fs.copyFileSync(src, target);
      n++;
    }
  };
  for (const p of paths) {
    try {
      if (!fs.existsSync(p)) {
        skipped.push(p);
        continue;
      }
      copy(p, path.join(inboxDir, path.basename(p)));
    } catch {
      skipped.push(p);
    }
  }
  return { n, skipped };
}

// ------------------------------------------------------------------------------------------
// Plan
export function parsePlan() {
  const src = read(planFile);
  if (!src) return null;
  const status = /^Status:\s*(\w+)/im.exec(src)?.[1]?.toLowerCase() ?? "draft";
  const title = /^Title:\s*(.+)$/im.exec(src)?.[1]?.trim() ?? "";
  const lang = /^Language:\s*(.+)$/im.exec(src)?.[1]?.trim() ?? "";
  const chapters = [];
  const gaps = [];
  let head = null;
  let section = "";
  for (const line of src.split("\n")) {
    if (/^##\s/.test(line)) {
      section = line.replace(/^##\s*/, "").toLowerCase();
      head = null;
      continue;
    }
    if (section.startsWith("gaps") && /^\s*-\s/.test(line)) gaps.push(line.replace(/^\s*-\s*/, ""));
    if (section.startsWith("chapters") && line.trim().startsWith("|")) {
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (/^[-: ]+$/.test(cells.join(""))) continue;
      if (!head) {
        head = cells.map((c) => c.toLowerCase());
        continue;
      }
      const get = (name) => cells[head.indexOf(name)] ?? "";
      const yes = (v) => /^yes/i.test(v);
      chapters.push({ slug: get("slug").replace(/`/g, ""), title: get("title"), lecture: yes(get("lecture")), td: yes(get("td")), solution: yes(get("solution")), tp: yes(get("tp")), summary: yes(get("summary")), examEligible: yes(get("examEligible".toLowerCase())) });
    }
  }
  return { status, title, lang, chapters, gaps };
}
export function setPlanStatus(status) {
  const src = read(planFile);
  if (src) fs.writeFileSync(planFile, src.replace(/^Status:.*$/im, `Status: ${status}`));
}
// Edit one chapter row of the plan table. fn gets {cells, head} and returns the new cells, or null to drop the row.
export function editPlanRow(slug, fn) {
  const lines = (read(planFile) ?? "").split("\n");
  let head = null;
  let inChapters = false;
  const out = [];
  for (const line of lines) {
    if (/^##\s/.test(line)) {
      inChapters = /^##\s*chapters/i.test(line);
      head = null;
    }
    if (inChapters && line.trim().startsWith("|")) {
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (!/^[-: ]+$/.test(cells.join(""))) {
        if (!head) head = cells.map((c) => c.toLowerCase());
        else if (cells[head.indexOf("slug")]?.replace(/`/g, "") === slug) {
          const next = fn({ cells, head });
          if (next) out.push("| " + next.join(" | ") + " |");
          continue;
        }
      }
    }
    out.push(line);
  }
  fs.writeFileSync(planFile, out.join("\n"));
}

export function prepareChapters(plan) {
  const made = [];
  for (const c of plan.chapters) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug)) continue;
    let cfg = read(configFile) ?? "";
    if (!new RegExp(`slug:\\s*["']${c.slug}["']`).test(cfg)) {
      const r = spawnSync(process.execPath, [path.join(root, "scripts", "new-chapter.mjs"), c.slug, c.title || c.slug], { cwd: root, encoding: "utf8" });
      if (r.status !== 0) throw new Error(`new-chapter ${c.slug}: ${(r.stderr || r.stdout).trim()}`);
      made.push(c.slug);
      cfg = read(configFile) ?? "";
    }
    if (c.examEligible) {
      const re = new RegExp(`(\\{\\s*slug:\\s*"${c.slug}"\\s*,\\s*title:\\s*"[^"]*")(\\s*\\})`);
      if (re.test(cfg) && !new RegExp(`slug:\\s*"${c.slug}"[^}]*examEligible`).test(cfg)) fs.writeFileSync(configFile, cfg.replace(re, "$1, examEligible: true$2"));
    }
  }
  return made;
}

// ------------------------------------------------------------------------------------------
// Tasks and prompts
export const PIECES = ["lesson", "quiz", "cards", "td", "tp", "cheatsheet"];
export const LABELS = { lesson: "Lesson", quiz: "Quiz", cards: "Cards", td: "TD", tp: "Lab", cheatsheet: "Sheet" };
export const WHAT = { lesson: "the lesson", quiz: "the quiz", cards: "the flashcards", td: "the exercises (TD)", tp: "the lab (TP)", cheatsheet: "the cheatsheet", exam: "the exam page", intake: "the plan", review: "the review" };
const NEEDS = { lesson: "lecture", quiz: "lecture", cards: "lecture", td: "td", tp: "tp", cheatsheet: "lecture" };
const FILES = { lesson: "lesson.mdx (and public/content/<slug>/ and new widgets, if useful)", quiz: "quiz.json", cards: "cards.json", td: "td.mdx (and widgets, if the settings ask for them)", tp: "tp.mdx (and public/content/<slug>/ for downloads)", cheatsheet: "cheatsheet.mdx" };

export function buildTasks(status) {
  const tasks = [];
  for (const ch of status.chapters)
    for (const piece of PIECES) {
      const p = ch.pieces[piece];
      tasks.push({ key: `${ch.slug}/${piece}`, slug: ch.slug, title: ch.title, piece, filled: p.state === "filled", applicable: ch.sources[NEEDS[piece]] > 0 });
    }
  if (status.exam.sourceFolders > 0) tasks.push({ key: "exam", slug: null, title: "Exam", piece: "exam", filled: status.exam.state === "filled", applicable: true });
  return tasks;
}

const COMMON =
  "You are working in a study-app repo. Read AGENTS.md and CLAUDE.md first and follow them. Module settings are in .claude/module.settings.json. " +
  "Do the work yourself: if a method file says to dispatch an agent or use the Skill tool, ignore that and follow its method. " +
  "Edit only the files named in the task, never the locked zones. Never commit, push or deploy. Run npm run validate when you finish, " +
  "and end with a short report (what you wrote, what you could not read for sure).";
export const prompts = {
  intake: () => `${COMMON}\n\nTask: sort the course files in sources/inbox/ and write the plan. Follow .claude/skills/study-app-intake/SKILL.md. Move files into sources/<slug>/..., write sources/MANIFEST.md and sources/PLAN.md with 'Status: draft'. Do not create chapters or write any content.`,
  piece: (slug, piece) => `${COMMON}\n\nTask: write the ${piece} of chapter "${slug}". Follow .claude/skills/study-app-${piece}/SKILL.md exactly. Sources are in sources/${slug}/. Write only ${FILES[piece].replace("<slug>", slug)} under content/chapters/${slug}/ (and what the parentheses name). Work on this chapter only.`,
  exam: () => `${COMMON}\n\nTask: fill the exam page content/exam.mdx from sources/exams/. Follow .claude/skills/study-app-exam/SKILL.md exactly. Edit content/exam.mdx and, if the widget policy asks, new widgets.`,
  review: () => `${COMMON}\n\nTask: review the filled module. Follow .claude/skills/study-app-review/SKILL.md. REPORT ONLY: write sources/REVIEW.md and change no content file.`,
  fix: (items) => `${COMMON}\n\nTask: fix these problems found by the review (see sources/REVIEW.md). Change only files under content/, public/content/ and components/interactive/ (your own widgets). Check each fix against the source in sources/. Problems:\n${items.map((i) => `- [${i.chapter}] ${i.text}`).join("\n")}`,
};

// ------------------------------------------------------------------------------------------
// Review
export function parseReview() {
  const src = read(reviewFile);
  if (src == null) return null;
  const items = [];
  let chapter = "General";
  let skip = false;
  for (const line of src.split("\n")) {
    const h = /^#{1,4}\s+(.*)$/.exec(line);
    if (h) {
      chapter = h[1].trim();
      skip = /summary|overview|passed|checked|coverage|method|counts|next/i.test(chapter);
      continue;
    }
    const m = /^\s*(?:[-*]|\d+[.)])\s+(.*)$/.exec(line);
    if (m && !skip && m[1].trim()) {
      const text = m[1].replace(/\*\*/g, "").trim();
      const sev = /wrong|incorrect|error|broken|fail|invalid|crash|does not (build|render)/i.test(text) ? "high" : /missing|should|unclear|mismatch|guess|not shown/i.test(text) ? "medium" : "low";
      items.push({ chapter, text, sev });
    }
  }
  return items;
}

// ------------------------------------------------------------------------------------------
// State and lock
export function loadState() {
  const s = readJson(stateFile) ?? {};
  const taskState = {};
  for (const [k, v] of Object.entries(s.taskState ?? {})) if (v === "failed" || v === "skipped") taskState[k] = v;
  return { taskState, durations: Array.isArray(s.durations) ? s.durations : [] };
}
export function saveState(st) {
  try {
    fs.mkdirSync(logDir, { recursive: true });
    fs.writeFileSync(stateFile, JSON.stringify({ taskState: st.taskState, durations: st.durations }, null, 2));
  } catch {}
}
export function acquireLock() {
  fs.mkdirSync(logDir, { recursive: true });
  const old = Number(read(lockFile));
  if (old) {
    try {
      process.kill(old, 0);
      return false;
    } catch {}
  }
  fs.writeFileSync(lockFile, String(process.pid));
  return true;
}
export const releaseLock = () => {
  try {
    if (Number(read(lockFile)) === process.pid) fs.unlinkSync(lockFile);
  } catch {}
};

// ------------------------------------------------------------------------------------------
// Jobs: one child process with a captured, log-file-backed output
let onChange = () => {};
export const setOnChange = (fn) => (onChange = fn);

export function killJob(job, why) {
  if (!job?.child || !job.active) return;
  job.lines.push(`[stopped: ${why}]`);
  try {
    process.kill(process.platform === "win32" ? job.child.pid : -job.child.pid, "SIGTERM");
  } catch {
    try {
      job.child.kill("SIGTERM");
    } catch {}
  }
}

export function startJob(label, argv, { logName, timeoutMin, shell } = {}) {
  fs.mkdirSync(logDir, { recursive: true });
  const logPath = path.join(logDir, `${logName ?? label.replace(/[^a-z0-9]+/gi, "-")}.log`);
  const log = fs.createWriteStream(logPath);
  const job = { label, lines: [], child: null, started: Date.now(), active: true, logPath, code: null };
  let buf = "";
  const push = (chunk) => {
    const text = stripAnsi(chunk.toString());
    log.write(text);
    buf += text;
    const parts = buf.split("\n");
    buf = parts.pop() ?? "";
    for (const p of parts) job.lines.push(p);
    if (job.lines.length > 400) job.lines.splice(0, job.lines.length - 400);
    onChange();
  };
  job.done = new Promise((resolve) => {
    let child;
    try {
      child = spawn(argv[0], argv.slice(1), { cwd: root, stdio: ["ignore", "pipe", "pipe"], detached: process.platform !== "win32", shell: !!shell && process.platform === "win32" });
    } catch (e) {
      job.active = false;
      job.code = -1;
      job.lines.push(`could not start: ${e.message}`);
      resolve(job);
      return;
    }
    job.child = child;
    const killer = timeoutMin ? setTimeout(() => killJob(job, `timed out after ${timeoutMin} min`), timeoutMin * 60_000) : null;
    child.stdout.on("data", push);
    child.stderr.on("data", push);
    child.on("error", (e) => job.lines.push(`could not start: ${e.message}`));
    child.on("close", (code) => {
      if (killer) clearTimeout(killer);
      if (buf) job.lines.push(buf);
      job.active = false;
      job.ended = Date.now();
      job.code = code ?? -1;
      log.end();
      onChange();
      resolve(job);
    });
  });
  return job;
}
export const lastLines = (job, n) => job.lines.map((l) => l.trim()).filter(Boolean).slice(-n);
export function tailLog(file, n) {
  const src = read(file);
  return src ? src.split("\n").map((l) => l.trim()).filter(Boolean).slice(-n) : [];
}
