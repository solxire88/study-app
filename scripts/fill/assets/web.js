"use strict";
// Sílabo fill page. Vanilla, no dependencies. State comes from the server over SSE;
// the DOM is patched in place (keyed), so focus, caret and scroll survive every update.
const TOKEN = new URLSearchParams(location.search).get("t") || "";
let S = null;
const local = {
  focusAfter: null,
  form: null, reset: "", tried: false, drawer: false, over: false, ups: [], toasts: [], help: false,
  expanded: {}, drag: null, dropAt: null, fixing: null, connected: false, lastStep: -1, opener: null, seq: 0,
  fold: {}, touched: {}, resetErr: false, msgSrc: "", msgHide: false, msgTimer: 0, more: false, wantOpen: false, saving: false, saved: null,
};
const STORE = "silabo-setup";
try { local.saved = JSON.parse(sessionStorage.getItem(STORE) || "null"); if (local.saved?.reset) local.reset = local.saved.reset; } catch { local.saved = null; }
function persist() { try { sessionStorage.setItem(STORE, JSON.stringify({ form: local.form, reset: local.reset })); } catch {} }
function unpersist() { try { sessionStorage.removeItem(STORE); } catch {} }
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const hdr = { "x-fill-token": TOKEN, "content-type": "application/json" };
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
// "about 12 min" in words, for the time left.
const words = (s) => { const m = Math.max(1, Math.round(s / 60)); return m < 90 ? `${m} min` : `${(m / 60).toFixed(1)} h`; };
// Long names keep their start and their ending (the extension) with a gap in the middle.
const mid = (n, max = 46) => (n.length <= max ? n : n.slice(0, Math.ceil(max * 0.6)) + "…" + n.slice(-Math.floor(max * 0.35)));
const base = (n) => n.split("/").pop();
const size = (kb) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : kb < 1 ? "under 1 KB" : `${Math.round(kb)} KB`);
const HEX = /^#[0-9a-fA-F]{6}$/;

// ------------------------------------------------------------------ keyed DOM patch
// Match children by data-k when present, else by position and tag. Never touch a focused field's value.
function morph(parent, tmpl) {
  const old = [...parent.childNodes];
  const keyed = new Map();
  for (const n of old) if (n.nodeType === 1 && n.dataset.k) keyed.set(n.dataset.k, n);
  const used = new Set();
  let cur = parent.firstChild;
  for (const nn of [...tmpl.childNodes]) {
    let m = null;
    if (nn.nodeType === 1 && nn.dataset.k) m = keyed.get(nn.dataset.k) || null;
    else {
      let c = cur;
      while (c && (used.has(c) || (c.nodeType === 1 && c.dataset.k))) c = c.nextSibling;
      if (c && c.nodeType === nn.nodeType && c.nodeName === nn.nodeName) m = c;
    }
    if (m && m.nodeName === nn.nodeName) {
      used.add(m);
      if (m === cur) cur = cur.nextSibling;
      else parent.insertBefore(m, cur);
      sync(m, nn);
    } else {
      used.add(nn);
      parent.insertBefore(nn, cur);
    }
  }
  for (const n of old) if (!used.has(n) && n.parentNode === parent) parent.removeChild(n);
}
function sync(el, nn) {
  if (el.nodeType !== 1) { if (el.nodeValue !== nn.nodeValue) el.nodeValue = nn.nodeValue; return; }
  for (const a of [...el.attributes]) if (!nn.hasAttribute(a.name) && a.name !== "style") el.removeAttribute(a.name);
  for (const a of nn.attributes) if (a.name !== "value" && el.getAttribute(a.name) !== a.value) el.setAttribute(a.name, a.value);
  if (!nn.hasAttribute("style") && el.hasAttribute("style")) el.removeAttribute("style");
  const tag = el.tagName;
  if (tag === "INPUT") {
    if (el.type === "checkbox" || el.type === "radio") el.checked = nn.hasAttribute("checked");
    else if (el !== document.activeElement) { const v = nn.getAttribute("value") ?? ""; if (el.value !== v) el.value = v; }
    return;
  }
  if (tag === "SELECT" || tag === "TEXTAREA") return;
  morph(el, nn);
}
function patch(el, html) {
  const t = document.createElement(el.tagName);
  t.innerHTML = html;
  morph(el, t);
}

// ------------------------------------------------------------------ talking to the server
async function act(name, extra = {}) {
  try {
    const r = await fetch("/api/action", { method: "POST", headers: hdr, body: JSON.stringify({ name, ...extra }) });
    if (!r.ok) throw new Error(String(r.status));
    return true;
  } catch {
    toast("Could not reach the local server. Restart it with npm run web in the course folder, then use the new link it prints.");
    return false;
  }
}
const es = new EventSource("/api/events?t=" + encodeURIComponent(TOKEN));
es.onmessage = (e) => { local.connected = true; S = JSON.parse(e.data); render(); };
es.onopen = () => { local.connected = true; if (S) render(); };
es.onerror = () => { local.connected = false; if (S) render(); };

// ------------------------------------------------------------------ toasts
function toast(text, undo) {
  const id = ++local.seq;
  local.toasts.push({ id, text, undo });
  render();
  setTimeout(() => dismiss(id), undo ? 15000 : 6000);
}
function dismiss(id) { local.toasts = local.toasts.filter((t) => t.id !== id); render(); }
async function copy(text, what) {
  try { await navigator.clipboard.writeText(text); toast(`Copied ${what}.`); }
  catch { toast(`Select and copy it by hand: ${text}`); }
}

// ------------------------------------------------------------------ uploads: a small pool with real progress
function sendOne(u) {
  return new Promise((resolve) => {
    const x = new XMLHttpRequest();
    x.open("POST", "/api/upload?name=" + encodeURIComponent(u.name));
    x.setRequestHeader("x-fill-token", TOKEN);
    x.setRequestHeader("content-type", "application/octet-stream");
    x.upload.onprogress = (e) => { if (e.lengthComputable) { u.pct = e.loaded / e.total; render(); } };
    x.onload = () => {
      u.state = x.status === 200 ? "done" : "fail";
      try { const r = JSON.parse(x.responseText); if (r.renamed) u.saved = r.saved; } catch {}
      resolve();
    };
    x.onerror = () => { u.state = "fail"; resolve(); };
    x.send(u.file);
  });
}
async function upload(list) {
  if (!list.length) return;
  const batch = list.map(({ file, name }) => ({ id: ++local.seq, file, name, kb: file.size / 1024, pct: 0, state: "up" }));
  local.ups.push(...batch);
  render();
  const queue = [...batch];
  await Promise.all([0, 1, 2].map(async () => { for (let u; (u = queue.shift()); ) { await sendOne(u); render(); } }));
  const bad = batch.filter((u) => u.state === "fail");
  local.ups = local.ups.filter((u) => !batch.includes(u) || u.state === "fail");
  const dup = batch.filter((u) => u.saved);
  const clash = dup.length === 1 ? `${base(dup[0].name)} is already here; saved as ${dup[0].saved}. Remove one if it is the same file.` : dup.length ? `${plural(dup.length, "file")} were already here and were saved with (2) or more in the name. Remove the copies you do not need.` : "";
  if (bad.length) toast(`Added ${batch.length - bad.length} of ${batch.length} files. Could not add ${bad.map((b) => base(b.name)).join(", ")}.${clash ? " " + clash : ""}`);
  else toast(dup.length === 1 && batch.length === 1 ? clash : `Added ${plural(batch.length, "file")} to the inbox.${clash ? " " + clash : ""}`);
}
async function walk(entry, prefix, out) {
  if (entry.isFile) { out.push({ file: await new Promise((r, j) => entry.file(r, j)), name: prefix + entry.name }); return; }
  const reader = entry.createReader();
  for (;;) {
    const b = await new Promise((r, j) => reader.readEntries(r, j));
    if (!b.length) break;
    for (const e of b) await walk(e, prefix + entry.name + "/", out);
  }
}
async function collect(dt) {
  const out = [];
  const entries = [...(dt.items || [])].map((i) => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean);
  if (entries.length) for (const e of entries) await walk(e, "", out);
  else for (const f of dt.files) out.push({ file: f, name: f.name });
  return out;
}
let dragDepth = 0;
const isFileDrag = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
document.addEventListener("dragenter", (e) => { if (S?.step === 1 && isFileDrag(e)) { dragDepth++; if (!local.over) { local.over = true; render(); } } });
document.addEventListener("dragover", (e) => { if (S?.step === 1 && isFileDrag(e)) e.preventDefault(); });
document.addEventListener("dragleave", (e) => { if (S?.step === 1 && isFileDrag(e) && --dragDepth <= 0) { dragDepth = 0; local.over = false; render(); } });
document.addEventListener("drop", async (e) => {
  if (S?.step !== 1 || !isFileDrag(e)) return;
  e.preventDefault(); dragDepth = 0; local.over = false; render();
  upload(await collect(e.dataTransfer));
});
$("pickFiles").addEventListener("change", (e) => { upload([...e.target.files].map((f) => ({ file: f, name: f.name }))); e.target.value = ""; });
$("pickDir").addEventListener("change", (e) => { upload([...e.target.files].map((f) => ({ file: f, name: f.webkitRelativePath || f.name }))); e.target.value = ""; });

// ------------------------------------------------------------------ screens
const LANGS = [["en", "English"], ["fr", "Français"], ["es", "Español"], ["pt-BR", "Português (Brasil)"], ["de", "Deutsch"], ["it", "Italiano"], ["nl", "Nederlands"], ["tr", "Türkçe"], ["ru", "Русский"], ["ar", "العربية"], ["zh", "中文"], ["ja", "日本語"]];
const ACCENTS = [["", "Default"], ["#9D215A", "Madder"], ["#3D5AF1", "Blue"], ["#0F766E", "Teal"], ["#2F6B3B", "Green"], ["#A15C07", "Amber"], ["#6D3FC0", "Violet"], ["#44546A", "Slate"]];
const WIDGET_HELP = { "where useful": "Only where seeing it move teaches something.", "every exercise": "Every worked solution gets one.", none: "Plain text and figures only." };
const AGENT_NAME = { claude: "Claude Code", codex: "Codex", gemini: "Gemini CLI", opencode: "OpenCode", copilot: "GitHub Copilot CLI" };

function formErrors(f) {
  const e = {};
  if (!f.title.trim()) e.title = "Give the module a title.";
  if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]+)*$/.test(f.lang)) e.lang = "Use a code like en, fr or pt-BR.";
  if (f.accent && !HEX.test(f.accent)) e.accent = "Use a hex colour like #3D5AF1, or pick one above.";
  if (f.model && !/^[A-Za-z0-9][A-Za-z0-9._:\/@\[\]-]{0,79}$/.test(f.model)) e.model = "Use letters, digits and . _ : / - only.";
  return e;
}
// A fold that remembers whether it is open, so the live updates do not close it.
const fold = (key, summary, body, extra = "", force = false) => `<details class="fold" data-fold="${key}"${local.fold[key] ?? force ? " open" : ""}${extra}><summary>${summary}</summary>${body}</details>`;
// The agent is chosen but not installed: show how to install it where the main button would be.
function agentMissing() {
  if (!S.primaryAgent || S.agent.installed) return "";
  return `<section class="note warn" data-k="agent-missing" aria-label="Install the agent"><strong>${esc(S.agent.name)} is not installed.</strong> Install it before you continue. Run this in a terminal:
    <div class="cmd"><code>${esc(S.agent.install)}</code><button class="btn sm" data-copy="${esc(S.agent.install)}" data-what="the install command">Copy</button></div>
    <div class="row" style="margin-top:.5rem"><button class="btn sm" data-act="rescan">Check again</button><button class="btn link sm" data-go="0">Change agent</button></div></section>`;
}
function screenSetup() {
  if (!local.form && S.form) local.form = local.saved?.form ? { ...S.form, ...local.saved.form } : { ...S.form };
  const f = local.form || { title: "", lang: "en", accent: "", widgets: "where useful", agent: "claude", model: "" };
  const all = formErrors(f);
  const err = {};
  for (const k of Object.keys(all)) if (local.tried || local.touched[k]) err[k] = all[k];
  const knownLang = LANGS.some(([c]) => c === f.lang);
  const knownAcc = ACCENTS.some(([c]) => c.toLowerCase() === (f.accent || "").toLowerCase());
  const accHex = HEX.test(f.accent) ? f.accent : "#9D215A";
  const agents = S.options.agents;
  const cur = agents.find((a) => a.name === f.agent);
  const radio = (name, val, checked, body, cls = "") => `<label class="opt ${cls}"><input type="radio" name="${name}" data-f="${name}" value="${esc(val)}"${checked ? " checked" : ""}>${body}</label>`;
  const badChecks = S.preflight.filter((c) => !c.ok).length;
  const checks = `<ul class="checks">${S.preflight.map((c) => `<li data-k="pf:${esc(c.id)}"><span class="st ${c.ok ? "ok" : "bad"}">${esc(c.word || (c.ok ? "Ready" : "Fix"))}</span><div><strong>${esc(c.label)}</strong><p class="hint">${esc(c.detail)}</p>${c.ok ? "" : `<div class="cmd"><code>${esc(c.fix)}</code><button class="btn sm" data-copy="${esc(c.fix)}" data-what="the fix">Copy</button></div>`}</div></li>`).join("")}</ul>`;
  const appearance = `<fieldset class="fld"><legend>Language</legend><p class="hint">The language the course is written in.</p>
      <div class="opts">${LANGS.map(([c, n]) => radio("lang", c, f.lang === c, `<span>${esc(n)} <span class="code">${esc(c)}</span></span>`)).join("")}</div>
      <p class="hint" style="margin:.75rem 0 .25rem"><label for="f-lang">Another language code</label></p>
      <input type="text" class="small" id="f-lang" value="${knownLang ? "" : esc(f.lang)}" placeholder="e.g. sv or zh-TW" autocomplete="off"${err.lang ? ' aria-invalid="true" aria-describedby="e-lang"' : ""}>
      ${err.lang ? `<p class="err" id="e-lang">Problem: ${esc(err.lang)}</p>` : ""}</fieldset>
    <fieldset class="fld"><legend>Accent colour</legend><p class="hint">Links, the active step and buttons in your course site.</p>
      <div class="opts">${ACCENTS.map(([c, n]) => radio("accent", c, (f.accent || "").toLowerCase() === c.toLowerCase(), `<i class="sw" style="background:${c || "var(--accent)"}"></i><span>${n}</span>`)).join("")}</div>
      <p class="hint" style="margin:.75rem 0 .25rem"><label for="f-accent">Or your own colour</label></p>
      <div class="row"><input type="text" class="small" id="f-accent" value="${knownAcc ? "" : esc(f.accent)}" placeholder="#3D5AF1" autocomplete="off"${err.accent ? ' aria-invalid="true" aria-describedby="e-accent"' : ""}>
      <input type="color" id="f-accent-pick" value="${accHex}" aria-label="Pick a colour"></div>
      ${err.accent ? `<p class="err" id="e-accent">Problem: ${esc(err.accent)}</p>` : ""}</fieldset>
    <fieldset class="fld"><legend>Interactive widgets in solutions</legend><p class="hint">${esc(WIDGET_HELP[f.widgets] || "")}</p>
      <div class="opts seg">${S.options.widgets.map((w) => radio("widgets", w, f.widgets === w, `<span>${esc(w)}</span>`)).join("")}</div></fieldset>`;
  return `<h2>Set up your module</h2><p class="lead">A few answers, once. They live in <code>.claude/module.settings.json</code> and you can change them any time.</p>
  <div class="setup"><div>
    ${S.sample ? `<div class="note warn" data-k="sample"><strong>Example course found.</strong> This folder still holds the example course that came with Sílabo. It will be replaced by your course. Your own files are never touched. Type <code>reset</code> to confirm.<br><input type="text" class="small" id="f-reset" value="${esc(local.reset)}" placeholder="reset" aria-label="Type reset to confirm" autocomplete="off" style="margin-top:.5rem"${local.resetErr ? ' aria-invalid="true" aria-describedby="e-reset"' : ""}>${local.resetErr ? `<p class="err" id="e-reset">Problem: Type reset to continue</p>` : ""}</div>` : ""}
    <div class="fld"><label class="lbl" for="f-title">Module title</label><p class="hint" id="h-title">Shown in the sidebar and the browser tab. Up to 80 characters.</p>
      <input type="text" id="f-title" value="${esc(f.title)}" maxlength="80" autocomplete="off" aria-describedby="h-title${err.title ? " e-title" : ""}"${err.title ? ' aria-invalid="true"' : ""}>
      ${err.title ? `<p class="err" id="e-title">Problem: ${esc(err.title)}</p>` : ""}</div>
    <fieldset class="fld"><legend>Coding agent</legend><p class="hint">It writes the lessons from your files. It runs on this computer.</p>
      <div class="opts cards">${agents.map((a) => radio("agent", a.name, f.agent === a.name, `<span>${esc(AGENT_NAME[a.name] || a.name)}</span><small class="${a.installed ? "ok" : "warn"}">${a.installed ? "Installed" : "Not found"}${a.name !== "claude" ? ", less tested" : ""}</small>`)).join("")}</div>
      <p class="hint" style="margin:.75rem 0 .25rem"><label for="f-model">Model (optional)</label></p>
      <input type="text" id="f-model" style="max-width:26rem" value="${esc(f.model || "")}" placeholder="${esc(S.options.modelHints[f.agent] || "")}" autocomplete="off" spellcheck="false" aria-describedby="h-model${err.model ? " e-model" : ""}"${err.model ? ' aria-invalid="true"' : ""}>
      <p class="hint" id="h-model" style="margin-top:.25rem">Leave this empty unless you know you want a different model. The agent then uses its own default.</p>
      ${err.model ? `<p class="err" id="e-model">Problem: ${esc(err.model)}</p>` : ""}
      ${cur && !cur.installed ? `<div class="cmd"><code>${esc(cur.install)}</code><button class="btn sm" data-copy="${esc(cur.install)}" data-what="the install command">Copy</button></div><p class="hint" style="margin-top:.25rem">Install it before you sort your files (the next step).</p>` : ""}</fieldset>
    ${fold("app", "Appearance and options (optional)", `<div class="foldbody">${appearance}</div>`, "", !!(err.lang || err.accent))}
    ${fold("pf", badChecks ? `This computer: ${plural(badChecks, "check")} to fix` : `This computer is ready (${S.preflight.length} checks)`, `<div class="foldbody"><p class="hint">What this page needs to run on your computer.</p>${checks}</div>`, "", badChecks > 0)}
    <button class="btn primary" data-do="save-setup" style="margin-top:1.5rem">Save and continue</button>
  </div>
  <aside class="preview" style="--pv:${esc(HEX.test(f.accent) ? f.accent : "var(--accent)")}" aria-label="Preview"><p class="cap">Preview of your sidebar</p>
    <p class="pt">${esc(f.title.trim() || "Your module title")}</p>
    <ul><li class="on">Lesson</li><li>Quiz</li><li>Cards</li><li>Exercises</li></ul><span class="pa">Check answer</span></aside></div>`;
}

function fileRows() {
  const rows = [];
  for (const u of local.ups) {
    rows.push(`<li class="f up item-in${u.state === "fail" ? " bad" : ""}" data-k="u${u.id}"><span class="ty">${esc(((u.name.split(".").pop() || "file").slice(0, 4)).toUpperCase())}</span><span class="nm" title="${esc(u.name)}">${esc(mid(base(u.name)))}</span><span class="muted">${u.state === "fail" ? "" : Math.round(u.pct * 100) + "%"}</span>
      <span class="meta">${u.state === "fail" ? "Could not add this file." : "Uploading, " + size(u.kb)}</span>${u.state === "fail" ? `<button class="btn sm" data-ud="${u.id}">Close</button>` : `<span class="prog" role="progressbar" aria-label="Uploading ${esc(u.name)}" aria-valuenow="${Math.round(u.pct * 100)}" aria-valuemin="0" aria-valuemax="100"><div style="width:${Math.round(u.pct * 100)}%"></div></span>`}</li>`);
  }
  let grp = null;
  for (const f of [...S.inbox].sort((a, b) => a.name.localeCompare(b.name))) {
    const slash = f.name.lastIndexOf("/");
    const dir = slash >= 0 ? f.name.slice(0, slash) : "";
    if (dir !== grp) { grp = dir; if (dir) rows.push(`<li class="grp" data-k="g:${esc(dir)}" title="${esc(dir)}">${esc(mid(dir, 60))}${f.from ? ` <span class="muted" style="font-weight:400">${esc(f.from)}</span>` : ""}</li>`); }
    const ty = (f.ext || "file").slice(0, 4).toUpperCase();
    const nm = slash >= 0 ? f.name.slice(slash + 1) : f.name;
    rows.push(`<li class="f" data-k="f:${esc(f.name)}"><span class="ty">${esc(ty)}</span><span class="nm" title="${esc(nm)}">${esc(mid(nm))}</span><button class="btn sm" data-rmfile="${esc(f.name)}" aria-label="Remove ${esc(nm)}">Remove</button>
      <span class="meta">${esc(f.text)}, ${size(f.kb || 0)}${f.warn ? `<span class="warn">${esc(f.warn)}</span>` : ""}</span></li>`);
  }
  return rows.join("");
}
function screenFiles() {
  const n = S.inbox.length;
  return `<h2>Your course files</h2><p class="lead">Slides, exercise sheets, solutions, lab notebooks, past exams, scans. Any names, any folders. Zip files are unpacked for you. Files you add wait in a folder called the inbox until the agent sorts them.</p>
  ${agentMissing()}
  <div class="drop${local.over ? " over" : ""}${n ? " compact" : ""}" id="dropzone"><h3>${n ? "Add more files" : "Drop your course here"}</h3>
    <p class="muted" style="margin:0 0 1rem">Drag files or whole folders onto this page.</p>
    <div class="row" style="justify-content:center"><button class="btn primary" data-do="pick-files">Choose files</button><button class="btn" data-do="pick-dir">Choose a folder</button></div>
    <p class="muted" style="margin:1rem 0 0">Or copy them into <code>sources/inbox/</code>. This page watches the folder.</p></div>
  ${S.unpackFailed.map((x) => `<div class="note warn"><strong>Could not unpack ${esc(x.zip)}.</strong> ${esc(x.reason)} Unzip it yourself into the inbox.</div>`).join("")}
  ${n && S.primaryAgent ? `<p class="hint costline">${esc(S.costLine)}</p>` : ""}
  ${n || local.ups.length ? `<h3>${plural(n, "file")} in the inbox</h3><ul class="files">${fileRows()}</ul>` : `<p class="muted">Nothing here yet. The agent needs at least the lecture slides or notes of one chapter.</p>`}`;
}

const NEED = { lesson: "lecture", quiz: "lecture", cards: "lecture", cheatsheet: "lecture", td: "td", tp: "tp" };
const PAGE_NAME = { lesson: "Lesson", quiz: "Quiz", cards: "Cards", td: "Exercises (TD)", tp: "Lab (TP)", cheatsheet: "Cheatsheet" };
const TAG_HELP = { lecture: "Slides or notes", TD: "Exercise sheet", solution: "Worked answers", lab: "Practical work (TP)", summary: "A recap sheet" };
function pagesOf(c) { return Object.entries(NEED).filter(([, k]) => c[k]).length; }
function planSummary() {
  const p = S.plan;
  if (!p?.chapters.length) return "";
  const pages = p.chapters.reduce((a, c) => a + pagesOf(c), 0) + (p.chapters.some((c) => c.examEligible) ? 1 : 0);
  return `${plural(p.chapters.length, "chapter")}, ${plural(pages, "page")}`;
}
function screenPlan() {
  const p = S.plan;
  if (!p) return `<h2>No plan yet</h2><p class="lead">Go to Files and sort. The agent files every document under a chapter and writes the plan you approve here.</p>`;
  const approved = p.status === "approved";
  const gaps = p.gaps;
  const n = p.chapters.length;
  const rows = p.chapters.map((c, i) => {
    const has = [["lecture", c.lecture], ["TD", c.td], ["solution", c.solution], ["lab", c.tp], ["summary", c.summary]];
    const open = local.expanded[c.slug];
    const fopen = local.expanded["f:" + c.slug];
    const files = c.files || [];
    const nm = c.title || c.slug;
    return `<li class="ch item-in${local.dropAt === c.slug ? " dropat" : ""}${local.drag === c.slug ? " dragging" : ""}" data-k="c:${esc(c.slug)}" data-slug="${esc(c.slug)}">
      <span class="ix"${approved ? "" : ` draggable="true" data-dragix="${esc(c.slug)}" title="Drag to reorder" style="cursor:grab"`}>${i + 1}</span>
      <div>${approved ? `<strong class="ctitle" title="${esc(nm)}">${esc(nm)}</strong>` : `<span class="rn" aria-hidden="true">Rename</span><input type="text" class="ttl" data-rename="${esc(c.slug)}" data-ix="${i}" value="${esc(nm)}" aria-label="Title of chapter ${i + 1}">`}
        <div class="slug">${esc(c.slug)}</div>
        <div class="has">${has.filter(([, v]) => v).map(([l]) => `<span class="tag" title="${esc(TAG_HELP[l])}">${l}</span>`).join("")}${!c.lecture ? '<span class="tag miss">No lecture found</span>' : ""}${!approved && gaps.some((g) => g.toLowerCase().includes(c.slug.toLowerCase())) ? '<span class="tag miss">Has a note above</span>' : ""}
          <button class="btn link sm" data-expand="${esc(c.slug)}" aria-expanded="${open ? "true" : "false"}">${open ? "Hide pages" : `Will write ${plural(pagesOf(c), "page")}`}</button>
          <button class="btn link sm" data-expand="f:${esc(c.slug)}" aria-expanded="${fopen ? "true" : "false"}">${fopen ? "Hide files" : plural(files.length, "source file")}</button></div>
        ${open ? `<p class="muted" style="margin:.25rem 0 0">${Object.entries(NEED).filter(([, k]) => c[k]).map(([k]) => PAGE_NAME[k]).join(", ") || "Nothing yet. Add files for this chapter."}</p>` : ""}
        ${fopen ? (files.length ? `<ul class="srcs">${files.map((x) => `<li title="${esc(x)}">${esc(mid(x, 70))}</li>`).join("")}</ul>` : `<p class="muted" style="margin:.25rem 0 0">No files are filed under this chapter yet.</p>`) : ""}</div>
      <div class="tools">${approved ? "" : `<button class="btn sm" data-move="up" data-slug="${esc(c.slug)}"${i === 0 ? " disabled" : ""} aria-label="Move ${esc(nm)} up">Up</button><button class="btn sm" data-move="down" data-slug="${esc(c.slug)}"${i === n - 1 ? " disabled" : ""} aria-label="Move ${esc(nm)} down">Down</button>`}
        <button class="sw-tog" role="switch" aria-checked="${c.examEligible ? "true" : "false"}" data-exam="${esc(c.slug)}" title="Put this chapter's exercises on the exam page"${approved ? " disabled" : ""}><span class="trk"></span>Exam page</button>
        ${approved ? "" : `<button class="btn sm danger" data-drop="${esc(c.slug)}" aria-label="Drop ${esc(nm)}">Drop</button>`}</div></li>`;
  }).join("");
  const warn = gaps.length ? (approved ? fold("notes", `Notes from sorting (${gaps.length})`, `<ul class="plain foldbody">${gaps.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>`) : `<div class="note warn" data-k="gaps"><strong>Check before you approve (${plural(gaps.length, "warning")}).</strong><ul class="plain">${gaps.map((g) => `<li>${esc(g)}</li>`).join("")}</ul></div>`) : "";
  const est = S.planEstimate;
  const left = S.inbox;
  return `<h2>${approved ? "Plan approved" : "Check the plan"}</h2><p class="lead">${esc(p.title || "Untitled")} (${esc(p.lang || "?")}). ${approved ? "Reopen it to edit." : "Rename a chapter by typing in its title. Reorder with Up and Down, or drag the number. Nothing is written before you approve."}</p>
  ${approved ? "" : `<p class="hint gloss">Tags show what the agent found for each chapter. <b>lecture</b>: slides or notes. <b>TD</b>: exercise sheet. <b>solution</b>: worked answers. <b>lab</b>: practical work (TP). <b>summary</b>: a recap sheet. The <b>Exam page</b> switch puts a chapter's exercises on the exam page. Dropping a chapter only removes it from the plan: pages already written for it stay in the module.</p>`}
  ${approved ? "" : warn}
  ${!approved && est.pages ? `<section class="est" aria-label="Estimate"><p><strong>${plural(est.pages, "page")} to write, about ${esc(est.time)}.</strong> ${est.guess ? "A rough guess: it depends on the agent and the size of your files." : "Based on how long your earlier pages took."}</p></section>` : ""}
  ${p.chapters.length ? `<ol class="chap" id="chaplist">${rows}</ol>` : `<div class="note bad"><strong>The plan has no chapter rows.</strong> Go back to Files and sort again.</div>`}
  ${p.chapters.length && left.length ? fold("notused", `Not used: ${plural(left.length, "file")}`, `<div class="foldbody"><p class="hint">These files stayed in the inbox. The agent did not file them under a chapter, so nothing is written from them.</p><ul class="srcs">${left.map((f) => `<li title="${esc(f.name)}">${esc(mid(f.name, 70))}</li>`).join("")}</ul></div>`) : ""}
  ${approved ? warn : ""}`;
}

const CELLWORD = { waiting: "waiting", writing: "writing", done: "done", failed: "failed", skipped: "skipped", none: "" };
const cell = (st) => `<span class="cell ${st}"><i></i>${CELLWORD[st] ?? st}</span>`;
function lastLine() { return (S.job?.lines || []).filter((l) => l.trim()).slice(-1)[0] || ""; }
function screenBuild() {
  const pr = S.progress;
  const pct = pr.total ? Math.round((pr.done / pr.total) * 100) : 0;
  const active = S.busy && S.job?.active;
  const now = active ? S.job.label : S.buildRunning ? "Starting the next page" : pr.total && pr.done === pr.total ? "Every page is written" : S.paused ? "Paused" : pr.done ? "Stopped, ready to continue" : "Ready to write";
  const stat = `<span><b>${pr.done}</b> of ${pr.total} done</span>${S.buildRunning ? `<span>${mmss(S.elapsed)} so far</span>` : ""}${S.eta ? `<span>about ${words(S.eta)} ${S.buildRunning ? "left" : "to go"}</span>` : ""}${pr.failed ? `<span class="bad"><b>${pr.failed}</b> failed</span>` : ""}`;
  const grid = S.chapters.map((ch) => `<tr data-k="ch:${esc(ch.slug)}"><td title="${esc(ch.title)}">${esc(ch.title)}${ch.inPlan ? "" : ' <span class="muted">(not in the plan)</span>'}</td>${S.pieces.map((p) => `<td>${cell(ch.cells[p.key] ?? "waiting")}</td>`).join("")}</tr>`).join("");
  return `<h2>Writing your module</h2><p class="lead">The agent writes one page at a time. Keep the terminal window open while it writes. You can close this tab: finished files are kept, and the next run continues.</p>
  ${agentMissing()}
  <section class="focus" aria-label="Now"><p class="now">${esc(now)}</p><div class="stat">${stat}</div>
    <div class="bar" role="progressbar" aria-label="Pages written" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pct}%"></div></div>
    ${active ? `<p class="last" title="Last line from the agent">${esc(lastLine().slice(0, 160) || "Waiting for the agent...")}</p>` : ""}</section>
  ${!S.buildRunning && S.estimate.pieces ? `<section class="est" aria-label="Estimate"><p><strong>${plural(S.estimate.pieces, "page")} to write, about ${esc(S.estimate.time)}.</strong> ${S.estimate.guess ? "A rough guess: it depends on the agent and the size of your files. It gets better after the first pages." : "Based on how long your earlier pages took."}</p>
    ${S.estimate.first && S.plan?.status === "approved" ? `<p class="hint">Not sure yet? Write one chapter first, look at it in the preview, then do the rest.</p><button class="btn" data-trial="${esc(S.estimate.first.slug)}"${S.busy ? " disabled" : ""}>Write ${esc(S.estimate.first.title)} first (${plural(S.estimate.first.pieces, "page")}, about ${esc(S.estimate.first.time)})</button>` : ""}</section>` : ""}
  ${S.failed.map((f, i) => `<section class="fail" data-k="fail${i}"><h3>${esc(f.title)}: ${esc(f.what)} failed</h3><pre class="log">${esc(f.log.join("\n"))}</pre>
    <div class="row" style="margin-top:.75rem"><button class="btn sm" data-do="log">Agent log</button></div></section>`).join("")}
  ${S.chapters.length ? `<div class="matrix"><table><thead><tr><th>Chapter</th>${S.pieces.map((p) => `<th>${esc(p.label)}</th>`).join("")}</tr></thead><tbody>${grid}${S.exam ? `<tr data-k="exam"><td>Exam page</td><td>${cell(S.exam)}</td>${"<td></td>".repeat(S.pieces.length - 1)}</tr>` : ""}</tbody></table></div>
    <div class="legend"><span>Each square is one page.</span><span>dashed: waiting</span><span>slash: writing</span><span>filled: done</span><span>crossed: failed</span><span>barred: skipped</span></div>
    ${S.chapters.some((c) => !c.inPlan) ? `<p class="hint">A chapter marked "not in the plan" was dropped from the plan. Pages already written for it stay in the module.</p>` : ""}` : `<p class="muted">Chapters are created from the approved plan when you start.</p>`}`;
}

const SEV = { high: "High", medium: "Medium", low: "Low" };
const REVIEW_FILE = { lesson: "lesson.mdx", quiz: "quiz.json", cards: "cards.json", cheatsheet: "cheatsheet.mdx", td: "td.mdx", tp: "tp.mdx" };
function reviewChapter(h) {
  const l = h.toLowerCase().trim();
  return S.chapters.find((c) => c.slug.toLowerCase() === l || c.title.toLowerCase() === l) || S.chapters.find((c) => l.includes(c.slug.toLowerCase()));
}
function reviewPath(ch, text) {
  const hit = Object.keys(REVIEW_FILE).find((k) => new RegExp(`\\b${k}\\b`, "i").test(text));
  return `content/chapters/${ch.slug}/${hit ? REVIEW_FILE[hit] : ""}`;
}
function screenReview() {
  const items = S.review;
  const working = S.busy && S.job?.active;
  const jobBox = working ? `<section class="focus" aria-label="Now"><p class="now">${esc(S.job.label)}</p><p class="last">${esc(lastLine().slice(0, 160) || "Working...")}</p></section>` : "";
  if (items == null) return `<h2>Check the work</h2><p class="lead">The reviewer re-solves every answer key, compares exercises with your sources and reads every page. It only reports. It changes no content.</p>${agentMissing()}${jobBox}`;
  const groups = new Map();
  items.forEach((it, i) => {
    const ch = reviewChapter(it.chapter || "");
    const k = ch ? ch.title : it.chapter || "General";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push([it, i, ch]);
  });
  const list = [...groups].map(([ch, arr]) => `<section class="rgrp" data-k="rg:${esc(ch)}"><h3>${esc(ch)}</h3>${arr.map(([it, i, c]) => `<div class="item${local.fixing === i && working ? " fixing" : ""}" data-k="ri${i}"><span class="sev ${it.sev}">${SEV[it.sev] || esc(it.sev)}</span><div class="txt">${esc(it.text)}${c ? `<div class="slug">${esc(reviewPath(c, it.text))}</div>` : ""}</div>
    <button class="btn sm" data-fix="${i}"${S.busy ? " disabled" : ""}>${local.fixing === i && working ? "Fixing" : "Fix this"}</button></div>`).join("")}</section>`).join("");
  return `<h2>${items.length ? `${plural(items.length, "problem")} to look at` : "No problems found"}</h2><p class="lead">${items.length ? "Fix one, or use the main button to send them all to the agent. The review runs once more after." : "The automated review found nothing. Still open the site and read it once."}</p>
  ${agentMissing()}${jobBox}${items.length ? list : ""}`;
}

function chk(name, label) {
  const v = S.checks[name];
  const word = v == null ? "not run" : v === 0 ? "passed" : "failed";
  return `<dt>${label}</dt><dd class="${v === 0 ? "ok" : v == null ? "muted" : "bad"}">${word} <button class="btn link sm" data-check="${name}"${S.busy ? " disabled" : ""}>${v == null ? "Run" : "Run again"}</button></dd>`;
}
function screenDone() {
  const pr = S.progress;
  const all = pr.total && pr.done === pr.total;
  const left = pr.failed + pr.skipped;
  const open = S.review?.length || 0;
  const cmd = (c) => `<div class="cmd"><code>${esc(c)}</code><button class="btn sm" data-copy="${esc(c)}" data-what="the command">Copy</button></div>`;
  const site = S.dev.active
    ? (S.dev.url ? `<a class="btn primary" href="${esc(S.dev.url)}" target="_blank" rel="noopener">Open the site</a><button class="btn" data-act="site">Stop the preview</button><span class="muted">${esc(S.dev.url)}</span>` : `<button class="btn primary" disabled>Starting the preview</button><button class="btn" data-act="site">Stop the preview</button>`)
    : `<button class="btn primary" data-act="site">Start the preview</button><span class="muted">Read every page once. That is the real check.</span>`;
  return `<section class="sheet" aria-labelledby="dt"><h2 id="dt">${all ? (open ? `Your module is written, with ${plural(open, "open problem")}` : "Your module is written") : "Your module is partly written"}</h2>
    ${open ? `<p>The review left problems open. <button class="btn link sm" data-go="4">Go back to Review</button></p>` : ""}
    <dl><dt>Chapters</dt><dd>${S.chapters.length}</dd><dt>Pages</dt><dd>${pr.done} of ${pr.total}</dd>${left ? `<dt>Needs a retry</dt><dd class="warn">${left}</dd>` : ""}${S.review ? `<dt>Review</dt><dd>${open ? plural(open, "open problem") + " in sources/REVIEW.md" : "no problems"}</dd>` : ""}${chk("validate", "Content check")}${chk("build", "Full build")}</dl>
    ${left ? `<p class="warn" style="font-weight:600">${plural(left, "page")} failed or skipped. Go back to Build to retry.</p>` : ""}
    <div class="next">${site}</div></section>
  <section class="cmds"><h3>To keep a copy</h3>${cmd("git add content public components")}${cmd('git commit -m "Fill module"')}
    <p class="muted">The folder <code>sources/</code> may hold files you do not own, so these commands leave it out.</p>
    <h3 style="margin-top:1.5rem">To get a folder you can upload to a web host</h3>${cmd("npm run build")}
    <p class="muted">The result is in the <code>out</code> folder. This tool never commits, pushes or deploys. That is your call.</p></section>`;
}
const SCREENS = [screenSetup, screenFiles, screenPlan, screenBuild, screenReview, screenDone];

// ------------------------------------------------------------------ chrome
function stepSummary(i) {
  if (!S) return "";
  switch (i) {
    case 0: return S.setupDone ? (S.module || "saved") : "not set";
    case 1: return S.inbox.length ? plural(S.inbox.length, "file") : "empty";
    case 2: return S.plan ? (S.plan.status === "approved" ? "approved" : plural(S.plan.chapters.length, "chapter")) : "no plan";
    case 3: return S.progress.total ? `${S.progress.done} of ${S.progress.total}` : "not started";
    case 4: return S.review == null ? "not run" : S.review.length ? plural(S.review.length, "problem") : "clean";
    default: return S.progress.total && S.progress.done === S.progress.total ? "complete" : "";
  }
}
function secondary() {
  const b = (label, attrs, cls = "") => `<button class="btn ${cls}" ${attrs}>${esc(label)}</button>`;
  const out = [];
  switch (S.step) {
    case 1: out.push(b("Rescan", 'data-act="rescan"')); if (S.plan) out.push(b("Skip to the plan", 'data-go="2"')); break;
    case 2: if (S.plan?.status === "approved") out.push(b("Reopen the plan", 'data-plan="reopen"')); break;
    case 3:
      if (S.buildRunning) out.push(b("Skip this task", 'data-act="skip"'), b("Stop now", 'data-act="stop"', "danger"));
      else if (S.progress.failed) out.push(b("Go on anyway", 'data-go="4"'));
      break;
    case 4:
      if (S.review != null) out.push(b("Run review again", 'data-act="review"'));
      out.push(b("Skip to Done", 'data-go="5"'));
      break;
  }
  if (S.busy && S.step !== 3) out.push(b("Stop", 'data-act="stopjob"', "danger"));
  if (S.step >= 1) out.push(b("Agent log", `data-do="log" aria-expanded="${local.drawer}"`));
  return out.join("");
}
function sumText() {
  if (!S) return "";
  if (S.step === 2 && S.plan?.status !== "approved") return planSummary();
  if (S.step === 3 && S.progress.total) return `${plural(S.progress.left, "page")} to write`;
  return "";
}
function modalHtml() {
  if (local.help) {
    return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" data-k="help"><div class="box"><h3 id="mt">Keyboard</h3><table><tbody>
      <tr><td><span class="kbd">Enter</span></td><td>Press the focused button</td></tr>
      <tr><td><span class="kbd">Left</span> <span class="kbd">Right</span></td><td>Go to the previous or next step</td></tr>
      <tr><td><span class="kbd">d</span></td><td>Show or hide the agent log</td></tr>
      <tr><td><span class="kbd">Alt</span> + <span class="kbd">Up</span> <span class="kbd">Down</span></td><td>Move a chapter, while its title is focused</td></tr>
      <tr><td><span class="kbd">?</span></td><td>This help</td></tr><tr><td><span class="kbd">Esc</span></td><td>Close this, or the agent log</td></tr></tbody></table>
      <p class="muted" style="margin-top:.75rem">Letter and arrow keys only act when no field is focused.</p><div class="row" style="margin-top:1rem"><button class="btn primary" data-do="help" autofocus>Close</button></div></div></div>`;
  }
  if (S.confirm) {
    const c = S.confirm;
    return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" data-k="consent"><div class="box"><h3 id="mt">${esc(c.title)}</h3>${(c.paras || []).map((l) => `<p>${esc(l)}</p>`).join("")}
      ${c.command ? `<details class="fold" data-fold="cmd"${local.fold.cmd ? " open" : ""}><summary>Show the exact command</summary><pre class="cmdline"><code>${esc(c.command)}</code></pre></details>` : ""}
      <div class="row" style="margin-top:1rem"><button class="btn primary" data-confirm="yes">Allow</button><button class="btn" data-confirm="no" autofocus>Cancel</button></div></div></div>`;
  }
  return "";
}

function bannerHtml() {
  if (!local.connected) return `<div class="banner" data-k="lost"><strong>Problem:</strong> Lost the connection to the local server. Restart it with <code>npm run web</code> in the course folder, then use the new link it prints.</div>`;
  if (S.auth) return `<div class="banner" data-k="auth"><strong>Problem:</strong> ${esc(S.auth.name)} may not be signed in. Open a terminal, run <code>${esc(S.auth.bin)}</code>, sign in, then press Try again. <button class="btn sm" data-act="tryagain">Try again</button></div>`;
  if (S.problem && S.msg) return `<div class="banner" data-k="prob"><strong>Problem:</strong> ${esc(S.msg)}</div>`;
  return "";
}

let navKey = "";
function render() {
  if (!S) return;
  document.title = (S.module ? S.module + ": " : "") + "Sílabo";
  $("mod").textContent = S.module;
  $("mod").title = S.module || "";
  const c = $("conn");
  c.textContent = local.connected ? "Connected" : "Reconnecting";
  c.className = "conn" + (local.connected ? "" : " off");
  patch($("steps"), S.steps.map((n, i) => {
    const cur = i === S.step, done = S.stepsDone[i] && !cur;
    const sm = stepSummary(i);
    return `<li data-k="s${i}"><button ${cur ? 'aria-current="step"' : ""} class="${done ? "done" : ""}" data-go="${i}"><span class="n">${i + 1}</span><span class="t">${esc(n)}${done ? '<span class="sr"> (done)</span>' : ""}</span><span class="sum" title="${esc(sm)}">${esc(sm)}</span></button></li>`;
  }).join(""));
  const sl = $("slash");
  const curBtn = $("steps").querySelector('[aria-current="step"]');
  if (curBtn) { const r = curBtn.getBoundingClientRect(), w = $("stepwrap").getBoundingClientRect(); sl.style.transform = `translateY(${r.top - w.top + r.height / 2 - 6}px)`; }

  patch($("banner"), bannerHtml());
  // Footer message: plain notices fade after a few seconds and on a step change. Problems live in the banner.
  const note = local.connected && !S.problem && !S.auth ? S.msg || "" : "";
  const src = S.step + "|" + note;
  if (src !== local.msgSrc) {
    local.msgSrc = src; local.msgHide = false;
    clearTimeout(local.msgTimer);
    if (note) local.msgTimer = setTimeout(() => { local.msgHide = true; render(); }, 8000);
  }
  $("msg").textContent = local.msgHide ? "" : note || (S.busy ? "Working..." : "");

  if (S.step !== local.lastStep) local.more = false;
  const agentOff = S.primaryAgent && !S.agent.installed;
  const sum = sumText();
  const sec = secondary();
  const mainBtn = S.step === 0 || S.step === 5 || agentOff || !S.primary ? "" : `<button class="btn primary" data-act="primary">${esc(S.primary)}</button>`;
  const cost = S.primaryAgent && S.costLine && S.step !== 0 ? `<span class="costl">${esc(S.costLine)}</span>` : "";
  patch($("bar"), mainBtn + (sum ? `<span class="sumtxt">${esc(sum)}</span>` : "") + cost + `<span class="grow"></span>` + (sec ? `<button class="btn more-btn" data-do="more" aria-expanded="${local.more}">More</button><span class="sec${local.more ? " open" : ""}">${sec}</span>` : ""));
  document.documentElement.style.setProperty("--foot", document.querySelector("footer").offsetHeight + "px");

  if (local.saving && S.step !== 0) { unpersist(); local.saving = false; local.saved = null; }
  if (S.dev.url && local.wantOpen) { local.wantOpen = false; const w = window.open(S.dev.url, "_blank"); if (w) w.opener = null; }
  if (!S.dev.active) local.wantOpen = local.wantOpen && false;

  const stepChanged = S.step !== local.lastStep;
  patch($("app"), SCREENS[S.step]());
  if (stepChanged) {
    const app = $("app");
    app.classList.remove("enter"); void app.offsetWidth; app.classList.add("enter");
    if (local.lastStep >= 0) {
      window.scrollTo(0, 0);
      const h = app.querySelector("h2");
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
    local.lastStep = S.step;
  }

  const had = $("modal").firstElementChild?.dataset.k;
  patch($("modal"), modalHtml());
  const has = $("modal").firstElementChild?.dataset.k;
  if (has && has !== had) { local.opener = document.activeElement; $("modal").querySelector("[autofocus]")?.focus(); }
  else if (!has && had && local.opener?.isConnected) { local.opener.focus(); local.opener = null; }

  const dr = $("drawer");
  dr.classList.toggle("open", local.drawer);
  dr.inert = !local.drawer;
  const pre = $("logpre");
  const near = pre.scrollHeight - pre.scrollTop - pre.clientHeight < 40;
  const text = S.job ? S.job.lines.join("\n") : "Nothing has run yet. When the agent works, its output appears here.";
  if (pre.textContent !== text) { pre.textContent = text; if (near) pre.scrollTop = pre.scrollHeight; }
  $("dtitle").textContent = S.job ? `${S.job.label}${S.job.active ? "" : S.job.code === 0 ? " (finished)" : S.job.code == null ? " (stopped)" : ` (failed, code ${S.job.code})`}` : "Agent log";
  $("helpbtn").setAttribute("aria-expanded", String(local.help));

  patch($("toasts"), local.toasts.map((t) => `<div class="toast" data-k="t${t.id}"><span>${esc(t.text)}</span>${t.undo ? `<button data-undo="${t.id}">Undo</button>` : ""}<button data-dismiss="${t.id}">Close</button></div>`).join(""));
  if (local.fixing != null && !S.busy) local.fixing = null;
  // After a drop the list re-renders; put the focus back on the next chapter title once the dropped row is gone.
  const fa = local.focusAfter;
  if (fa && S.plan && !S.plan.chapters.some((c) => c.slug === fa.gone)) {
    local.focusAfter = null;
    document.querySelector(`[data-rename="${CSS.escape(fa.to)}"]`)?.focus();
  }
}

// ------------------------------------------------------------------ events
async function moveBy(slug, d) {
  for (let i = 0; i < Math.abs(d); i++) await act("plan", { op: "move", slug, dir: d < 0 ? "up" : "down" });
}
function saveSetup() {
  const f = local.form;
  if (!f) return;
  if (Object.keys(formErrors(f)).length) { local.tried = true; render(); const bad = document.querySelector('#app [aria-invalid="true"]'); bad?.focus(); toast("Fix the highlighted field first."); return; }
  if (S.sample && local.reset.trim() !== "reset") { local.resetErr = true; render(); $("f-reset")?.focus(); return; }
  local.saving = true;
  act("setup", { form: f, confirmReset: S.sample ? true : undefined }).then(() => { if (S?.step === 0) local.saving = false; });
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  const d = el.dataset;
  if (el.closest(".sec")) local.more = false;
  if (d.act === "site" && !S.dev.active) local.wantOpen = true;
  if (d.act) act(d.act);
  else if (d.go != null) act("go", { step: Number(d.go) });
  else if (d.plan) act("plan", { op: d.plan });
  else if (d.move) act("plan", { op: "move", slug: d.slug, dir: d.move });
  else if (d.drop) {
    const list = S.plan?.chapters || [];
    const i = list.findIndex((c) => c.slug === d.drop);
    const name = list[i]?.title || d.drop;
    const next = list[i + 1] || list[i - 1];
    if (next) { local.focusAfter = { gone: d.drop, to: next.slug }; document.querySelector(`[data-rename="${CSS.escape(next.slug)}"]`)?.focus(); }
    act("plan", { op: "drop", slug: d.drop });
    toast(`Dropped ${name}.`, () => act("plan", { op: "undo" }));
  }
  else if (d.exam) act("plan", { op: "exam", slug: d.exam });
  else if (d.expand) { local.expanded[d.expand] = !local.expanded[d.expand]; render(); }
  else if (d.trial != null) act("trial", { only: d.trial });
  else if (d.fix != null) { local.fixing = Number(d.fix); act("fix", { indices: [Number(d.fix)] }); }
  else if (d.check) act("check", { which: d.check });
  else if (d.confirm) act("confirm", { yes: d.confirm === "yes" });
  else if (d.copy) copy(d.copy, d.what || "it");
  else if (d.rmfile) { const nm = base(d.rmfile); act("removefile", { file: d.rmfile }); toast(`Removed ${nm}.`, () => act("restorefile", { file: d.rmfile })); }
  else if (d.ud) { local.ups = local.ups.filter((u) => u.id !== Number(d.ud)); render(); }
  else if (d.undo) { const t = local.toasts.find((x) => x.id === Number(d.undo)); dismiss(Number(d.undo)); t?.undo?.(); }
  else if (d.dismiss) dismiss(Number(d.dismiss));
  else if (d.do === "pick-files") $("pickFiles").click();
  else if (d.do === "pick-dir") $("pickDir").click();
  else if (d.do === "log") { local.drawer = !local.drawer; render(); }
  else if (d.do === "more") { local.more = !local.more; render(); }
  else if (d.do === "help") { local.help = !local.help; render(); }
  else if (d.do === "save-setup") saveSetup();
});
$("dclose").addEventListener("click", () => { local.drawer = false; render(); });
document.addEventListener("toggle", (e) => { const k = e.target?.dataset?.fold; if (k) local.fold[k] = e.target.open; }, true);
const FIELD = { "f-title": "title", "f-lang": "lang", "f-accent": "accent", "f-model": "model" };
document.addEventListener("focusout", (e) => {
  const k = FIELD[e.target.id];
  if (k && local.form && !local.touched[k]) { local.touched[k] = true; render(); }
});
document.addEventListener("input", (e) => {
  const id = e.target.id;
  if (id === "f-reset") { local.reset = e.target.value; persist(); if (local.resetErr && local.reset.trim() === "reset") { local.resetErr = false; render(); } return; }
  if (!local.form) return;
  if (id === "f-title") local.form.title = e.target.value;
  else if (id === "f-lang") local.form.lang = e.target.value.trim();
  else if (id === "f-accent") local.form.accent = e.target.value.trim();
  else if (id === "f-model") local.form.model = e.target.value.trim();
  else return;
  persist();
  render();
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.f && local.form) { local.form[t.dataset.f] = t.value; persist(); render(); }
  else if (t.id === "f-accent-pick" && local.form) { local.form.accent = t.value.toUpperCase(); persist(); render(); }
  else if (t.dataset.rename) { const v = t.value.trim(); if (v) act("plan", { op: "rename", slug: t.dataset.rename, title: v }); }
});
// drag a chapter by its number
document.addEventListener("dragstart", (e) => {
  const h = e.target.closest?.("[data-dragix]");
  if (!h) return;
  local.drag = h.dataset.dragix; e.dataTransfer.setData("text/plain", local.drag); e.dataTransfer.effectAllowed = "move"; setTimeout(render, 0);
});
document.addEventListener("dragover", (e) => {
  if (!local.drag) return;
  const li = e.target.closest?.("li.ch");
  if (!li) return;
  e.preventDefault();
  if (local.dropAt !== li.dataset.slug) { local.dropAt = li.dataset.slug; render(); }
});
document.addEventListener("drop", async (e) => {
  if (!local.drag) return;
  e.preventDefault();
  const from = local.drag, to = local.dropAt;
  local.drag = local.dropAt = null; render();
  const list = S.plan?.chapters.map((c) => c.slug) || [];
  if (to && from !== to) await moveBy(from, list.indexOf(to) - list.indexOf(from));
});
document.addEventListener("dragend", () => { if (local.drag) { local.drag = local.dropAt = null; render(); } });

document.addEventListener("keydown", (e) => {
  const t = e.target;
  const typing = t.matches?.("input[type=text], textarea, select");
  if (e.key === "Escape") {
    if (local.help) { local.help = false; render(); }
    else if (local.more) { local.more = false; render(); }
    else if (local.drawer) { local.drawer = false; render(); }
    return;
  }
  if (local.help || S?.confirm) {
    if (e.key === "?" && local.help && !typing) { local.help = false; render(); return; }
    if (e.key === "Tab") {
      const f = [...$("modal").querySelectorAll("button")];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
    return;
  }
  if (t.dataset?.rename) {
    if (e.key === "Enter") { t.blur(); return; }
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); act("plan", { op: "move", slug: t.dataset.rename, dir: e.key === "ArrowUp" ? "up" : "down" }); setTimeout(() => document.querySelector(`[data-rename="${CSS.escape(t.dataset.rename)}"]`)?.focus(), 120); return; }
  }
  if (!S || e.metaKey || e.ctrlKey || e.altKey) return;
  if (typing) { if (e.key === "Enter" && t.id === "f-title") { e.preventDefault(); saveSetup(); } return; }
  if (e.key === "?") { local.help = true; render(); return; }
  if (t.closest?.("button, a, [role=switch], summary")) { if (e.key === "Enter" || e.key === " ") return; }
  if (e.key === "d") { local.drawer = !local.drawer; render(); }
  else if (e.key === "ArrowRight" && S.step < S.steps.length - 1) act("go", { step: S.step + 1 });
  else if (e.key === "ArrowLeft" && S.step > 0) act("go", { step: S.step - 1 });
});
