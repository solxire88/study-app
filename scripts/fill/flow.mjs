// Shared run logic for the two front ends: the terminal wizard (app.mjs) and the browser page (web.mjs).
// It holds no drawing code. Both front ends own a state object made by newState() and call these functions.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import * as C from "./core.mjs";

const { root } = C;
export const STEPS = ["Setup", "Files", "Plan", "Build", "Review", "Done"];
const { plural } = C;
export const COST_LINE = "This uses your agent account. Sorting takes a few minutes. Writing a whole module can take an hour or more.";
// An error the page shows in a labelled banner that stays until the next action. The terminal just shows the text.
export function markProblem(st, text) {
  st.msg = text;
  st.problemMsg = text;
}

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
    auth: null,
    retry: null,
    problemMsg: "",
  };
}

// Validate the Setup form. Returns an error text, or null when it is fine.
export function checkForm(f) {
  if (!f.title.trim()) return "Give the module a title first.";
  if (f.title.trim().length > 80) return "Keep the title to 80 characters or fewer.";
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
  const problem = (text) => markProblem(st, text);
  function refresh() {
    st.status = C.getStatus();
    st.plan = C.parsePlan();
    st.review = C.parseReview();
    if (!st.form) loadForm();
  }
  function refreshInbox() {
    const files = C.getInbox((rep) => {
      const n = rep.extracted.reduce((a, x) => a + x.files, 0);
      st.msg = [rep.extracted.length ? `Unpacked ${plural(rep.extracted.length, "zip file")}, ${plural(n, "file")}.` : "", ...rep.failed.map((x) => `Could not unpack ${x.zip}: ${x.reason}.`)].filter(Boolean).join(" ");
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
    st.retry = action;
    if (!C.onPath(bin)) {
      problem(`"${bin}" is not installed. Install it: ${C.INSTALL[cfg.preset] ?? "see its docs"}. Or pick another agent in Setup.`);
      return;
    }
    if (C.hasConsent()) return action();
    const command = cfg.template.replace("{prompt}", "<task>");
    st.confirm = {
      text: [
        "How the agent works",
        "",
        "Files only change inside this course folder. Nothing is deployed,",
        "committed or pushed. The agent runs without asking before each step.",
        "",
        COST_LINE,
        "",
        `Command: ${command}`,
        "",
        "Allow this? Your answer is remembered for this agent command.",
      ],
      paras: ["Files only change inside this course folder. Nothing is deployed, committed or pushed.", COST_LINE, "The agent runs without asking you before each step. Your answer is remembered for this agent command."],
      command,
      onYes: () => {
        C.giveConsent();
        action();
      },
    };
  }
  const authText = () => `${C.AGENT_NAMES[st.auth.preset] ?? st.auth.bin} may not be signed in. Open a terminal, run ${st.auth.bin}, sign in, then ` + say("press Enter to try again.", "press Try again.");
  // Run one agent task. `quick` means a failure within seconds is probably a sign-in problem.
  async function agentJob(label, prompt, logName, quick = true) {
    const cfg = C.agentConfig();
    st.auth = null;
    st.job = C.startJob(label, C.agentArgv(prompt), { logName, timeoutMin: cfg.timeoutMin });
    await st.job.done;
    if (C.looksUnsigned(st.job, quick)) st.auth = { preset: cfg.preset, bin: C.agentBin() };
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
    } else problem(st.auth ? authText() : `The agent did not write a plan (failed, code ${j.code}). ` + say("Press l to see why, or Enter to try again.", "Open the agent log, or sort again."));
  }
  async function runReview() {
    if (busy()) return;
    st.msg = "Reviewing the module...";
    const j = await agentJob("Reviewing", C.prompts.review(), "review");
    refresh();
    if (j.code === 0 && st.review) st.msg = `Review done: ${plural(st.review.length, "problem")} found.`;
    else problem(st.auth ? authText() : `The review did not finish (failed, code ${j.code}).`);
    st.sel = 0;
  }
  async function runFix(items, reReview) {
    if (busy()) return;
    st.msg = `Fixing ${plural(items.length, "problem")}...`;
    const j = await agentJob("Fixing", C.prompts.fix(items), "fix");
    refresh();
    if (j.code !== 0) {
      problem(st.auth ? authText() : `The fix run failed (code ${j.code}). ` + say("Press l for details.", "Open the agent log."));
      return;
    }
    if (reReview) await runReview();
    else st.msg = say("Fixed. Press v to re-run the review.", "Fixed. Run the review again to check.");
  }

  async function runBuild(retry, only) {
    if (busy()) return;
    refresh();
    if (st.plan?.status !== "approved") {
      problem("Approve the plan first.");
      return go(2);
    }
    try {
      const made = C.prepareChapters(st.plan);
      if (made.length) st.msg = `Created ${plural(made.length, "chapter")}.`;
    } catch (e) {
      problem(e.message);
      return;
    }
    if (retry) for (const k of Object.keys(st.taskState)) if (st.taskState[k] === "failed" || st.taskState[k] === "skipped") delete st.taskState[k];
    st.buildRunning = true;
    st.stop = false;
    st.paused = false;
    st.buildStarted = Date.now();
    refresh();
    const queue = C.buildTasks(st.status).filter((x) => x.applicable && !x.filled && !st.taskState[x.key] && (!only || x.slug === only));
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
      const j = await agentJob(`${task.title}: ${C.WHAT[task.piece]}`, prompt, task.key.replace("/", "-"), false);
      refresh();
      if (st.auth && !st.skipCurrent && !st.stop) {
        // Every other task would fail the same way. Stop here and let the user sign in.
        delete st.taskState[task.key];
        C.saveState(st);
        break;
      }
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
    if (st.auth) return problem(authText());
    if (st.stop) {
      st.msg = say("Stopped. Enter continues where it left off.", "Stopped. Continue writing picks up where it left off.");
      return;
    }
    const v = C.startJob("Checking the content", ["npm", "run", "validate"], { logName: "validate", shell: true });
    st.job = v;
    await v.done;
    st.checks.validate = v.code;
    if (only && !bp.failed.length && v.code === 0) {
      st.msg = say("One chapter written. Look at it in the preview, then press Enter to write the rest.", "One chapter written. Look at it in the preview, then write the rest.");
      return;
    }
    if (bp.failed.length) problem(`Finished with ${plural(bp.failed.length, "failed task")}. ` + say("Enter retries them.", "Retry them from the button below."));
    else if (v.code === 0) st.msg = say("All written and valid. Press Enter to check the work.", "All written and valid. Check the work next.");
    else problem(say("Written, but the content check failed. Press l for details.", "Written, but the content check failed. Open the agent log."));
  }

  async function runCheck(name) {
    if (busy()) return;
    st.msg = `Running ${name}...`;
    st.job = C.startJob(name, ["npm", "run", name], { logName: name, shell: true });
    await st.job.done;
    st.checks[name] = st.job.code;
    const text = `${name}: ${st.job.code === 0 ? "ok" : say("failed, press l for details", "failed, open the agent log")}`;
    if (st.job.code === 0) st.msg = text;
    else problem(text);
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
        if (!hooks.web) openUrl(hit[0]);
        return;
      }
      await C.sleep(500);
    }
  }

  // First chapter that still has something to write, for "try one chapter first".
  function firstChapter() {
    const left = st.status ? C.buildTasks(st.status).filter((x) => x.applicable && !x.filled && x.slug) : [];
    const slug = left[0]?.slug;
    if (!slug || new Set(left.map((x) => x.slug)).size < 2) return null; // one chapter left: no point in a trial
    return { slug, title: left[0].title, ...C.estimateBuild(left, st.durations) };
  }
  // One sentence for the start of a session that has work in progress.
  function resumeNote() {
    if (!setupDone() || !st.plan) return "";
    const bp = buildProgress();
    if (bp.total > 0 && bp.done > 0 && bp.done < bp.total) return `Welcome back. ${bp.done} of ${bp.total} pages are written. ` + say("Enter continues.", "Continue from Build.");
    if (st.plan.status === "approved" && bp.done === 0) return "Welcome back. The plan is approved and nothing is written yet.";
    return "";
  }
  return { problem, authText, firstChapter, resumeNote, refresh, refreshInbox, loadForm, setupDone, buildProgress, unbuilt, stepIsDone, pickStep, busy, needAgent, agentJob, runIntake, runReview, runFix, runBuild, runCheck, openUrl, toggleSite };
}
