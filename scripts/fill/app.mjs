// `npm run fill`: a guided terminal flow that fills a Sílabo module with a coding agent.
// Steps: Setup, Files, Plan, Build, Review, Done. Enter always does the highlighted next action.
import path from "node:path";
import * as C from "./core.mjs";
import { S, t, L, ok, bad, warn, dim, bold, accent, paint, rule, bar, wrap, mmss, makeDecoder } from "./term.mjs";
import { newState, createFlow, checkForm, saveSetupForm, STEPS } from "./flow.mjs";

const FIELDS = ["title", "lang", "accent", "widgets", "agent", "model"];

const st = newState();

const go = (i) => {
  st.step = Math.max(0, Math.min(STEPS.length - 1, i));
  st.sel = 0;
  st.scroll = 0;
};
const { firstChapter, resumeNote, refresh, refreshInbox, setupDone, buildProgress, unbuilt, stepIsDone, pickStep, busy, needAgent, runIntake, runReview, runFix, runBuild, runCheck, toggleSite } = createFlow(st, { go });

// ------------------------------------------------------------------------------------------
// Setup
function cycle(list, cur, dir = 1) {
  return list[(list.indexOf(cur) + dir + list.length) % list.length];
}
function applySetup() {
  const f = st.form;
  const bad = checkForm(f);
  if (bad) return void (st.msg = bad);
  const run = () => {
    const err = saveSetupForm(f);
    if (err) return void (st.msg = err);
    st.form = null;
    refresh();
    refreshInbox();
    st.msg = "Setup saved.";
    go(1);
  };
  if (st.status?.sample) {
    st.input = {
      label: 'This folder still holds the example course that came with Sílabo. Your course replaces it. Your own files are never touched. Type "reset" to continue',
      value: "",
      onSubmit: (v) => (v.trim() === "reset" ? run() : void (st.msg = "Cancelled. Nothing was changed.")),
    };
  } else run();
}

// ------------------------------------------------------------------------------------------
// Screens. Each returns { lines, primary, secondary, keys, count, scrollable, help }.
function screenSetup() {
  const f = st.form ?? { title: "", lang: "en", accent: "", widgets: "where useful", agent: "claude", model: "" };
  const rows = [
    ["Module title", f.title || dim("(required)"), "Enter to type"],
    ["Language", f.lang, "course language, for example en or fr"],
    ["Accent colour", f.accent || "default", "optional hex like #3d5af1"],
    ["Widgets in solutions", f.widgets, "Enter to change"],
    ["Coding agent", f.agent, "Enter to change"],
    ["Model", f.model || dim("(agent default)"), C.MODEL_HINT[f.agent] ?? "optional"],
  ];
  const lines = [L(bold("Set up your module")), L(dim("A few answers once. You can change them later in .claude/module.settings.json.")), L("")];
  rows.forEach(([name, value, hint], i) => {
    const on = st.sel === i;
    lines.push([t(`${on ? ">" : " "} ${name.padEnd(22)}`, on ? S.inv : ""), t(" "), typeof value === "string" ? t(value, S.bold) : value, t("   " + (on ? hint : ""), S.dim)]);
  });
  lines.push(L(""));
  lines.push(L(bold("Before you start")));
  for (const c of C.preflight()) lines.push(L(`  ${c.ok ? "Ready" : "Fix  "}  ${c.label}`, c.ok ? (c.word ? dim("   " + c.word) : "") : dim("   " + c.fix)));
  lines.push(L(""));
  lines.push(L(bold("Agents on this computer")));
  for (const k of Object.keys(C.PRESETS)) lines.push(L(`  ${k.padEnd(8)}`, C.onPath(k) ? ok("installed") : warn("not found"), C.onPath(k) ? "" : dim("   install: " + C.INSTALL[k])));
  if (!C.onPath(f.agent)) lines.push(L(""), L(warn(`  "${f.agent}" is not installed. You can finish setup now, but install it before you sort your files (the next step).`)));
  if (f.agent !== "claude") lines.push(L(dim("  Only the claude preset was tested. For the others, check the flags in the settings file.")));
  if (st.status?.sample) lines.push(L(""), L(warn("  The example course is still here. Your course replaces it after you type reset.")));
  const cont = st.sel === FIELDS.length;
  lines.push(L(""), L(t(`${cont ? ">" : " "} Save and continue`, cont ? S.inv : S.bold)));
  return {
    lines,
    count: FIELDS.length + 1,
    primary: { label: cont ? "Save and continue" : ["Edit", "Edit", "Edit", "Change", "Change", "Edit"][st.sel], run: () => setupEnter() },
    secondary: [["c", "Save and continue"]],
    keys: { c: () => applySetup() },
    help: ["Fill the form, then choose Save and continue.", "up/down moves, Enter edits or changes the highlighted row."],
  };
}
function setupEnter() {
  const f = st.form;
  const i = st.sel;
  if (i === 0 || i === 1 || i === 2 || i === 5) {
    const key = FIELDS[i];
    st.input = { label: ["Module title", "Language code", "Accent colour (hex, empty for default)", "", "", "Model name (empty for the agent default)"][i], value: f[key], onSubmit: (v) => (f[key] = v.trim()) };
  } else if (i === 3) f.widgets = cycle(C.WIDGETS, f.widgets);
  else if (i === 4) f.agent = cycle(Object.keys(C.PRESETS), f.agent);
  else applySetup();
}

function screenFiles() {
  const files = st.inbox;
  const lines = [L(bold("Your course files")), L(dim("Drag files onto this window, or copy them into sources/inbox/.")), L("")];
  if (!files.length) {
    lines.push(L("  Nothing here yet."));
    lines.push(L(dim("  Slides, exercise sheets, solutions, lab notebooks, past exams, scans. Any names, any folders.")));
  }
  files.forEach((f, i) => {
    const d = C.describeFile(f);
    const on = i === st.sel;
    lines.push([t(`${on ? ">" : " "} ${d.name.slice(0, 44).padEnd(45)}`, on ? S.inv : ""), t("  " + d.text + (d.from ? ", " + d.from : ""), S.dim), d.warn ? warn("   " + d.warn) : t("")]);
  });
  for (const [zip, reason] of C.archiveFailed) lines.push(L(warn(`  Could not unpack ${zip}: ${reason}. Unzip it yourself into the inbox.`)));
  const cur = files[st.sel];
  if (cur?.sample) lines.push(L(""), L(dim("  " + cur.sample.slice(0, 200))));
  const hasPlan = st.plan != null;
  return {
    lines,
    count: files.length,
    primary: files.length ? { label: hasPlan ? "Sort again and update the plan" : "Sort files and make a plan", run: () => needAgent(runIntake) } : hasPlan ? { label: "Continue to the plan", run: () => go(2) } : null,
    secondary: [["r", "Rescan"], ...(hasPlan ? [["n", "Skip to the plan"]] : [])],
    keys: { r: () => refreshInbox(), n: () => go(2) },
    help: ["The agent reads every file, files it under a chapter and writes a plan you approve next.", "Dragging a file onto the terminal pastes its path, and the file is copied into the inbox."],
  };
}

function yn(v, word) {
  return v ? word : null;
}
function screenPlan() {
  const p = st.plan;
  if (!p) return { lines: [L(bold("No plan yet")), L(""), L("  Go to Files and press Enter. The agent sorts your files and writes the plan.")], primary: { label: "Back to files", run: () => go(1) }, secondary: [], keys: {} };
  const w = (process.stdout.columns || 80) - 6;
  const lines = [L(p.status === "approved" ? ok("Plan approved") : warn("Plan ready for your review"), dim(`   ${p.title || "untitled"}  (${p.lang || "?"})`)), L("")];
  p.chapters.forEach((c, i) => {
    const on = i === st.sel;
    const has = [yn(c.lecture, "lecture"), yn(c.td, "TD"), yn(c.solution, "solution"), yn(c.tp, "lab"), yn(c.summary, "summary")].filter(Boolean);
    const no = [!c.lecture && "lecture", !c.tp && "lab"].filter(Boolean);
    lines.push([t(`${on ? ">" : " "} ${String(i + 1).padStart(2)}. ${c.title || c.slug}`, on ? S.inv : S.bold), t(`  (${c.slug})`, S.dim)]);
    lines.push(L(dim(`      ${has.length ? "Has " + has.join(", ") : "No files found"}${no.length ? ". No " + no.join(" or ") : ""}.${c.examEligible ? " Counts for the exam page." : ""}`)));
  });
  if (!p.chapters.length) lines.push(L(bad("  The plan has no chapter rows. Go back to Files and sort again.")));
  if (p.gaps.length) {
    lines.push(L(""), L(warn("Check these before you approve")));
    for (const g of p.gaps) wrap(g, w).forEach((l, i) => lines.push(L(i ? "    " + l : "  - " + l)));
  }
  const approved = p.status === "approved";
  const guard = () => {
    if (approved) {
      st.msg = "The plan is approved. Press u to reopen it for edits.";
      return false;
    }
    return true;
  };
  return {
    lines,
    count: p.chapters.length,
    primary: approved ? { label: "Continue to build", run: () => go(3) } : p.chapters.length ? { label: "Approve and continue", run: () => (C.setPlanStatus("approved"), refresh(), (st.msg = "Plan approved."), go(3)) } : null,
    secondary: approved ? [["u", "Reopen the plan"]] : [["r", "Rename"], ["e", "Exam on/off"], ["x", "Drop chapter"]],
    keys: {
      r: () => {
        const c = p.chapters[st.sel];
        if (c && guard()) st.input = { label: `Title for ${c.slug}`, value: c.title, onSubmit: (v) => v.trim() && (C.editPlanRow(c.slug, ({ cells, head }) => ((cells[head.indexOf("title")] = v.trim()), cells)), refresh()) };
      },
      e: () => {
        const c = p.chapters[st.sel];
        if (c && guard()) (C.editPlanRow(c.slug, ({ cells, head }) => ((cells[head.indexOf("exameligible")] = c.examEligible ? "no" : "yes"), cells)), refresh());
      },
      x: () => {
        const c = p.chapters[st.sel];
        if (c && guard()) st.confirm = { text: [`Drop "${c.title || c.slug}" from the plan?`, "Its files stay in sources/. Only the plan row is removed."], onYes: () => (C.editPlanRow(c.slug, () => null), refresh(), (st.sel = 0)) };
      },
      u: () => (C.setPlanStatus("draft"), refresh()),
    },
    help: ["This is what will be built. Rename titles, drop chapters you do not want, switch exam on or off.", "Approve when it looks right. Nothing is written before you approve."],
  };
}

const CELL = { running: ["writing", S.blue], failed: ["failed", S.red], skipped: ["skipped", S.yellow], done: ["done", S.green], waiting: ["waiting", ""], none: ["-", S.dim] };
function cellFor(ch, piece) {
  const key = `${ch.slug}/${piece}`;
  const ts = st.taskState[key];
  const p = ch.pieces[piece];
  const need = { lesson: "lecture", quiz: "lecture", cards: "lecture", td: "td", tp: "tp", cheatsheet: "lecture" }[piece];
  const k = ts === "running" ? "running" : p.state === "filled" ? "done" : ts === "failed" ? "failed" : ts === "skipped" ? "skipped" : ch.sources[need] > 0 ? "waiting" : "none";
  return t(CELL[k][0].padEnd(9), CELL[k][1]);
}
function screenBuild() {
  const s = st.status;
  if (!s) return { lines: [L("Loading...")], primary: null, secondary: [], keys: {} };
  const bp = buildProgress();
  const approved = st.plan?.status === "approved";
  const w = process.stdout.columns || 80;
  const lines = [];
  const elapsed = st.buildRunning ? Math.round((Date.now() - st.buildStarted) / 1000) : 0;
  const avg = st.durations.length ? st.durations.reduce((a, b) => a + b, 0) / st.durations.length : 0;
  const eta = avg && bp.left ? mmss(Math.round(avg * bp.left)) : "";
  lines.push(L(bold("Writing your module"), dim(`   ${bp.done} of ${bp.total} done${st.buildRunning ? `   ${mmss(elapsed)} so far` : ""}${st.buildRunning && eta ? `   about ${eta} left` : !st.buildRunning && eta && bp.left ? `   about ${eta} to go` : ""}`)));
  lines.push(L(bar(bp.total ? bp.done / bp.total : 0, Math.max(10, Math.min(60, w - 6)))));
  const est = C.estimateBuild(bp.tasks, st.durations);
  const first = approved && !st.buildRunning ? firstChapter() : null;
  if (!st.buildRunning && est.pieces) lines.push(L(dim(`  ${C.plural(est.pieces, "page")} to write, about ${C.humanTime(est.seconds)}${est.guess ? " (a rough guess)" : ""}.` + (first ? `  Press t to write "${first.title}" first.` : ""))));
  lines.push(L(""));
  lines.push(L(dim("  " + "".padEnd(25) + C.PIECES.map((x) => C.LABELS[x].padEnd(9)).join(""))));
  s.chapters.forEach((ch, i) => {
    const on = i === st.sel;
    lines.push([t(`${on ? ">" : " "} ${(ch.title || ch.slug).slice(0, 24).padEnd(25)}`, on ? S.inv : ""), ...C.PIECES.map((x) => cellFor(ch, x))]);
  });
  if (!s.chapters.length) lines.push(L(dim("  Chapters are created from the approved plan when you start.")));
  if (s.exam.sourceFolders > 0) lines.push([t("  " + "Exam".padEnd(26)), (() => { const e = st.taskState.exam === "running" ? CELL.running : s.exam.state === "filled" ? CELL.done : st.taskState.exam === "failed" ? CELL.failed : CELL.waiting; return t(e[0], e[1]); })()]);
  lines.push(L(""));
  if (busy() && st.job?.active) lines.push(L(t("Now: ", S.blue + S.bold), `${st.job.label}`, dim("   " + (C.lastLines(st.job, 1)[0] ?? "starting...").slice(0, 70))));
  for (const f of bp.failed.slice(0, 2)) {
    lines.push(L(bad(`Failed: ${f.title}, ${C.WHAT[f.piece]}`)));
    for (const l of C.tailLog(path.join(C.logDir, f.key.replace("/", "-") + ".log"), 4)) lines.push(L(dim("   " + l)));
  }
  if (st.showLog && st.job) for (const l of C.lastLines(st.job, 10)) lines.push(L(dim("   " + l)));

  let primary;
  if (!approved) primary = { label: "Review the plan first", run: () => go(2) };
  else if (st.buildRunning) primary = st.paused ? { label: "Resume", run: () => (st.paused = false) } : { label: "Pause after this task", run: () => ((st.paused = true), (st.msg = "Pausing after the current task.")) };
  else if (bp.left > 0 || unbuilt()) primary = { label: bp.done > 0 || Object.keys(st.taskState).length ? "Continue writing" : "Start writing", run: () => needAgent(() => runBuild(false)) };
  else if (bp.failed.length || bp.skipped.length) primary = { label: `Retry ${C.plural(bp.failed.length + bp.skipped.length, "task")}`, run: () => needAgent(() => runBuild(true)) };
  else primary = { label: "Check the work", run: () => go(4) };
  return {
    lines,
    count: s.chapters.length,
    primary,
    secondary: st.buildRunning ? [["s", "Skip this task"], ["x", "Stop now"], ["l", "Agent log"]] : [["l", "Agent log"], ...(first ? [["t", "Write one chapter first"]] : []), ...(bp.failed.length ? [["c", "Go on anyway"]] : [])],
    keys: {
      x: () => ((st.stop = true), (st.paused = false), C.killJob(st.job, "stopped by you"), (st.msg = "Stopping...")),
      s: () => st.buildRunning && ((st.skipCurrent = true), C.killJob(st.job, "skipped by you")),
      l: () => (st.showLog = !st.showLog),
      t: () => first && needAgent(() => runBuild(false, first.slug)),
      c: () => go(4),
    },
    help: ["The agent writes one page at a time. You can close this window: finished files are kept, and the next run continues.", "A failed task never stops the run. Retry it at the end, or skip it."],
  };
}

function screenReview() {
  const items = st.review;
  const lines = [];
  if (items == null) {
    lines.push(L(bold("Check the work")), L(""), L("  The reviewer re-solves every answer key, compares exercises with your sources and reads every page."), L(dim("  It only reports. It changes no content.")));
    return { lines, primary: busy() ? null : { label: "Run the review", run: () => needAgent(runReview) }, secondary: [["n", "Skip to Done"]], keys: { n: () => go(5) }, help: ["The review writes sources/REVIEW.md."] };
  }
  lines.push(L(items.length ? warn(`${C.plural(items.length, "problem")} to look at`) : ok("No problems found")));
  lines.push(L(""));
  if (st.rawReview) for (const l of (C.read(C.reviewFile) ?? "").split("\n")) lines.push(L(l));
  else {
    let last = "";
    items.forEach((it, i) => {
      if (it.chapter !== last) {
        lines.push(L(bold(it.chapter)));
        last = it.chapter;
      }
      const on = i === st.sel;
      const sev = it.sev === "high" ? bad("high  ") : it.sev === "medium" ? warn("medium") : dim("low   ");
      lines.push([t(on ? "> " : "  ", on ? S.inv : ""), sev, t("  " + it.text, on ? S.inv : "")]);
    });
  }
  const hasItems = items.length > 0;
  return {
    lines,
    scrollable: st.rawReview,
    count: items.length,
    primary: busy() ? null : hasItems ? { label: `Fix all ${C.plural(items.length, "problem")}`, run: () => needAgent(() => runFix(items, true)) } : { label: "Finish", run: () => go(5) },
    secondary: hasItems ? [["f", "Fix this one"], ["v", "Run review again"], ["o", "Raw report"], ["n", "Skip to Done"]] : [["v", "Run review again"]],
    keys: {
      f: () => items[st.sel] && needAgent(() => runFix([items[st.sel]], false)),
      v: () => needAgent(runReview),
      o: () => ((st.rawReview = !st.rawReview), (st.scroll = 0)),
      n: () => go(5),
    },
    help: ["Fix all sends every problem to the agent, then reviews again once.", "Problems are read from sources/REVIEW.md. o shows the raw report."],
  };
}

function screenDone() {
  const s = st.status;
  const bp = buildProgress();
  const lines = [L(bp.done === bp.total && bp.total ? ok("Your module is written") : warn("Your module is partly written")), L("")];
  if (s) {
    lines.push(L(`  ${C.plural(s.chapters.length, "chapter")}, ${bp.done} of ${bp.total} pages done`));
    if (bp.failed.length || bp.skipped.length) lines.push(L(warn(`  ${C.plural(bp.failed.length + bp.skipped.length, "page")} failed or skipped. Go back to Build to retry.`)));
    if (st.review) lines.push(L(`  Review: ${C.plural(st.review.length, "problem")} listed in sources/REVIEW.md`));
    if (st.checks.validate != null) lines.push(L(`  Content check: `, st.checks.validate === 0 ? ok("ok") : bad("failed")));
  }
  lines.push(L(""), L(bold("Look at it")), L(`  Press Enter to start the preview and open it in your browser.`), L(dim("  Read every page once: that is the real check.")));
  lines.push(L(""), L(bold("To keep a copy")), L(dim("  git add content public components")), L(dim('  git commit -m "Fill module"')), L(dim("  sources/ may hold files you do not own, so these commands leave it out.")));
  lines.push(L(""), L(bold("To get a folder you can upload to a web host")), L(dim("  npm run build        the result is in the out folder")));
  lines.push(L(""), L(dim("This tool never commits, pushes or deploys. That is your call.")));
  return {
    lines,
    primary: { label: st.dev?.active ? "Stop the preview" : "Open the site", run: () => toggleSite() },
    secondary: [["v", "Check content"], ["b", "Full build"], ["l", "Agent log"]],
    keys: { v: () => runCheck("validate"), b: () => runCheck("build"), l: () => (st.showLog = !st.showLog) },
    help: ["The preview is the dev server on localhost. Stop it here or quit."],
  };
}
const SCREENS = [screenSetup, screenFiles, screenPlan, screenBuild, screenReview, screenDone];

// ------------------------------------------------------------------------------------------
// Drawing
let queued = false;
function draw() {
  if (queued) return;
  queued = true;
  setImmediate(() => {
    queued = false;
    render();
  });
}
function render() {
  const w = process.stdout.columns || 80;
  const h = process.stdout.rows || 24;
  const scr = SCREENS[st.step]();
  const out = [];
  out.push(paint([bold(" S"), accent("í"), bold("labo"), dim("  Fill module  "), t(st.status?.module ?? "")], w));
  if (w >= 78) {
    const segs = [t(" ")];
    STEPS.forEach((name, i) => {
      const label = ` ${i + 1} ${name} `;
      segs.push(i === st.step ? t(label, S.inv) : stepIsDone(i) ? ok(label) : dim(label));
      if (i < STEPS.length - 1) segs.push(dim(">"));
    });
    out.push(paint(segs, w));
  } else out.push(paint([t(` Step ${st.step + 1} of ${STEPS.length}: ${STEPS[st.step]}`, S.inv)], w));
  out.push(rule(w));

  const logRows = st.showLog && st.job && st.step !== 3 ? 8 : 0;
  const bodyH = Math.max(3, h - 3 - 3 - logRows);
  let body = scr.lines;
  if (scr.scrollable) {
    st.scroll = Math.max(0, Math.min(st.scroll, Math.max(0, body.length - bodyH)));
    body = body.slice(st.scroll, st.scroll + bodyH);
  } else if (st.sel >= 0 && body.length > bodyH) {
    // keep the selected row visible: scroll by the index of the first selected-looking line
    const idx = body.findIndex((l) => l[0]?.style === S.inv || l[0]?.text?.startsWith(">"));
    if (idx >= bodyH) body = body.slice(idx - bodyH + 3);
  }
  for (let i = 0; i < bodyH; i++) out.push(paint(body[i] ?? [], w));
  if (logRows) {
    out.push(rule(w));
    const lines = C.lastLines(st.job, logRows - 1);
    for (let i = 0; i < logRows - 1; i++) out.push(paint([dim("  " + (lines[i] ?? ""))], w));
  }
  out.push(rule(w));
  if (st.input) out.push(paint([t(" " + st.input.label + ": ", S.bold), t(st.input.value), t("_", S.inv)], w));
  else if (st.confirm) out.push(paint([t(" y yes   n no", S.yellow + S.bold)], w));
  else out.push(paint([t(" " + (st.msg || (busy() ? "Working..." : "")), st.msg ? "" : S.dim)], w));
  const foot = [t(" ")];
  if (st.input) foot.push(dim("Enter save   Esc cancel"));
  else {
    if (scr.primary) foot.push(t(` Enter  ${scr.primary.label} `, S.inv + S.bold), t("  "));
    for (const [k, label] of scr.secondary ?? []) foot.push(t(k, S.bold), t(" " + label + "   ", S.dim));
    foot.push(dim("? Help   q Quit"));
  }
  out.push(paint(foot, w));

  let frame = out.slice(0, h);
  const box = st.help ? ["Help", "", ...(scr.help ?? []), "", "Enter runs the highlighted action.", "up/down select   left/right change step   q quit", "Press any key to close."] : st.confirm?.text;
  if (box) {
    const bw = Math.min(w - 2, Math.max(...box.map((x) => x.length)) + 4);
    const top = Math.max(3, Math.floor((h - box.length - 2) / 2));
    const left = Math.max(0, Math.floor((w - bw) / 2));
    const row = (s) => " ".repeat(left) + S.inv + (" " + s).padEnd(bw).slice(0, bw) + S.rst;
    frame = frame.map((f, i) => (i >= top && i < top + box.length + 2 ? row(box[i - top - 1] ?? "") : f));
  }
  process.stdout.write("\x1b[H" + frame.join("\n"));
}

// ------------------------------------------------------------------------------------------
// Input
function onKey(k) {
  if (k === "\x03") return quitAsk();
  if (st.input) {
    const inp = st.input;
    if (k === "enter") {
      st.input = null;
      inp.onSubmit(inp.value);
    } else if (k === "esc") (st.input = null), (st.msg = "Cancelled.");
    else if (k === "backspace") inp.value = inp.value.slice(0, -1);
    else if (k.length === 1 && k >= " ") inp.value += k;
    return draw();
  }
  if (st.confirm) {
    const c = st.confirm;
    st.confirm = null;
    if (k === "y") c.onYes();
    else st.msg = "Cancelled.";
    return draw();
  }
  if (st.help) {
    st.help = false;
    return draw();
  }
  st.msg = "";
  const scr = SCREENS[st.step]();
  if (k === "q") return quitAsk();
  if (k === "?") st.help = true;
  else if (k.length === 1 && k >= "1" && k <= "6") go(Number(k) - 1);
  else if (k === "right" || k === "tab") go(st.step + 1);
  else if (k === "left") go(st.step - 1);
  else if (k === "up") scr.scrollable ? (st.scroll = Math.max(0, st.scroll - 1)) : (st.sel = Math.max(0, st.sel - 1));
  else if (k === "down") scr.scrollable ? st.scroll++ : (st.sel = Math.min(Math.max(0, (scr.count ?? 1) - 1), st.sel + 1));
  else if (k === "enter") {
    if (scr.primary) call(scr.primary.run);
    else if (busy()) st.msg = "Working. Please wait, or press x to stop.";
  } else if (k === "x" && st.step !== 3) C.killJob(st.job, "stopped by you");
  else if (scr.keys[k]) call(scr.keys[k]);
  draw();
}
function call(fn) {
  try {
    const r = fn();
    if (r?.catch) r.catch((e) => ((st.msg = String(e.message ?? e)), draw()));
  } catch (e) {
    st.msg = String(e.message ?? e);
  }
}
function onPaste(text) {
  if (st.input) {
    st.input.value += text.replace(/\s+/g, " ").trim();
    return draw();
  }
  if (st.step !== 1) {
    st.msg = "Go to Files to add files.";
    return draw();
  }
  const { n, skipped } = C.importPaths(C.parsePastedPaths(text));
  refreshInbox();
  st.msg = n ? `Added ${C.plural(n, "file")} to the inbox.${skipped.length ? ` Could not read: ${skipped.join(", ")}` : ""}` : `No files added. ${skipped.length ? "Not found: " + skipped.join(", ") : ""}`;
  draw();
}
function quitAsk() {
  if (busy() || st.dev?.active) {
    st.confirm = { text: ["Something is still running.", "Quit and stop it? Finished work is kept."], onYes: () => quit(0) };
    return draw();
  }
  quit(0);
}
function quit(code) {
  for (const j of [st.job, st.dev]) C.killJob(j, "quit");
  for (const [k, v] of Object.entries(st.taskState)) if (v === "running") delete st.taskState[k];
  C.saveState(st);
  C.releaseLock();
  process.stdout.write("\x1b[?2004l\x1b[?1049l\x1b[?25h");
  try {
    process.stdin.setRawMode(false);
  } catch {}
  process.exit(code);
}

// ------------------------------------------------------------------------------------------
export function printPlan() {
  const status = C.getStatus();
  if (!status) {
    console.error("npm run status failed.");
    process.exit(1);
  }
  const todo = C.buildTasks(status).filter((x) => x.applicable && !x.filled);
  const a = C.agentConfig();
  console.log(`Agent: ${a.preset}  ${a.template}`);
  console.log(`Model: ${a.model || "(agent default)"}`);
  console.log(`Binary on PATH: ${C.onPath(C.agentBin()) ? "yes" : "NO"}   Consent remembered: ${C.hasConsent() ? "yes" : "no"}`);
  console.log(`Plan: ${status.plan}   Inbox files: ${status.inbox}   Tasks to run: ${todo.length}`);
  for (const x of todo) console.log(`  ${x.key}`);
}

export function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error("npm run fill needs an interactive terminal. Use `npm run fill -- --plan` to print the task list.");
    process.exit(1);
  }
  if (!C.acquireLock()) {
    console.error("Another `npm run fill` is already running in this folder. Close it first.");
    process.exit(1);
  }
  C.setOnChange(draw);
  refresh();
  refreshInbox();
  go(pickStep());
  st.msg = resumeNote();
  if (Object.values(st.taskState).some((v) => v === "failed")) st.msg = "Resuming: some tasks failed last time. Enter retries them.";
  process.on("SIGINT", () => quit(130));
  process.on("SIGTERM", () => quit(143));
  process.on("uncaughtException", (e) => {
    for (const j of [st.job, st.dev]) C.killJob(j, "crash");
    C.releaseLock();
    process.stdout.write("\x1b[?2004l\x1b[?1049l\x1b[?25h");
    console.error(e);
    process.exit(1);
  });
  process.stdout.write("\x1b[?1049h\x1b[?25l\x1b[?2004h");
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", makeDecoder(onKey, onPaste));
  process.stdout.on("resize", draw);
  setInterval(() => {
    if (st.step === 1 && !st.input && !busy() && refreshInbox()) draw();
    else if (st.job?.active) draw();
  }, 2000).unref();
  setInterval(() => st.job?.active && draw(), 1000).unref();
  draw();
}
