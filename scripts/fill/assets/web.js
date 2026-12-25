"use strict";
// Sílabo fill page. Vanilla, no dependencies. State comes from the server over SSE;
// the DOM is patched in place (keyed), so focus, caret and scroll survive every update.
const TOKEN = new URLSearchParams(location.search).get("t") || "";
let S = null;
const local = {
  form: null, reset: "", tried: false, drawer: false, over: false, ups: [], toasts: [], help: false,
  expanded: {}, drag: null, dropAt: null, fixing: null, connected: false, lastStep: -1, opener: null, seq: 0,
};
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const hdr = { "x-fill-token": TOKEN, "content-type": "application/json" };
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const size = (kb) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`);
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
    toast("Could not reach the local server. Is it still running in your terminal?");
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
  setTimeout(() => dismiss(id), undo ? 9000 : 5000);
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
    x.onload = () => { u.state = x.status === 200 ? "done" : "fail"; resolve(); };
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
  toast(bad.length ? `Added ${batch.length - bad.length} of ${batch.length} files. Could not add ${bad.map((b) => b.name).join(", ")}.` : `Added ${plural(batch.length, "file")} to the inbox.`);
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
function screenSetup() {
  if (!local.form && S.form) local.form = { ...S.form };
  const f = local.form || { title: "", lang: "en", accent: "", widgets: "where useful", agent: "claude", model: "" };
  const err = local.tried ? formErrors(f) : {};
  const knownLang = LANGS.some(([c]) => c === f.lang);
  const knownAcc = ACCENTS.some(([c]) => c.toLowerCase() === (f.accent || "").toLowerCase());
  const accHex = HEX.test(f.accent) ? f.accent : "#9D215A";
  const agents = S.options.agents;
  const cur = agents.find((a) => a.name === f.agent);
  const radio = (name, val, checked, body, cls = "") => `<label class="opt ${cls}"><input type="radio" name="${name}" data-f="${name}" value="${esc(val)}"${checked ? " checked" : ""}>${body}</label>`;
  return `<h2>Set up your module</h2><p class="lead">Five answers, once. They live in <code>.claude/module.settings.json</code> and you can change them any time.</p>
  <div class="setup"><div>
    <div class="fld"><label class="lbl" for="f-title">Module title</label><p class="hint" id="h-title">Shown in the sidebar and the browser tab.</p>
      <input type="text" id="f-title" value="${esc(f.title)}" autocomplete="off" aria-describedby="h-title${err.title ? " e-title" : ""}"${err.title ? ' aria-invalid="true"' : ""}>
      ${err.title ? `<p class="err" id="e-title">${esc(err.title)}</p>` : ""}</div>
    <fieldset class="fld"><legend>Language</legend><p class="hint">The language the course is written in.</p>
      <div class="opts">${LANGS.map(([c, n]) => radio("lang", c, f.lang === c, `<span>${esc(n)} <span class="code">${esc(c)}</span></span>`)).join("")}</div>
      <p class="hint" style="margin:.75rem 0 .25rem"><label for="f-lang">Another language code</label></p>
      <input type="text" class="small" id="f-lang" value="${knownLang ? "" : esc(f.lang)}" placeholder="e.g. sv or zh-TW" autocomplete="off"${err.lang ? ' aria-invalid="true" aria-describedby="e-lang"' : ""}>
      ${err.lang ? `<p class="err" id="e-lang">${esc(err.lang)}</p>` : ""}</fieldset>
    <fieldset class="fld"><legend>Accent colour</legend><p class="hint">Links, the active step and buttons in your course site.</p>
      <div class="opts">${ACCENTS.map(([c, n]) => radio("accent", c, (f.accent || "").toLowerCase() === c.toLowerCase(), `<i class="sw" style="background:${c || "var(--accent)"}"></i><span>${n}</span>`)).join("")}</div>
      <p class="hint" style="margin:.75rem 0 .25rem"><label for="f-accent">Or your own colour</label></p>
      <div class="row"><input type="text" class="small" id="f-accent" value="${knownAcc ? "" : esc(f.accent)}" placeholder="#3D5AF1" autocomplete="off"${err.accent ? ' aria-invalid="true" aria-describedby="e-accent"' : ""}>
      <input type="color" id="f-accent-pick" value="${accHex}" aria-label="Pick a colour"></div>
      ${err.accent ? `<p class="err" id="e-accent">${esc(err.accent)}</p>` : ""}</fieldset>
    <fieldset class="fld"><legend>Interactive widgets in solutions</legend><p class="hint">${esc(WIDGET_HELP[f.widgets] || "")}</p>
      <div class="opts seg">${S.options.widgets.map((w) => radio("widgets", w, f.widgets === w, `<span>${esc(w)}</span>`)).join("")}</div></fieldset>
    <fieldset class="fld"><legend>Coding agent</legend><p class="hint">It writes the lessons from your files. It runs on this computer.</p>
      <div class="opts cards">${agents.map((a) => radio("agent", a.name, f.agent === a.name, `<span>${esc(AGENT_NAME[a.name] || a.name)}</span><small class="${a.installed ? "ok" : "warn"}">${a.installed ? "Installed" : "Not found"}${a.name !== "claude" ? ", less tested" : ""}</small>`)).join("")}</div>
      <p class="hint" style="margin:.75rem 0 .25rem"><label for="f-model">Model (optional)</label></p>
      <input type="text" class="small" id="f-model" value="${esc(f.model || "")}" placeholder="${esc(S.options.modelHints[f.agent] || "")}" autocomplete="off" spellcheck="false"${err.model ? ' aria-invalid="true" aria-describedby="e-model"' : ""}>
      <p class="hint" style="margin-top:.25rem">Empty uses the agent's own default.</p>
      ${err.model ? `<p class="err" id="e-model">${esc(err.model)}</p>` : ""}
      ${cur && !cur.installed ? `<div class="cmd"><code>${esc(cur.install)}</code><button class="btn sm" data-copy="${esc(cur.install)}" data-what="the install command">Copy</button></div><p class="hint" style="margin-top:.25rem">Install it any time before Build. You can finish setup now.</p>` : ""}</fieldset>
    ${S.sample ? `<div class="note warn"><strong>The sample module is still here.</strong> Saving deletes it: chapters, exam and sample widgets. Type <code>reset</code> to allow that.<br><input type="text" class="small" id="f-reset" value="${esc(local.reset)}" placeholder="reset" aria-label="Type reset to confirm" autocomplete="off" style="margin-top:.5rem"></div>` : ""}
    <button class="btn primary" data-do="save-setup">Save and continue</button>
  </div>
  <aside class="preview" style="--pv:${esc(HEX.test(f.accent) ? f.accent : "var(--accent)")}" aria-label="Preview"><p class="cap">Preview of your sidebar</p>
    <p class="pt">${esc(f.title.trim() || "Your module title")}</p>
    <ul><li class="on">Lesson</li><li>Quiz</li><li>Cards</li><li>Exercises</li></ul><span class="pa">Check answer</span></aside></div>`;
}

function fileRows() {
  const rows = [];
  for (const u of local.ups) {
    rows.push(`<li class="f up item-in${u.state === "fail" ? " bad" : ""}" data-k="u${u.id}"><span class="ty">${esc(((u.name.split(".").pop() || "file").slice(0, 4)).toUpperCase())}</span><span class="nm">${esc(u.name)}</span><span class="muted">${u.state === "fail" ? "" : Math.round(u.pct * 100) + "%"}</span>
      <span class="meta">${u.state === "fail" ? "Could not add this file." : "Uploading, " + size(u.kb)}</span>${u.state === "fail" ? `<button class="btn sm" data-ud="${u.id}">Dismiss</button>` : `<span class="prog" role="progressbar" aria-label="Uploading ${esc(u.name)}" aria-valuenow="${Math.round(u.pct * 100)}" aria-valuemin="0" aria-valuemax="100"><div style="width:${Math.round(u.pct * 100)}%"></div></span>`}</li>`);
  }
  let grp = null;
  for (const f of [...S.inbox].sort((a, b) => a.name.localeCompare(b.name))) {
    const slash = f.name.lastIndexOf("/");
    const dir = slash >= 0 ? f.name.slice(0, slash) : "";
    if (dir !== grp) { grp = dir; if (dir) rows.push(`<li class="grp" data-k="g:${esc(dir)}">${esc(dir)}${f.from ? ` <span class="muted" style="font-weight:400">${esc(f.from)}</span>` : ""}</li>`); }
    const ty = (f.ext || "file").slice(0, 4).toUpperCase();
    rows.push(`<li class="f" data-k="f:${esc(f.name)}"><span class="ty">${esc(ty)}</span><span class="nm">${esc(slash >= 0 ? f.name.slice(slash + 1) : f.name)}</span><button class="btn sm" data-rmfile="${esc(f.name)}" aria-label="Remove ${esc(f.name)}">Remove</button>
      <span class="meta">${esc(f.text)}${f.kb ? `, ${size(f.kb)}` : ""}${f.warn ? `<span class="warn">${esc(f.warn)}</span>` : ""}</span></li>`);
  }
  return rows.join("");
}
function screenFiles() {
  const n = S.inbox.length;
  return `<h2>Your course files</h2><p class="lead">Slides, exercise sheets, solutions, lab notebooks, past exams, scans. Any names, any folders. Zip files are unpacked for you.</p>
  <div class="drop${local.over ? " over" : ""}${n ? " compact" : ""}" id="dropzone"><h3>${n ? "Add more files" : "Drop your course here"}</h3>
    <p class="muted" style="margin:0 0 1rem">Drag files or whole folders onto this page.</p>
    <div class="row" style="justify-content:center"><button class="btn primary" data-do="pick-files">Choose files</button><button class="btn" data-do="pick-dir">Choose a folder</button></div>
    <p class="muted" style="margin:1rem 0 0">Or copy them into <code>sources/inbox/</code>. This page watches the folder.</p></div>
  ${S.unpackFailed.map((x) => `<div class="note warn"><strong>Could not unpack ${esc(x.zip)}.</strong> ${esc(x.reason)} Unzip it yourself into the inbox.</div>`).join("")}
  ${n || local.ups.length ? `<h3>${plural(n, "file")} in the inbox</h3><ul class="files">${fileRows()}</ul>` : `<p class="muted">Nothing here yet. The agent needs at least the lecture slides or notes of one chapter.</p>`}`;
}

const NEED = { lesson: "lecture", quiz: "lecture", cards: "lecture", cheatsheet: "lecture", td: "td", tp: "tp" };
function piecesOf(c) { return Object.entries(NEED).filter(([, k]) => c[k]).length; }
function planSummary() {
  const p = S.plan;
  if (!p?.chapters.length) return "";
  const pieces = p.chapters.reduce((a, c) => a + piecesOf(c), 0) + (p.chapters.some((c) => c.examEligible) ? 1 : 0);
  return `${plural(p.chapters.length, "chapter")}, ${plural(pieces, "piece")}`;
}
function screenPlan() {
  const p = S.plan;
  if (!p) return `<h2>No plan yet</h2><p class="lead">Go to Files and sort. The agent files every document under a chapter and writes the plan you approve here.</p>`;
  const approved = p.status === "approved";
  const gaps = [...p.gaps];
  const own = new Map();
  for (const c of p.chapters) own.set(c.slug, gaps.filter((g) => g.toLowerCase().includes(c.slug.toLowerCase())));
  const loose = gaps.filter((g) => ![...own.values()].some((l) => l.includes(g)));
  const n = p.chapters.length;
  const rows = p.chapters.map((c, i) => {
    const has = [["lecture", c.lecture], ["TD", c.td], ["solution", c.solution], ["lab", c.tp], ["summary", c.summary]];
    const open = local.expanded[c.slug];
    const mine = own.get(c.slug) || [];
    return `<li class="ch item-in${local.dropAt === c.slug ? " dropat" : ""}${local.drag === c.slug ? " dragging" : ""}" data-k="c:${esc(c.slug)}" data-slug="${esc(c.slug)}">
      <span class="ix"${approved ? "" : ` draggable="true" data-dragix="${esc(c.slug)}" title="Drag to reorder" style="cursor:grab"`}>${i + 1}</span>
      <div>${approved ? `<strong style="font:600 1.125rem/1.5rem var(--font-read)">${esc(c.title || c.slug)}</strong>` : `<input type="text" class="ttl" data-rename="${esc(c.slug)}" data-ix="${i}" value="${esc(c.title || c.slug)}" aria-label="Title of chapter ${i + 1}">`}
        <div class="slug">${esc(c.slug)}</div>
        <div class="has">${has.filter(([, v]) => v).map(([l]) => `<span class="tag">${l}</span>`).join("")}${!c.lecture ? '<span class="tag miss">No lecture found</span>' : ""}
          <button class="btn link sm" data-expand="${esc(c.slug)}" aria-expanded="${open ? "true" : "false"}">${open ? "Hide pieces" : `Will write ${plural(piecesOf(c), "piece")}`}</button></div>
        ${open ? `<p class="muted" style="margin:.25rem 0 0">${Object.entries(NEED).filter(([, k]) => c[k]).map(([k]) => k).join(", ") || "Nothing yet. Add files for this chapter."}</p>` : ""}</div>
      <div class="tools">${approved ? "" : `<button class="btn sm" data-move="up" data-slug="${esc(c.slug)}"${i === 0 ? " disabled" : ""} aria-label="Move ${esc(c.title || c.slug)} up">Up</button><button class="btn sm" data-move="down" data-slug="${esc(c.slug)}"${i === n - 1 ? " disabled" : ""} aria-label="Move ${esc(c.title || c.slug)} down">Down</button>`}
        <button class="sw-tog" role="switch" aria-checked="${c.examEligible ? "true" : "false"}" data-exam="${esc(c.slug)}"${approved ? " disabled" : ""}><span class="trk"></span>Exam page</button>
        ${approved ? "" : `<button class="btn sm danger" data-drop="${esc(c.slug)}" aria-label="Drop ${esc(c.title || c.slug)}">Drop</button>`}</div>
      ${mine.length ? `<div class="gap">${mine.map((g) => `<div class="note warn"><strong>Check.</strong> ${esc(g)}</div>`).join("")}</div>` : ""}</li>`;
  }).join("");
  return `<h2>${approved ? "Plan approved" : "Check the plan"}</h2><p class="lead">${esc(p.title || "Untitled")} (${esc(p.lang || "?")}). ${approved ? "Reopen it to edit." : "Rename a chapter by typing in its title. Reorder with Up and Down, or drag the number. Nothing is written before you approve."}</p>
  ${p.chapters.length ? `<ol class="chap" id="chaplist">${rows}</ol>` : `<div class="note bad"><strong>The plan has no chapter rows.</strong> Go back to Files and sort again.</div>`}
  ${loose.length ? `<div class="note warn"><strong>Check before you approve.</strong><ul class="plain">${loose.map((g) => `<li>${esc(g)}</li>`).join("")}</ul></div>` : ""}`;
}

const CELLWORD = { waiting: "waiting", writing: "writing", done: "done", failed: "failed", skipped: "skipped", none: "" };
const cell = (st) => `<span class="cell ${st}"><i></i>${CELLWORD[st] ?? st}</span>`;
function lastLine() { return (S.job?.lines || []).filter((l) => l.trim()).slice(-1)[0] || ""; }
function screenBuild() {
  const pr = S.progress;
  const pct = pr.total ? Math.round((pr.done / pr.total) * 100) : 0;
  const active = S.busy && S.job?.active;
  const now = active ? S.job.label : S.buildRunning ? "Starting the next piece" : pr.total && pr.done === pr.total ? "Every piece is written" : S.paused ? "Paused" : pr.done ? "Stopped, ready to continue" : "Ready to write";
  const stat = `<span><b>${pr.done}</b> of ${pr.total} done</span>${S.buildRunning ? `<span>${mmss(S.elapsed)} so far</span>` : ""}${S.eta ? `<span>about ${mmss(S.eta)} ${S.buildRunning ? "left" : "to go"}</span>` : ""}${pr.failed ? `<span class="bad"><b>${pr.failed}</b> failed</span>` : ""}`;
  const grid = S.chapters.map((ch) => `<tr data-k="ch:${esc(ch.slug)}"><td>${esc(ch.title)}</td>${S.pieces.map((p) => `<td>${cell(ch.cells[p.key] ?? "waiting")}</td>`).join("")}</tr>`).join("");
  return `<h2>Writing your module</h2><p class="lead">The agent writes one piece at a time. You can close this tab: finished files are kept, and the next run continues.</p>
  <section class="focus" aria-label="Now"><p class="now">${esc(now)}</p><div class="stat">${stat}</div>
    <div class="bar" role="progressbar" aria-label="Pieces written" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pct}%"></div></div>
    ${active ? `<p class="last" title="Last line from the agent">${esc(lastLine().slice(0, 160) || "Waiting for the agent...")}</p>` : ""}</section>
  ${S.failed.map((f, i) => `<section class="fail" data-k="fail${i}"><h3>${esc(f.title)}: ${esc(f.what)} failed</h3><pre class="log">${esc(f.log.join("\n"))}</pre>
    <div class="row" style="margin-top:.75rem">${S.buildRunning ? "" : `<button class="btn sm" data-act="primary">${esc(S.primary || "Retry")}</button>`}<button class="btn sm" data-do="log">Full details</button></div></section>`).join("")}
  ${S.chapters.length ? `<div class="matrix"><table><thead><tr><th>Chapter</th>${S.pieces.map((p) => `<th>${esc(p.label)}</th>`).join("")}</tr></thead><tbody>${grid}${S.exam ? `<tr data-k="exam"><td>Exam page</td><td>${cell(S.exam)}</td>${"<td></td>".repeat(S.pieces.length - 1)}</tr>` : ""}</tbody></table></div>
    <div class="legend"><span>Each square is one piece.</span><span>dashed: waiting</span><span>slash: writing</span><span>filled: done</span><span>crossed: failed</span><span>barred: skipped</span></div>` : `<p class="muted">Chapters are created from the approved plan when you start.</p>`}`;
}

const SEV = { high: "High", medium: "Medium", low: "Low" };
function screenReview() {
  const items = S.review;
  const working = S.busy && S.job?.active;
  const jobBox = working ? `<section class="focus" aria-label="Now"><p class="now">${esc(S.job.label)}</p><p class="last">${esc(lastLine().slice(0, 160) || "Working...")}</p></section>` : "";
  if (items == null) return `<h2>Check the work</h2><p class="lead">The reviewer re-solves every answer key, compares exercises with your sources and reads every page. It only reports. It changes no content.</p>${jobBox}`;
  const groups = new Map();
  items.forEach((it, i) => { const k = it.chapter || "General"; if (!groups.has(k)) groups.set(k, []); groups.get(k).push([it, i]); });
  const list = [...groups].map(([ch, arr]) => `<section class="rgrp" data-k="rg:${esc(ch)}"><h3>${esc(ch)}</h3>${arr.map(([it, i]) => `<div class="item${local.fixing === i && working ? " fixing" : ""}" data-k="ri${i}"><span class="sev ${it.sev}">${SEV[it.sev] || esc(it.sev)}</span><div class="txt">${esc(it.text)}</div>
    <button class="btn sm" data-fix="${i}"${S.busy ? " disabled" : ""}>${local.fixing === i && working ? "Fixing" : "Fix this"}</button></div>`).join("")}</section>`).join("");
  return `<h2>${items.length ? `${plural(items.length, "problem")} to look at` : "No problems found"}</h2><p class="lead">${items.length ? "Fix one, or use the main button to send them all to the agent. The review runs once more after." : "The reviewer read every page and found nothing to fix."}</p>
  ${jobBox}${items.length ? list : `<div class="note ok"><strong>Correct.</strong> The review found nothing to fix.</div>`}`;
}

function chk(name, label) {
  const v = S.checks[name];
  const word = v == null ? "not run" : v === 0 ? "passed" : "failed";
  return `<dt>${label}</dt><dd class="${v === 0 ? "ok" : v == null ? "muted" : "bad"}">${word} <button class="btn link sm" data-check="${name}"${S.busy ? " disabled" : ""}>${v == null ? "Run" : "Run again"}</button></dd>`;
}
const CMDS = ["git add -A", 'git commit -m "Fill module"', "npm run build"];
function screenDone() {
  const pr = S.progress;
  const all = pr.total && pr.done === pr.total;
  const left = pr.failed + pr.skipped;
  return `<section class="sheet" aria-labelledby="dt"><h2 id="dt">${all ? "Your module is written" : "Your module is partly written"}</h2>
    <dl><dt>Chapters</dt><dd>${S.chapters.length}</dd><dt>Pieces</dt><dd>${pr.done} of ${pr.total}</dd>${left ? `<dt>Needs a retry</dt><dd class="warn">${left}</dd>` : ""}${S.review ? `<dt>Review</dt><dd>${S.review.length ? plural(S.review.length, "problem") + " in sources/REVIEW.md" : "no problems"}</dd>` : ""}${chk("validate", "Content check")}${chk("build", "Full build")}</dl>
    ${left ? `<p class="warn" style="font-weight:600">${plural(left, "piece")} failed or skipped. Go back to Build to retry.</p>` : ""}
    <div class="next"><button class="btn primary" data-act="site">${S.dev.active ? "Stop the preview" : "Open the site"}</button>${S.dev.active ? (S.dev.url ? `<a href="${esc(S.dev.url)}" target="_blank" rel="noopener">${esc(S.dev.url)}</a>` : '<span class="muted">Starting the preview.</span>') : '<span class="muted">Read every page once. That is the real check.</span>'}</div></section>
  <section class="cmds"><h3>When you are happy</h3>${CMDS.map((c) => `<div class="cmd"><code>${esc(c)}</code><button class="btn sm" data-copy="${esc(c)}" data-what="the command">Copy</button></div>`).join("")}<p class="muted">This tool never commits, pushes or deploys. That is your call.</p></section>`;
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
  if (S.step >= 1) out.push(b("Details", `data-do="log" aria-expanded="${local.drawer}"`));
  return out.join("");
}
function sumText() {
  if (!S) return "";
  if (S.step === 2 && S.plan?.status !== "approved") return planSummary();
  if (S.step === 3 && S.progress.total) return `${S.progress.left} to write`;
  return "";
}
function modalHtml() {
  if (local.help) {
    return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" data-k="help"><div class="box"><h3 id="mt">Keyboard</h3><table><tbody>
      <tr><td><span class="kbd">Enter</span></td><td>Do the main action of this step</td></tr>
      <tr><td><span class="kbd">Left</span> <span class="kbd">Right</span></td><td>Go to the previous or next step</td></tr>
      <tr><td><span class="kbd">d</span></td><td>Show or hide the agent details</td></tr>
      <tr><td><span class="kbd">Alt</span> + <span class="kbd">Up</span> <span class="kbd">Down</span></td><td>Move a chapter, while its title is focused</td></tr>
      <tr><td><span class="kbd">?</span></td><td>This help</td></tr><tr><td><span class="kbd">Esc</span></td><td>Close this, or the details</td></tr></tbody></table>
      <p class="muted" style="margin-top:.75rem">Arrow keys and Enter only act when no field is focused.</p><div class="row" style="margin-top:1rem"><button class="btn primary" data-do="help" autofocus>Close</button></div></div></div>`;
  }
  if (S.confirm) {
    const [title, ...rest] = S.confirm.text;
    return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" data-k="consent"><div class="box"><p id="mt"><strong>${esc(title)}</strong></p>${rest.map((l) => `<p>${esc(l)}</p>`).join("")}
      <div class="row" style="margin-top:1rem"><button class="btn primary" data-confirm="yes">Allow</button><button class="btn" data-confirm="no" autofocus>Cancel</button></div></div></div>`;
  }
  return "";
}

let navKey = "";
function render() {
  if (!S) return;
  document.title = (S.module ? S.module + ": " : "") + "Sílabo";
  $("mod").textContent = S.module;
  const c = $("conn");
  c.textContent = local.connected ? "Connected" : "Reconnecting";
  c.className = "conn" + (local.connected ? "" : " off");
  patch($("steps"), S.steps.map((n, i) => {
    const cur = i === S.step, done = S.stepsDone[i] && !cur;
    return `<li data-k="s${i}"><button ${cur ? 'aria-current="step"' : ""} class="${done ? "done" : ""}" data-go="${i}"><span class="n">${i + 1}</span><span class="t">${esc(n)}${done ? '<span class="sr"> (done)</span>' : ""}</span><span class="sum">${esc(stepSummary(i))}</span></button></li>`;
  }).join(""));
  const sl = $("slash");
  const curBtn = $("steps").querySelector('[aria-current="step"]');
  if (curBtn) { const r = curBtn.getBoundingClientRect(), w = $("stepwrap").getBoundingClientRect(); sl.style.transform = `translateY(${r.top - w.top + r.height / 2 - 6}px)`; }

  const msg = !local.connected ? "Lost the connection to the local server. Restart it in your terminal." : S.msg || (S.busy ? "Working..." : "");
  $("msg").textContent = msg;
  const sum = sumText();
  patch($("bar"), (S.step === 0 || S.step === 5 ? "" : S.primary ? `<button class="btn primary" data-act="primary">${esc(S.primary)}</button>` : "") + (sum ? `<span class="sumtxt">${esc(sum)}</span>` : "") + `<span class="grow"></span>` + secondary());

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
  $("dtitle").textContent = S.job ? `${S.job.label}${S.job.active ? "" : ` (exit ${S.job.code})`}` : "Agent details";

  patch($("toasts"), local.toasts.map((t) => `<div class="toast" data-k="t${t.id}"><span>${esc(t.text)}</span>${t.undo ? `<button data-undo="${t.id}">Undo</button>` : ""}<button data-dismiss="${t.id}" aria-label="Dismiss">Close</button></div>`).join(""));
  if (local.fixing != null && !S.busy) local.fixing = null;
}

// ------------------------------------------------------------------ events
async function moveBy(slug, d) {
  for (let i = 0; i < Math.abs(d); i++) await act("plan", { op: "move", slug, dir: d < 0 ? "up" : "down" });
}
function saveSetup() {
  const f = local.form;
  if (!f) return;
  if (Object.keys(formErrors(f)).length) { local.tried = true; render(); const bad = document.querySelector('#app [aria-invalid="true"]'); bad?.focus(); toast("Fix the highlighted field first."); return; }
  if (S.sample && local.reset.trim() !== "reset") { toast('Type "reset" in the yellow box to confirm deleting the sample module.'); $("f-reset")?.focus(); return; }
  act("setup", { form: f, confirmReset: S.sample ? true : undefined });
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  const d = el.dataset;
  if (d.act) act(d.act);
  else if (d.go != null) act("go", { step: Number(d.go) });
  else if (d.plan) act("plan", { op: d.plan });
  else if (d.move) act("plan", { op: "move", slug: d.slug, dir: d.move });
  else if (d.drop) { act("plan", { op: "drop", slug: d.drop }); toast("Dropped the chapter from the plan.", () => act("plan", { op: "undo" })); }
  else if (d.exam) act("plan", { op: "exam", slug: d.exam });
  else if (d.expand) { local.expanded[d.expand] = !local.expanded[d.expand]; render(); }
  else if (d.fix != null) { local.fixing = Number(d.fix); act("fix", { indices: [Number(d.fix)] }); }
  else if (d.check) act("check", { which: d.check });
  else if (d.confirm) act("confirm", { yes: d.confirm === "yes" });
  else if (d.copy) copy(d.copy, d.what || "it");
  else if (d.rmfile) { act("removefile", { file: d.rmfile }); toast(`Removed ${d.rmfile}.`, () => act("restorefile", { file: d.rmfile })); }
  else if (d.ud) { local.ups = local.ups.filter((u) => u.id !== Number(d.ud)); render(); }
  else if (d.undo) { const t = local.toasts.find((x) => x.id === Number(d.undo)); dismiss(Number(d.undo)); t?.undo?.(); }
  else if (d.dismiss) dismiss(Number(d.dismiss));
  else if (d.do === "pick-files") $("pickFiles").click();
  else if (d.do === "pick-dir") $("pickDir").click();
  else if (d.do === "log") { local.drawer = !local.drawer; render(); }
  else if (d.do === "help") { local.help = false; render(); }
  else if (d.do === "save-setup") saveSetup();
});
$("dclose").addEventListener("click", () => { local.drawer = false; render(); });
document.addEventListener("input", (e) => {
  const id = e.target.id;
  if (id === "f-reset") { local.reset = e.target.value; return; }
  if (!local.form) return;
  if (id === "f-title") local.form.title = e.target.value;
  else if (id === "f-lang") local.form.lang = e.target.value.trim();
  else if (id === "f-accent") local.form.accent = e.target.value.trim();
  else if (id === "f-model") local.form.model = e.target.value.trim();
  else return;
  render();
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.f && local.form) { local.form[t.dataset.f] = t.value; render(); }
  else if (t.id === "f-accent-pick" && local.form) { local.form.accent = t.value.toUpperCase(); render(); }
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
    else if (local.drawer) { local.drawer = false; render(); }
    return;
  }
  if (local.help || S?.confirm) {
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
  else if (e.key === "Enter" && S.primary && S.step > 0 && S.step < 5 && !t.closest("button, a")) act("primary");
});
