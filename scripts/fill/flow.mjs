// Shared run logic for the two front ends: the terminal wizard (app.mjs) and the browser page (web.mjs).
// It holds no drawing code. Both front ends own a state object made by newState() and call these functions.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import * as C from "./core.mjs";

const { root } = C;
export const STEPS = ["Setup", "Files", "Plan", "Build", "Review", "Done"];

export function newState() {
  const loaded = C.loadState();
  return {
    step: 0,
    sel: 0,
    scroll: 0,
    msg: "",
    status: null,
    inbox: [],
    inboxSig: "",
    plan: null,
    review: null,
    form: null,
    taskState: loaded.taskState,
    durations: loaded.durations,
    job: null,
    dev: null,
    buildRunning: false,
    paused: false,
    stop: false,
    skipCurrent: false,
    showLog: false,
    rawReview: false,
    confirm: null,
    input: null,
    help: false,
    buildStarted: 0,
    checks: {},
  };
}

// Validate the Setup form. Returns an error text, or null when it is fine.
export function checkForm(f) {
  if (!f.title.trim()) return "Give the module a title first.";
  if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]+)*$/.test(f.lang)) return "Language must be a code like en, fr or pt-BR.";
  if (f.accent && !/^#[0-9a-fA-F]{6}$/.test(f.accent)) return "Accent must be a hex colour like #3d5af1, or empty.";
  if (f.model && !C.MODEL_RE.test(f.model)) return "Model name has a character that is not allowed. Use letters, digits and . _ : / - only, or leave it empty.";
  return null;
}
// Run init.mjs with the form. Returns an error text, or null on success.
export function saveSetupForm(f) {
  const args = [path.join(root, "scripts", "init.mjs"), "--title", f.title.trim(), "--lang", f.lang, "--widgets", f.widgets, "--yes"];
  if (f.accent) args.push("--accent", f.accent);
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
  if (r.status !== 0) return "Setup failed: " + C.stripAnsi(r.stderr || r.stdout).trim().split("\n").pop();
  if (C.loadSettings()?.agent?.preset !== f.agent) C.setAgentPreset(f.agent);
  if ((C.loadSettings()?.agent?.model ?? "") !== (f.model ?? "")) C.setAgentModel(f.model ?? "");
  return null;
}

// hooks.go(i) moves the front end to step i.
export function createFlow(st, hooks) {
  const go = (i) => hooks.go(i);
  // Messages name keys in the terminal and buttons in the browser.
  const say = (term, web) => (hooks.web ? web : term);
  function refresh() {
    st.status = C.getStatus();
    st.plan = C.parsePlan();
    st.review = C.parseReview();
    if (!st.form) loadForm();
  }
  function refreshInbox() {
    const files = C.getInbox((rep) => {
      const n = rep.extracted.reduce((a, x) => a + x.files, 0);
      st.msg = [rep.extracted.length ? `Unpacked ${rep.extracted.length} zip file(s), ${n} files.` : "", ...rep.failed.map((x) => `Could not unpack ${x.zip}: ${x.reason}.`)].filter(Boolean).join(" ");
    });
    const sig = JSON.stringify(files.map((f) => [f.file, f.kb]));
    if (sig !== st.inboxSig) {
      st.inboxSig = sig;
      st.inbox = files;
      return true;
    }
    return false;
  }
  function loadForm() {
    const s = C.loadSettings() ?? {};
    const cfg = C.agentConfig();
    const installed = Object.keys(C.PRESETS).find((k) => C.onPath(k));
    st.form = {
      title: s.title ?? (st.status && !st.status.sample ? st.status.module : ""),
      lang: s.lang ?? "en",
      accent: s.accent ?? "",
      widgets: s.widgets ?? "where useful",
      agent: s.agent?.preset ?? installed ?? cfg.preset,
      model: s.agent?.model ?? "",
    };
  }
  const setupDone = () => !!st.status?.settings && !st.status.sample;
  function buildProgress() {
    const tasks = st.status ? C.buildTasks(st.status).filter((x) => x.applicable) : [];
    const done = tasks.filter((x) => x.filled).length;
    return { tasks, total: tasks.length, done, left: tasks.filter((x) => !x.filled && !st.taskState[x.key]).length, failed: tasks.filter((x) => !x.filled && st.taskState[x.key] === "failed"), skipped: tasks.filter((x) => !x.filled && st.taskState[x.key] === "skipped") };
  }
  const unbuilt = () => st.plan?.status === "approved" && st.plan.chapters.some((c) => !st.status?.chapters.some((x) => x.slug === c.slug));
  function stepIsDone(i) {
    const bp = buildProgress();
    return [setupDone(), st.plan != null, st.plan?.status === "approved", bp.total > 0 && bp.done === bp.total && !unbuilt(), st.review != null && st.review.length === 0, false][i];
  }
  function pickStep() {
    if (!setupDone()) return 0;
    if (!st.plan) return 1;
    if (st.plan.status !== "approved") return 2;
    const bp = buildProgress();
    if (unbuilt() || (bp.total > 0 && bp.done < bp.total)) return 3;
    return st.review == null ? 4 : st.review.length ? 4 : 5;
  }
  const busy = () => !!st.job?.active || st.buildRunning;
  // ------------------------------------------------------------------------------------------
  // Agent runs
  function needAgent(action) {
    const cfg = C.agentConfig();
    const bin = C.agentBin();
    if (!C.onPath(bin)) {
      st.msg = `"${bin}" is not installed. Install it: ${C.INSTALL[cfg.preset] ?? "see its docs"}. Or pick another agent in Setup.`;
      return;
    }
    if (C.hasConsent()) return action();
    st.confirm = {
      text: [
        "How the agent works",
        "",
        "It runs without asking you before each step. It can read and edit",
        "files in this folder and run npm commands. It cannot deploy, and",
        "this tool never commits or pushes.",
        "",
        `Command: ${cfg.template.replace("{prompt}", "<task>")}`,
        "",
        "Allow this? Your answer is remembered for this agent command.",
      ],
      onYes: () => {
        C.giveConsent();
        action();
      },
    };
  }
  async function agentJob(label, prompt, logName) {
    const cfg = C.agentConfig();
    st.job = C.startJob(label, C.agentArgv(prompt), { logName, timeoutMin: cfg.timeoutMin });
    await st.job.done;
    return st.job;
  }
  async function runIntake() {
    if (busy()) return;
    st.msg = "Sorting your files and writing the plan...";
    const j = await agentJob("Sorting files", C.prompts.intake(), "intake");
    refresh();
    refreshInbox();
    if (j.code === 0 && st.plan) {
      go(2);
      st.msg = say("Plan ready. Check the points below, then press Enter to approve.", "Plan ready. Check the chapters below, then approve.");
    } else st.msg = `The agent did not write a plan (exit ${j.code}). ` + say("Press l to see why, or Enter to try again.", "Look at the details, or sort again.");
  }
  async function runReview() {
    if (busy()) return;
    st.msg = "Reviewing the module...";
    const j = await agentJob("Reviewing", C.prompts.review(), "review");
    refresh();
    st.msg = j.code === 0 && st.review ? `Review done: ${st.review.length} problem(s) found.` : `The review did not finish (exit ${j.code}).`;
    st.sel = 0;
  }
  async function runFix(items, reReview) {
    if (busy()) return;
    st.msg = `Fixing ${items.length} problem(s)...`;
    const j = await agentJob("Fixing", C.prompts.fix(items), "fix");
    refresh();
    if (j.code !== 0) {
      st.msg = `The fix run failed (exit ${j.code}). ` + say("Press l for details.", "Look at the details.");
      return;
    }
    if (reReview) await runReview();
    else st.msg = say("Fixed. Press v to re-run the review.", "Fixed. Run the review again to check.");
  }

  async function runBuild(retry) {
    if (busy()) return;
    refresh();
    if (st.plan?.status !== "approved") {
      st.msg = "Approve the plan first.";
      return go(2);
    }
    try {
      const made = C.prepareChapters(st.plan);
      if (made.length) st.msg = `Created ${made.length} chapter(s).`;
    } catch (e) {
      st.msg = e.message;
      return;
    }
    if (retry) for (const k of Object.keys(st.taskState)) if (st.taskState[k] === "failed" || st.taskState[k] === "skipped") delete st.taskState[k];
    st.buildRunning = true;
    st.stop = false;
    st.paused = false;
    st.buildStarted = Date.now();
    refresh();
    const queue = C.buildTasks(st.status).filter((x) => x.applicable && !x.filled && !st.taskState[x.key]);
    for (const task of queue) {
      while (st.paused && !st.stop) await C.sleep(300);
      if (st.stop) break;
      if (task.piece !== "lesson" && task.piece !== "exam" && st.taskState[`${task.slug}/lesson`] === "failed") {
        st.taskState[task.key] = "skipped";
        continue;
      }
      st.taskState[task.key] = "running";
      C.saveState(st);
      const prompt = task.piece === "exam" ? C.prompts.exam() : C.prompts.piece(task.slug, task.piece);
      const started = Date.now();
      const j = await agentJob(`${task.title}: ${C.WHAT[task.piece]}`, prompt, task.key.replace("/", "-"));
      refresh();
      const now = C.buildTasks(st.status).find((x) => x.key === task.key);
      if (st.skipCurrent) {
        st.skipCurrent = false;
        st.taskState[task.key] = "skipped";
      } else if (now?.filled) {
        delete st.taskState[task.key];
        st.durations.push(Math.round((Date.now() - started) / 1000));
      } else if (st.stop) {
        delete st.taskState[task.key];
      } else {
        st.taskState[task.key] = "failed";
        if (j.code === 0) j.lines.push("[the agent finished but the file is still empty or invalid]");
      }
      C.saveState(st);
    }
    st.buildRunning = false;
    refresh();
    const bp = buildProgress();
    if (st.stop) {
      st.msg = say("Stopped. Enter continues where it left off.", "Stopped. Continue writing picks up where it left off.");
      return;
    }
    const v = C.startJob("Checking the content", ["npm", "run", "validate"], { logName: "validate", shell: true });
    st.job = v;
    await v.done;
    st.checks.validate = v.code;
    st.msg = bp.failed.length ? `Finished with ${bp.failed.length} failed task(s). ` + say("Enter retries them.", "Retry them from the button below.") : v.code === 0 ? say("All written and valid. Press Enter to check the work.", "All written and valid. Check the work next.") : say("Written, but the content check failed. Press l for details.", "Written, but the content check failed. Look at the details.");
  }

  async function runCheck(name) {
    if (busy()) return;
    st.msg = `Running ${name}...`;
    st.job = C.startJob(name, ["npm", "run", name], { logName: name, shell: true });
    await st.job.done;
    st.checks[name] = st.job.code;
    st.msg = `${name}: ${st.job.code === 0 ? "ok" : say("failed, press l for details", "failed, look at the details")}`;
  }

  function openUrl(url) {
    const [cmd, args] = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
    try {
      const p = spawn(cmd, args, { stdio: "ignore", detached: true });
      p.on("error", () => {});
      p.unref();
    } catch {}
  }
  async function toggleSite() {
    if (st.dev?.active) {
      C.killJob(st.dev, "stopped");
      st.msg = "Preview stopped.";
      return;
    }
    st.dev = C.startJob("dev", ["npm", "run", "dev"], { logName: "dev", shell: true });
    st.msg = "Starting the preview...";
    for (let i = 0; i < 120 && st.dev.active; i++) {
      const hit = st.dev.lines.join("\n").match(/http:\/\/localhost:\d+/);
      if (hit) {
        st.msg = `Preview running at ${hit[0]}`;
        openUrl(hit[0]);
        return;
      }
      await C.sleep(500);
    }
  }

  return { refresh, refreshInbox, loadForm, setupDone, buildProgress, unbuilt, stepIsDone, pickStep, busy, needAgent, agentJob, runIntake, runReview, runFix, runBuild, runCheck, openUrl, toggleSite };
}
