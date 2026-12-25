// `npm run web`: the same guided flow as `npm run fill`, in the browser.
// A small local server (zero dependencies) that serves one page and a JSON API. It listens on 127.0.0.1 only,
// and every request needs a random token that is printed in the URL, so no other web page can drive it.
// It never commits, pushes or deploys. Close it with Ctrl+C in the terminal.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import * as C from "./core.mjs";
import { newState, createFlow, checkForm, saveSetupForm, markProblem, COST_LINE, STEPS } from "./flow.mjs";

const PAGE = path.join(import.meta.dirname, "web.html");
// Fonts and the logo, served without the token (they are public files; the Host and Origin checks still apply).
const ASSETS = {
  "Literata-VF.woff2": "font/woff2",
  "AtkinsonHyperlegibleNext-VF.woff2": "font/woff2",
  "AtkinsonHyperlegibleMono-VF.woff2": "font/woff2",
  "web.css": "text/css; charset=utf-8",
  "web.js": "text/javascript; charset=utf-8",
  "lockup.svg": "image/svg+xml",
  "favicon.svg": "image/svg+xml",
};
const NEED = { lesson: "lecture", quiz: "lecture", cards: "lecture", td: "td", tp: "tp", cheatsheet: "lecture" };

// Page names for the Build table. The terminal keeps the short labels from core.mjs.
const WEB_LABEL = { td: "Exercises (TD)", tp: "Lab (TP)", cheatsheet: "Cheatsheet" };
const plural = C.plural;

export async function startWeb({ port = 0, open = true } = {}) {
  if (!C.acquireLock()) {
    console.error("Another `npm run fill` or `npm run web` is already running in this folder. Close it first.");
    process.exit(1);
  }
  const st = newState();
  const go = (i) => (st.step = Math.max(0, Math.min(STEPS.length - 1, i)));
  const flow = createFlow(st, { go, web: true });
  const token = crypto.randomBytes(16).toString("hex");
  const clients = new Set();

  flow.refresh();
  flow.refreshInbox();
  go(flow.pickStep());
  st.msg = flow.resumeNote();
  if (Object.values(st.taskState).some((v) => v === "failed")) st.msg = "Some tasks failed last time. Retry them from Build.";

  // ---------------------------------------------------------------- snapshot
  function cellState(ch, piece) {
    const ts = st.taskState[`${ch.slug}/${piece}`];
    const p = ch.pieces[piece];
    if (ts === "running") return "writing";
    if (p.state === "filled") return "done";
    if (ts === "failed") return "failed";
    if (ts === "skipped") return "skipped";
    return ch.sources[NEED[piece]] > 0 ? "waiting" : "none";
  }
  function primary() {
    const bp = flow.buildProgress();
    const plan = st.plan;
    const files = st.inbox;
    const agent = (fn) => () => flow.needAgent(fn);
    switch (st.step) {
      case 1:
        if (files.length) return { agent: true, label: plan ? "Sort again and update the plan" : "Sort files and make a plan", run: agent(flow.runIntake) };
        return plan ? { label: "Continue to the plan", run: () => go(2) } : null;
      case 2: {
        if (!plan) return { label: "Back to files", run: () => go(1) };
        if (plan.status === "approved") return { label: "Continue to build", run: () => go(3) };
        const n = plan.gaps.length;
        return plan.chapters.length ? { label: n ? `Approve and continue (${plural(n, "warning")})` : "Approve and continue", run: () => (C.setPlanStatus("approved"), flow.refresh(), (st.msg = "Plan approved."), go(3)) } : null;
      }
      case 3:
        if (!st.status) return null;
        if (plan?.status !== "approved") return { label: "Review the plan first", run: () => go(2) };
        if (st.buildRunning) return st.paused ? { label: "Resume", run: () => (st.paused = false) } : { label: "Pause after this task", run: () => ((st.paused = true), (st.msg = "Pausing after the current task.")) };
        if (bp.left > 0 || flow.unbuilt()) return { agent: true, label: bp.done > 0 || Object.keys(st.taskState).length ? "Continue writing" : "Start writing", run: agent(() => flow.runBuild(false)) };
        if (bp.failed.length || bp.skipped.length) return { agent: true, label: `Retry ${plural(bp.failed.length + bp.skipped.length, "task")}`, run: agent(() => flow.runBuild(true)) };
        return { label: "Check the work", run: () => go(4) };
      case 4:
        if (flow.busy()) return null;
        if (st.review == null) return { agent: true, label: "Run the review", run: agent(flow.runReview) };
        return st.review.length ? { agent: true, label: `Fix all ${plural(st.review.length, "problem")}`, run: agent(() => flow.runFix(st.review, true)) } : { label: "Finish", run: () => go(5) };
      case 5:
        return { label: st.dev?.active ? "Stop the preview" : "Start the preview", run: () => flow.toggleSite() };
      default:
        return null;
    }
  }
  function snapshot() {
    const bp = flow.buildProgress();
    const s = st.status;
    const avg = st.durations.length ? st.durations.reduce((a, b) => a + b, 0) / st.durations.length : 0;
    const job = st.job;
    const cfg = C.agentConfig();
    const settings = C.loadSettings() ?? {};
    const devUrl = st.dev?.active ? (st.dev.lines.join("\n").match(/http:\/\/localhost:\d+/) ?? [])[0] ?? "" : "";
    const p = primary();
    const plan = st.plan && { ...st.plan, chapters: st.plan.chapters.map((c) => ({ ...c, files: st.step === 2 ? C.chapterFiles(c.slug) : [] })) };
    const inPlan = new Set((st.plan?.chapters ?? []).map((c) => c.slug));
    return {
      step: st.step,
      steps: STEPS,
      stepsDone: STEPS.map((_, i) => flow.stepIsDone(i)),
      msg: st.msg,
      problem: !!st.msg && st.msg === st.problemMsg,
      auth: st.auth ? { name: C.AGENT_NAMES[st.auth.preset] ?? st.auth.bin, bin: st.auth.bin } : null,
      costLine: COST_LINE,
      module: s?.module ?? "",
      sample: !!s?.sample,
      setupDone: flow.setupDone(),
      form: st.form,
      options: { widgets: C.WIDGETS, modelHints: C.MODEL_HINT, agents: Object.keys(C.PRESETS).map((k) => ({ name: k, installed: C.onPath(k), install: C.INSTALL[k] ?? "" })) },
      agent: { preset: cfg.preset, name: C.AGENT_NAMES[cfg.preset] ?? C.agentBin(), bin: C.agentBin(), install: C.INSTALL[cfg.preset] ?? "", model: cfg.model, template: cfg.template.replace("{prompt}", "<task>"), installed: C.onPath(C.agentBin()), consent: C.hasConsent() },
      savedSettings: { title: settings.title ?? "", lang: settings.lang ?? "en" },
      inbox: st.inbox.map((f) => ({ ...C.describeFile(f), ext: f.ext ?? "", kb: f.kb ?? 0, sample: (f.sample ?? "").slice(0, 200) })),
      unpackFailed: [...C.archiveFailed].map(([zip, reason]) => ({ zip, reason })),
      plan,
      planEstimate: (() => {
        const e = C.estimateBuild(C.planTasks(st.plan, st.status), st.durations);
        return { pages: e.pieces, time: e.pieces ? C.humanTime(e.seconds) : "", guess: e.guess };
      })(),
      planUndo: st.planUndo != null,
      review: st.review,
      pieces: C.PIECES.map((k) => ({ key: k, label: WEB_LABEL[k] ?? C.LABELS[k] })),
      chapters: (s?.chapters ?? []).map((ch) => ({ slug: ch.slug, title: ch.title || ch.slug, inPlan: !st.plan || inPlan.has(ch.slug), cells: Object.fromEntries(C.PIECES.map((k) => [k, cellState(ch, k)])) })),
      exam: s && s.exam.sourceFolders > 0 ? (st.taskState.exam === "running" ? "writing" : s.exam.state === "filled" ? "done" : st.taskState.exam === "failed" ? "failed" : "waiting") : null,
      preflight: C.preflight(),
      estimate: (() => {
        const e = C.estimateBuild(bp.tasks, st.durations);
        const first = flow.firstChapter();
        return { pieces: e.pieces, time: e.pieces ? C.humanTime(e.seconds) : "", guess: e.guess, first: first && { slug: first.slug, title: first.title, pieces: first.pieces, time: C.humanTime(first.seconds) } };
      })(),
      progress: { done: bp.done, total: bp.total, left: bp.left, failed: bp.failed.length, skipped: bp.skipped.length },
      failed: bp.failed.slice(0, 3).map((f) => ({ title: f.title, what: C.WHAT[f.piece], log: C.tailLog(path.join(C.logDir, f.key.replace("/", "-") + ".log"), 5) })),
      eta: avg && bp.left ? Math.round(avg * bp.left) : 0,
      elapsed: st.buildRunning ? Math.round((Date.now() - st.buildStarted) / 1000) : 0,
      buildRunning: st.buildRunning,
      paused: st.paused,
      busy: flow.busy(),
      job: job ? { label: job.label, active: job.active, code: job.code, lines: job.lines.slice(-60) } : null,
      checks: st.checks,
      dev: { active: !!st.dev?.active, url: devUrl },
      confirm: st.confirm ? { title: st.confirm.text[0], paras: st.confirm.paras ?? st.confirm.text.slice(1).filter(Boolean), command: st.confirm.command ?? "" } : null,
      primary: p ? p.label : null,
      primaryAgent: !!p?.agent,
    };
  }
  let timer = null;
  function broadcast() {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      if (!clients.size) return;
      const data = `data: ${JSON.stringify(snapshot())}\n\n`;
      for (const r of clients) r.write(data);
    }, 150);
  }
  C.setOnChange(broadcast);

  // ---------------------------------------------------------------- actions
  const fire = (fn) => {
    try {
      const r = fn();
      if (r?.catch) r.catch((e) => (markProblem(st, String(e.message ?? e)), broadcast()));
    } catch (e) {
      markProblem(st, String(e.message ?? e));
    }
  };
  const planGuard = () => {
    if (st.plan?.status === "approved") {
      markProblem(st, "The plan is approved. Reopen it to edit.");
      return false;
    }
    return true;
  };
  const ACTIONS = {
    go: (a) => go(Number(a.step)),
    primary: () => primary()?.run(),
    rescan: () => flow.refreshInbox(),
    trial: (a) => {
      const f = flow.firstChapter();
      if (!f || String(a.only ?? "") !== f.slug) return void markProblem(st, "That chapter is not available for a trial.");
      flow.needAgent(() => flow.runBuild(false, f.slug));
    },
    setup: (a) => {
      const f = { title: String(a.form?.title ?? ""), lang: String(a.form?.lang ?? "en").trim(), accent: String(a.form?.accent ?? "").trim(), widgets: String(a.form?.widgets ?? "where useful"), agent: String(a.form?.agent ?? "claude"), model: String(a.form?.model ?? "").trim() };
      if (!C.WIDGETS.includes(f.widgets) || !C.PRESETS[f.agent]) return void markProblem(st, "Unknown option in the form.");
      const bad = checkForm(f);
      if (bad) return void markProblem(st, bad);
      if (st.status?.sample && a.confirmReset !== true) return void markProblem(st, 'Type "reset" to confirm replacing the example course.');
      const err = saveSetupForm(f);
      if (err) return void markProblem(st, err);
      st.form = null;
      flow.refresh();
      flow.refreshInbox();
      st.msg = "Setup saved.";
      go(1);
    },
    plan: (a) => {
      const slug = String(a.slug ?? "");
      const ch = st.plan?.chapters.find((c) => c.slug === slug);
      if (a.op === "undo") {
        if (st.planUndo == null) return;
        fs.writeFileSync(C.planFile, st.planUndo);
        st.planUndo = null;
        return flow.refresh();
      }
      if (a.op === "approve") return C.setPlanStatus("approved"), flow.refresh();
      if (a.op === "reopen") return C.setPlanStatus("draft"), flow.refresh();
      if (!ch || !planGuard()) return;
      st.planUndo = fs.readFileSync(C.planFile, "utf8");
      if (a.op === "move") movePlanRow(slug, a.dir === "up" ? -1 : 1);
      else if (a.op === "rename" && String(a.title ?? "").trim()) C.editPlanRow(slug, ({ cells, head }) => ((cells[head.indexOf("title")] = String(a.title).replace(/[|\n]/g, " ").trim()), cells));
      else if (a.op === "exam") C.editPlanRow(slug, ({ cells, head }) => ((cells[head.indexOf("exameligible")] = ch.examEligible ? "no" : "yes"), cells));
      else if (a.op === "drop") C.editPlanRow(slug, () => null);
      flow.refresh();
    },
    // Remove an inbox file by moving it to sources/inbox/.trash, so Undo can bring it back.
    removefile: (a) => {
      const src = inboxFile(String(a.file ?? ""));
      if (!src) return;
      const rel = path.relative(path.resolve(C.inboxDir), src);
      const dest = path.resolve(C.inboxDir, ".trash", String(Date.now()), rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.renameSync(src, dest);
      (st.trash ??= {})[rel] = dest;
      flow.refreshInbox();
    },
    restorefile: (a) => {
      const rel = String(a.file ?? "");
      const from = st.trash?.[rel];
      if (!from || !fs.existsSync(from)) return;
      let dest = path.resolve(C.inboxDir, rel);
      for (let i = 2; fs.existsSync(dest); i++) dest = path.resolve(C.inboxDir, rel.replace(/(\.[^./]*)?$/, ` (${i})$1`));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.renameSync(from, dest);
      delete st.trash[rel];
      flow.refreshInbox();
    },
    pause: () => (st.paused = true),
    resume: () => (st.paused = false),
    stop: () => ((st.stop = true), (st.paused = false), C.killJob(st.job, "stopped by you"), (st.msg = "Stopping...")),
    skip: () => st.buildRunning && ((st.skipCurrent = true), C.killJob(st.job, "skipped by you")),
    stopjob: () => C.killJob(st.job, "stopped by you"),
    review: () => flow.needAgent(flow.runReview),
    // After a sign-in problem: run the same agent task again.
    tryagain: () => {
      const again = st.retry;
      st.auth = null;
      if (again) flow.needAgent(again);
    },
    fix: (a) => {
      const items = a.all ? st.review : (a.indices ?? []).map((i) => st.review?.[i]).filter(Boolean);
      if (!items?.length) return;
      flow.needAgent(() => flow.runFix(items, !!a.all));
    },
    check: (a) => ["validate", "build"].includes(a.which) && flow.runCheck(a.which),
    site: () => flow.toggleSite(),
    confirm: (a) => {
      const c = st.confirm;
      st.confirm = null;
      if (!c) return;
      if (a.yes) c.onYes();
      else st.msg = "Cancelled.";
    },
  };

  // An existing file inside the inbox (never the trash), or null.
  function inboxFile(rel) {
    const parts = rel.split(/[\\/]+/).filter(Boolean);
    if (!parts.length || parts.some((x) => x === ".." || x.startsWith("."))) return null;
    const base = path.resolve(C.inboxDir);
    const f = path.resolve(base, ...parts);
    return f.startsWith(base + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
  }
  // Swap one chapter row of the plan table with its neighbour. Chapter order is row order.
  function movePlanRow(slug, d) {
    const lines = fs.readFileSync(C.planFile, "utf8").split("\n");
    const idx = [];
    let inCh = false, head = null;
    lines.forEach((line, i) => {
      if (/^##\s/.test(line)) { inCh = /^##\s*chapters/i.test(line); head = null; }
      if (!inCh || !line.trim().startsWith("|")) return;
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (/^[-: ]+$/.test(cells.join(""))) return;
      if (!head) head = cells.map((c) => c.toLowerCase());
      else idx.push([i, cells[head.indexOf("slug")]?.replace(/`/g, "")]);
    });
    const at = idx.findIndex(([, s]) => s === slug);
    const to = at + d;
    if (at < 0 || to < 0 || to >= idx.length) return;
    [lines[idx[at][0]], lines[idx[to][0]]] = [lines[idx[to][0]], lines[idx[at][0]]];
    fs.writeFileSync(C.planFile, lines.join("\n"));
  }

  // Save one uploaded file into the inbox. rel may hold folders (a dropped folder); it can never leave the inbox.
  function uploadTarget(rel) {
    const parts = rel.split(/[\\/]+/).filter((x) => x && x !== ".");
    if (!parts.length || parts.some((x) => x === ".." || x.startsWith("."))) return null;
    const base = path.resolve(C.inboxDir);
    let target = path.resolve(base, ...parts);
    if (!target.startsWith(base + path.sep)) return null;
    for (let i = 2; fs.existsSync(target); i++) target = path.resolve(base, ...parts.slice(0, -1), parts.at(-1).replace(/(\.[^.]*)?$/, ` (${i})$1`));
    return { target, saved: path.basename(target), asked: parts.at(-1) };
  }

  // ---------------------------------------------------------------- http
  const hostOk = (req) => {
    const h = req.headers.host ?? "";
    if (!(h === `127.0.0.1:${actualPort}` || h === `localhost:${actualPort}`)) return false;
    const o = req.headers.origin;
    return !o || o === `http://${h}`;
  };
  const json = (res, code, obj) => {
    res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify(obj));
  };
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    if (!hostOk(req)) return json(res, 403, { error: "bad host" });
    if (url.pathname === "/favicon.ico") {
      res.writeHead(204);
      return res.end();
    }
    if (req.method === "GET" && url.pathname.startsWith("/assets/")) {
      const name = url.pathname.slice(8);
      if (!Object.hasOwn(ASSETS, name)) return json(res, 404, { error: "not found" });
      res.writeHead(200, { "content-type": ASSETS[name], "cache-control": /^(text)\//.test(ASSETS[name]) ? "no-cache" : "max-age=3600" });
      return res.end(fs.readFileSync(path.join(import.meta.dirname, "assets", name)));
    }
    const given = req.headers["x-fill-token"] ?? url.searchParams.get("t");
    if (given !== token) {
      res.writeHead(403, { "content-type": "text/plain" });
      return res.end("Open the link printed in your terminal. It carries a one-time token.");
    }
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self' data:; font-src 'self'" });
      return res.end(fs.readFileSync(PAGE));
    }
    if (req.method === "GET" && url.pathname === "/api/state") return json(res, 200, snapshot());
    if (req.method === "GET" && url.pathname === "/api/events") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" });
      res.write(`data: ${JSON.stringify(snapshot())}\n\n`);
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/upload") {
      const up = uploadTarget(url.searchParams.get("name") ?? "");
      if (!up) return json(res, 400, { error: "bad file name" });
      const { target } = up;
      fs.mkdirSync(path.dirname(target), { recursive: true });
      const out = fs.createWriteStream(target);
      req.pipe(out);
      out.on("finish", () => {
        flow.refreshInbox();
        broadcast();
        json(res, 200, { ok: true, saved: up.saved, renamed: up.saved !== up.asked });
      });
      out.on("error", (e) => json(res, 500, { error: e.message }));
      req.on("aborted", () => out.destroy());
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/action") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 1e6) return json(res, 413, { error: "too large" });
      }
      let a;
      try {
        a = JSON.parse(body || "{}");
      } catch {
        return json(res, 400, { error: "bad json" });
      }
      const fn = Object.hasOwn(ACTIONS, a.name) ? ACTIONS[a.name] : null;
      if (!fn) return json(res, 400, { error: "unknown action" });
      st.msg = a.name === "go" || a.name === "rescan" ? st.msg : "";
      fire(() => fn(a));
      broadcast();
      return json(res, 200, { ok: true });
    }
    json(res, 404, { error: "not found" });
  });
  let actualPort = port;
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  actualPort = server.address().port;

  // Watch the inbox and keep live logs moving.
  setInterval(() => {
    if (st.step === 1 && !flow.busy() && flow.refreshInbox()) broadcast();
    else if (st.job?.active) broadcast();
  }, 1500).unref();

  const quit = (code) => {
    for (const j of [st.job, st.dev]) C.killJob(j, "quit");
    for (const [k, v] of Object.entries(st.taskState)) if (v === "running") delete st.taskState[k];
    C.saveState(st);
    C.releaseLock();
    process.exit(code);
  };
  process.on("SIGINT", () => quit(130));
  process.on("SIGTERM", () => quit(143));
  process.on("uncaughtException", (e) => {
    for (const j of [st.job, st.dev]) C.killJob(j, "crash");
    C.releaseLock();
    console.error(e);
    process.exit(1);
  });

  const link = `http://127.0.0.1:${actualPort}/?t=${token}`;
  console.log("Sílabo, fill your module in the browser:\n\n  " + link + "\n\nPress Ctrl+C here to stop. Finished work is kept.");
  if (open) flow.openUrl(link);
  return { link, server, st, quit };
}
