// Builds the README diagrams: node docs/src/build.mjs   (needs google-chrome)
// Writes docs/<name>.png at 2x. Edit the designs here, not the PNGs. Same tokens as the app (globals.css):
// Inter + Source Serif 4, accent #3d5af1, neutral surfaces, no gradients, no emoji.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..", "..");
const out = path.join(root, "docs");
const tmp = path.join(import.meta.dirname, ".html");
fs.mkdirSync(tmp, { recursive: true });
const font = (pkg, file) => pathToFileURL(path.join(root, "node_modules", "@fontsource-variable", pkg, "files", file)).href;

async function icon(name, size = 22, color = "currentColor", stroke = 1.9) {
  const dir = path.join(root, "node_modules", "lucide-react", "dist", "esm", "icons");
  let file = path.join(dir, `${name}.mjs`);
  let mod = await import(pathToFileURL(file).href);
  // Some icons are aliases that re-export another file.
  for (let i = 0; !mod.__iconData && i < 3; i++) {
    const target = fs.readFileSync(file, "utf8").match(/from '\.\/([^']+)'/)?.[1];
    if (!target) break;
    file = path.join(dir, target);
    mod = await import(pathToFileURL(file).href);
  }
  const body = mod.__iconData.node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([k]) => k !== "key").map(([k, v]) => `${k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}="${v}"`).join(" ")}/>`).join("");
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const css = `
@font-face{font-family:Inter;src:url(${font("inter", "inter-latin-wght-normal.woff2")});font-weight:100 900}
@font-face{font-family:"Source Serif 4";src:url(${font("source-serif-4", "source-serif-4-latin-wght-normal.woff2")});font-weight:200 900}
@font-face{font-family:"JetBrains Mono";src:url(${font("jetbrains-mono", "jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
:root{--bg:#fff;--fg:#1a1c21;--muted:#646b78;--prose:#363b45;--border:#e7e9ee;--soft:#f2f3f6;--accent:#3d5af1;--asoft:#eef1fe;--aborder:#dde3fb;--dark:#0f1319;--dfg:#e7eaef;--dmuted:#9ba4b2;--dborder:#252c37;--dacc:#8696ff}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:transparent;font-family:Inter,system-ui,sans-serif;color:var(--fg);-webkit-font-smoothing:antialiased}
.card{width:1600px;background:var(--bg);border:1px solid var(--border);border-radius:28px;padding:72px 76px 64px;position:relative;overflow:hidden}
h1{text-wrap:balance;font-family:"Source Serif 4",serif;font-weight:700;font-size:62px;line-height:1.06;letter-spacing:-.015em;max-width:900px}
.lede{font-size:21px;line-height:1.55;color:var(--muted);max-width:430px}
.head{display:flex;justify-content:space-between;align-items:flex-start;gap:60px;margin-bottom:56px}
.mono{font-family:"JetBrains Mono",monospace}
.num{width:44px;height:44px;border-radius:50%;background:var(--accent);color:#fff;font-weight:600;font-size:20px;display:flex;align-items:center;justify-content:center;flex:none}
.step-h{display:flex;align-items:center;gap:14px;font-size:21px;font-weight:600;margin-bottom:18px}
.step-h .line{flex:1;height:2px;background:var(--aborder)}
.panel{border:1px solid var(--border);border-radius:16px;background:#fff;overflow:hidden}
.term{background:var(--dark);border-radius:16px;color:var(--dfg);font-family:"JetBrains Mono",monospace;font-size:14.5px;line-height:1.75;padding:20px 22px}
.term .d{color:var(--dmuted)}.term .a{color:var(--dacc)}.term .ok{color:#7ad9a1}
.cap{font-size:17px;line-height:1.5;color:var(--prose);margin-top:16px}
.cap code,.t code{font-family:"JetBrains Mono",monospace;font-size:14.5px;color:var(--muted)}
.rule{height:1px;background:var(--border);margin:48px 0 40px}
.feats{display:grid;grid-template-columns:repeat(4,1fr);gap:36px}
.feat{display:flex;gap:16px;align-items:flex-start}
.ico{width:52px;height:52px;border-radius:14px;background:var(--asoft);color:var(--accent);display:flex;align-items:center;justify-content:center;flex:none}
.feat b{display:block;font-size:20px;font-weight:600;margin-bottom:4px}
.feat span{font-size:16.5px;line-height:1.5;color:var(--muted)}
.chip{display:inline-block;font-size:13.5px;font-weight:600;padding:4px 11px;border-radius:999px;background:var(--soft);color:var(--prose);white-space:nowrap}
.chip.a{background:var(--asoft);color:var(--accent)}.chip.dk{background:var(--fg);color:#fff}
.tag{font-size:13px;font-weight:600;color:var(--muted);letter-spacing:.01em}
`;

const page = (body, extra = "") => `<!doctype html><html><head><meta charset="utf-8"><style>${css}${extra}</style></head><body><div class="card">${body}</div></body></html>`;
const feats = async (items) =>
  `<div class="rule"></div><div class="feats">${(await Promise.all(items.map(async ([ic, t, d]) => `<div class="feat"><div class="ico">${await icon(ic, 24)}</div><div><b>${t}</b><span>${d}</span></div></div>`))).join("")}</div>`;

const designs = {};

/* 1. Quick start */
designs["quick-start"] = { h: 1800, html: async () => page(`
<div class="head"><h1>From a pile of course files to a study site.</h1><p class="lede">Five steps, and only two of them need you: dropping the files and approving the plan.</p></div>
<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:26px">
  <div><div class="step-h"><div class="num">1</div>Copy</div>
    <div class="term"><span class="d">$</span> git clone &lt;your copy&gt;<br><span class="d">$</span> npm install<br><br><span class="d"># one copy = one module</span></div>
    <p class="cap">Use the template on GitHub. Each module gets its own repo.</p></div>
  <div><div class="step-h"><div class="num">2</div>Set up</div>
    <div class="term"><span class="d">$</span> npm run init<br><span class="a">?</span> Module title<br><span class="a">?</span> Language<br><span class="a">?</span> Accent colour<br><span class="ok">&#10003;</span> settings written</div>
    <p class="cap">Clears the sample and writes one settings file.</p></div>
  <div><div class="step-h"><div class="num">3</div>Drop files</div>
    <div class="term">sources/<br>&nbsp;&nbsp;inbox/<br>&nbsp;&nbsp;&nbsp;&nbsp;<span class="a">slides.pdf</span><br>&nbsp;&nbsp;&nbsp;&nbsp;<span class="a">exercises.pdf</span><br>&nbsp;&nbsp;&nbsp;&nbsp;<span class="a">lab.ipynb</span><br>&nbsp;&nbsp;&nbsp;&nbsp;<span class="a">old-exam.jpg</span></div>
    <p class="cap">Any names, any order, scans included.</p></div>
  <div><div class="step-h"><div class="num">4</div>Fill</div>
    <div class="term"><span class="a">/fill-module</span><br><span class="ok">&#10003;</span> sort the files<br><span class="ok">&#10003;</span> plan, you approve<br><span class="ok">&#10003;</span> every chapter<br><span class="ok">&#10003;</span> exam page<br><span class="ok">&#10003;</span> review</div>
    <p class="cap">In Claude Code. Stops at the plan and waits for you.</p></div>
  <div><div class="step-h"><div class="num">5</div>Read</div>
    <div class="term"><span class="d">$</span> npm run dev<br><span class="d">$</span> npm run build<br><br><span class="d">out/</span> <span class="ok">static site</span></div>
    <p class="cap">Read every page once, then host the folder anywhere.</p></div>
</div>
${await feats([
  ["settings-2", "One settings file", "Language, widget policy and lab format live in one place."],
  ["rotate-ccw", "Resumable", "A stopped run picks up where it left off."],
  ["shield-check", "Never deploys", "No commit, push or deploy without you."],
  ["badge-check", "Checked on every build", "A wrong answer key stops the build, with the file named."],
])}`) };

/* 2. Pipeline */
designs["fill-pipeline"] = { h: 1800, html: async () => {
  const stage = async (n, who, ic, title, body, cls = "") => `<div class="stage ${cls}"><div class="sh"><span class="chip ${who === "You" ? "dk" : "a"}">${who}</span><div class="si">${await icon(ic, 26)}</div></div><h3>${title}</h3><p>${body}</p></div>`;
  const arrow = await icon("arrow-right", 30, "#9aa3d9");
  return page(`
<div class="head"><h1><span class="mono" style="font-size:54px;font-weight:600;color:var(--accent)">/fill-module</span><br>one command, five stages.</h1><p class="lede">Agents do the reading and writing. You keep the two decisions that matter.</p></div>
<div class="flow">
  ${await stage(1, "You", "inbox", "Drop the files", "Slides, exercise sheets, solutions, labs, past exams and scans go in <code>sources/inbox/</code>.")}
  <div class="ar">${arrow}</div>
  ${await stage(2, "Intake agent", "folder-input", "Sort and plan", "Reads each file, files it under its chapter, and writes <code>MANIFEST.md</code> and <code>PLAN.md</code>.")}
  <div class="ar">${arrow}</div>
  ${await stage(3, "You", "clipboard-check", "Approve the plan", "Fix titles or chapters in <code>PLAN.md</code>, then set <code>Status: approved</code>.", "gate")}
  <div class="ar">${arrow}</div>
  ${await stage(4, "Module builder", "hammer", "Fill every chapter", "Lesson, quiz, cards, TD, TP and cheatsheet per chapter, then the exam page.")}
  <div class="ar">${arrow}</div>
  ${await stage(5, "Reviewer", "search-check", "Check the result", "Re-solves answer keys, compares with the sources, opens every page. Writes <code>REVIEW.md</code>.")}
</div>
<div class="two">
  <div class="panel pad"><div class="ph">${await icon("list-checks", 22, "var(--accent)")}<b>See progress any time</b><code class="mono">npm run status</code></div>
    <div class="grid">
      <span></span><span class="gl">lesson</span><span class="gl">quiz</span><span class="gl">cards</span><span class="gl">TD</span><span class="gl">TP</span><span class="gl">sheet</span>
      ${["chapter 1", "chapter 2", "chapter 3", "chapter 4"].map((c, i) => `<span class="gc">${c}</span>${[1, 1, 1, 1, 1, 1].map((_, j) => `<i class="${(i < 2 || (i === 2 && j < 4)) ? "on" : ""}"></i>`).join("")}`).join("")}
    </div>
    <p class="note">A filled cell means real content. Empty cells are what the next run will do.</p></div>
  <div class="panel pad"><div class="ph">${await icon("shield-check", 22, "var(--accent)")}<b>Safe by design</b></div>
    <ul>
      <li>Never commits, pushes or deploys.</li>
      <li>Skips files that already have content, so a re-run resumes.</li>
      <li>Stops a chapter when validation fails and fixes it first.</li>
      <li>Moves source files, never deletes or overwrites them.</li>
      <li>Big modules can fill chapters side by side (<code>parallel</code>).</li>
    </ul></div>
</div>`, `
.flow{display:grid;grid-template-columns:1fr 34px 1fr 34px 1fr 34px 1fr 34px 1fr;align-items:stretch;margin-bottom:44px}
.ar{display:flex;align-items:center;justify-content:center}
.stage{border:1px solid var(--border);border-radius:18px;padding:22px 20px 24px;background:#fff}
.stage.gate{background:var(--asoft);border-color:var(--aborder)}
.sh{display:flex;justify-content:space-between;align-items:center;margin-bottom:22px}
.si{width:46px;height:46px;border-radius:12px;background:var(--asoft);color:var(--accent);display:flex;align-items:center;justify-content:center}
.gate .si{background:#fff}
.stage h3{font-size:21px;font-weight:600;margin-bottom:8px}
.stage p{font-size:16.5px;line-height:1.5;color:var(--prose)}
.stage code{font-family:"JetBrains Mono",monospace;font-size:13.5px;color:var(--accent)}
.two{display:grid;grid-template-columns:1.1fr 1fr;gap:26px}
.pad{padding:26px 28px}
.ph{display:flex;align-items:center;gap:12px;margin-bottom:20px}.ph b{font-size:20px;font-weight:600}.ph code{margin-left:auto;font-size:14px;color:var(--muted);background:var(--soft);padding:4px 10px;border-radius:8px}
.grid{display:grid;grid-template-columns:110px repeat(6,1fr);gap:8px 10px;align-items:center}
.gl{font-size:13px;color:var(--muted);text-align:center;font-weight:600}.gc{font-size:15px;color:var(--prose)}
.grid i{height:18px;border-radius:6px;background:var(--soft);display:block}.grid i.on{background:var(--accent)}
.note{font-size:15.5px;color:var(--muted);margin-top:18px}
ul{list-style:none;display:grid;gap:11px}li{font-size:17px;line-height:1.45;color:var(--prose);padding-left:20px;position:relative}li:before{content:"";position:absolute;left:0;top:.55em;width:7px;height:7px;border-radius:50%;background:var(--accent)}
li code{font-family:"JetBrains Mono",monospace;font-size:14px;color:var(--muted)}
`);
} };

/* 3. Chapter files */
designs["chapter-files"] = { h: 1800, html: async () => {
  const row = async (file, ic, page, desc, fmt) => `<div class="r"><div class="f mono">${file}</div><div class="ln"></div><div class="pg"><div class="pi">${await icon(ic, 22)}</div><div><b>${page}</b><span>${desc}</span></div></div><span class="chip ${fmt.startsWith("JSON") ? "dk" : ""}">${fmt}</span></div>`;
  return page(`
<div class="head"><h1>Every chapter is a few plain files.</h1><p class="lede">You write text. The app builds the pages, the navigation and the progress tracking.</p></div>
<div class="sec">Per chapter <span class="mono">content/chapters/&lt;slug&gt;/</span></div>
<div class="rows">
${await row("lesson.mdx", "book-open", "Lesson", "Objectives, TL;DR, math, figures and widgets. Headings feed the table of contents.", "MDX")}
${await row("quiz.json", "circle-help", "Quiz", "Choices with one answer key, and an explanation shown after answering.", "JSON, strict")}
${await row("cards.json", "layers", "Flashcards", "Mixed across chapters in one deck, with your own progress and cards.", "JSON, strict")}
${await row("td.mdx", "pencil-ruler", "Exercises (TD)", "Statement, hints, numbered solution steps and a final answer.", "MDX frontmatter")}
${await row("tp.mdx", "flask-conical", "Lab (TP)", "Same format as a TD, with runnable code cells.", "MDX frontmatter")}
${await row("cheatsheet.mdx", "sticky-note", "Cheatsheet", "Formula cards, definitions and warning notes. Prints cleanly.", "MDX")}
</div>
<div class="sec" style="margin-top:34px">Per module</div>
<div class="rows">
${await row("module.config.ts", "list-ordered", "Sidebar and order", "Title, accent colour, language and the chapter order.", "TypeScript")}
${await row("exam.mdx", "graduation-cap", "Exam page", "Past exercises, plus the TD and TP of chapters marked as exam material.", "MDX frontmatter")}
${await row("public/content/", "image", "Images and data", "Figures and downloadable files, linked from any page.", "Files")}
</div>
<div class="err mono"><div class="et">${await icon("octagon-x", 20, "#ff8a8a")}<span>npm run validate</span></div>
<span class="d">[content]</span> Invalid content in content/chapters/&lt;slug&gt;/quiz.json<br><span class="d">&nbsp;&nbsp;-</span> questions[0].answerIndex: out of range (question has 4 choices, valid: 0-3)</div>
<p class="foot">Mistakes stop the build and name the file and the field, so a broken page never ships.</p>`, `
.sec{font-size:19px;font-weight:600;margin-bottom:14px;display:flex;gap:12px;align-items:baseline}.sec span{font-size:15px;color:var(--muted);font-weight:400}
.rows{display:grid;gap:10px}
.r{display:grid;grid-template-columns:260px 70px 1fr 160px;align-items:center;border:1px solid var(--border);border-radius:14px;padding:14px 20px}
.f{font-size:17px;font-weight:500;color:var(--accent);background:var(--asoft);padding:7px 12px;border-radius:9px;justify-self:start}
.ln{height:2px;background:var(--aborder);margin:0 14px;position:relative}.ln:after{content:"";position:absolute;right:-1px;top:-4px;border:5px solid transparent;border-left:8px solid var(--aborder);border-right:0}
.pg{display:flex;gap:14px;align-items:center}.pi{width:44px;height:44px;border-radius:12px;background:var(--soft);display:flex;align-items:center;justify-content:center;color:var(--fg);flex:none}
.pg b{display:block;font-size:19px;font-weight:600}.pg span{font-size:15.5px;color:var(--muted);line-height:1.4;display:block}
.r .chip{justify-self:end}
.err{background:var(--dark);color:var(--dfg);border-radius:16px;padding:22px 26px;margin-top:34px;font-size:14.5px;line-height:1.8}
.err .d{color:var(--dmuted)}.et{display:flex;gap:10px;align-items:center;color:#ff8a8a;margin-bottom:8px;font-weight:600}
.foot{font-size:17px;color:var(--prose);margin-top:16px}
`);
} };

/* 4. Architecture */
designs["architecture"] = { h: 1800, html: async () => {
  const zone = async (ic, name, paths, who, keep, cls) => `<div class="z ${cls}"><div class="zi">${await icon(ic, 24)}</div><div class="zb"><div class="zt"><b>${name}</b><span class="chip ${cls === "lock" ? "dk" : cls === "own" ? "a" : ""}">${who}</span></div><div class="mono zp">${paths}</div><div class="zk">${keep}</div></div></div>`;
  const node = async (ic, t, d, cls = "") => `<div class="n ${cls}"><div class="ni">${await icon(ic, 24)}</div><div><b>${t}</b><span>${d}</span></div></div>`;
  const down = `<div class="dn">${await icon("arrow-down", 26, "#9aa3d9")}</div>`;
  return page(`
<div class="head"><h1>Content in,<br>static site out.</h1><p class="lede">The engine never changes between modules. Everything a module owns sits in two folders.</p></div>
<div class="cols">
  <div>
    <div class="ct">Where things live</div>
    ${await zone("file-text", "Content", "content/  public/content/", "You write", "Lessons, quizzes, cards, exercises, images. Never touched by updates.", "own")}
    ${await zone("puzzle", "Extension zone", "components/interactive/*  registry.ts", "You write", "Your own widgets, one per file, registered by name.", "own")}
    ${await zone("package", "Template-owned", "builtin.ts  lib/  MathBlock  CodePlayground  StepReveal", "Template", "Built-in widgets and the helpers to build new ones.", "")}
    ${await zone("lock", "Engine", "engine/  app/  scripts/  root config", "Locked", "Loader, schemas, MDX pipeline, screens, styles. Refreshed by update-engine.", "lock")}
    ${await zone("bot", "AI helpers", ".claude/  sources/", "Clone-owned", "Skills, agents, commands, settings and your course files.", "")}
  </div>
  <div>
    <div class="ct">What happens on build</div>
    ${await node("files", "Your files", "MDX, JSON and images in content/", "")}
    ${down}
    ${await node("shield-check", "Validate", "Zod schemas for every file, then every MDX string is compiled. Any error stops the build.", "acc")}
    ${down}
    <div class="n eng"><div class="ni">${await icon("cog", 24)}</div><div><b>Engine renders</b><span>Next.js static export with an MDX pipeline, KaTeX math, the widget registry and the screens.</span>
      <div class="mini"><i>content/loader + schema</i><i>mdx/</i><i>screens/</i><i>components/</i><i>styles/</i></div></div></div>
    ${down}
    ${await node("folder-output", "out/", "Plain HTML, CSS and JS. No server, no backend.", "")}
    ${down}
    <div class="two">
      ${await node("globe", "Any static host", "Upload the folder, or open it offline.", "")}
      ${await node("hard-drive", "Browser storage", "Progress, marks, cards and theme stay on the device.", "")}
    </div>
  </div>
</div>
<div class="stack">${["Next.js 16", "React 19", "Tailwind 4", "MDX", "KaTeX", "Zod", "TypeScript"].map((t) => `<span class="chip">${t}</span>`).join("")}</div>`, `
.cols{display:grid;grid-template-columns:1fr 1fr;gap:60px}
.ct{font-size:19px;font-weight:600;margin-bottom:18px}
.z{display:flex;gap:16px;border:1px solid var(--border);border-radius:16px;padding:18px 20px;margin-bottom:12px}
.z.own{background:var(--asoft);border-color:var(--aborder)}.z.lock{border-color:#c9cdd6}
.zi{width:48px;height:48px;border-radius:12px;background:var(--soft);display:flex;align-items:center;justify-content:center;flex:none}.own .zi{background:#fff;color:var(--accent)}
.zb{flex:1;min-width:0}.zt{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.zt b{font-size:20px;font-weight:600}
.zp{font-size:13.5px;color:var(--muted);margin-bottom:6px;overflow-wrap:anywhere}.zk{font-size:16px;color:var(--prose);line-height:1.45}
.n{display:flex;gap:16px;align-items:flex-start;border:1px solid var(--border);border-radius:16px;padding:18px 20px;flex:1}
.n.acc{background:var(--asoft);border-color:var(--aborder)}.n.eng{border-color:#c9cdd6;border-width:2px}
.ni{width:48px;height:48px;border-radius:12px;background:var(--soft);display:flex;align-items:center;justify-content:center;flex:none}.acc .ni{background:#fff;color:var(--accent)}
.n b{display:block;font-size:20px;font-weight:600;margin-bottom:4px}.n span{font-size:16px;line-height:1.45;color:var(--prose);display:block}
.mini{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.mini i{font-style:normal;font-family:"JetBrains Mono",monospace;font-size:12.5px;background:var(--soft);padding:4px 9px;border-radius:7px;color:var(--muted)}
.dn{display:flex;justify-content:center;padding:6px 0}
.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.two .n{flex-direction:column;gap:12px}
.stack{display:flex;gap:10px;justify-content:center;margin-top:40px;padding-top:30px;border-top:1px solid var(--border)}
`);
} };

/* 5. Updates */
designs["updates"] = { h: 1800, html: async () => {
  const item = async (ic, t) => `<li><span>${await icon(ic, 18, "var(--accent)")}</span>${t}</li>`;
  const clone = async (name) => `<div class="cl"><div class="ch"><b>${name}</b><span class="chip">own repo</span></div>
    <div class="cc"><span class="chip a">content</span><span class="chip a">widgets</span><span class="chip a">settings</span><span class="chip a">sources</span></div></div>`;
  return page(`
<div class="head"><h1>One template,<br>many modules.</h1><p class="lede">Improve the engine once. Every module pulls the update with one command and keeps its own content.</p></div>
<div class="map">
  <div class="tpl"><div class="th">${await icon("layout-template", 26, "var(--accent)")}<b>Template repo</b></div>
    <ul>
      ${await item("cog", "Engine, app routes, scripts")}
      ${await item("package", "Built-in widgets and helpers")}
      ${await item("file-cog", "Config files and rulebook")}
      ${await item("bot", "Skills, agents, commands")}
      ${await item("flask-conical", "A small sample module")}
    </ul></div>
  <div class="mid">
    <div class="cmd"><code class="mono">npm run update-engine</code><span>engine, app, scripts, config</span></div>
    <div class="arr">${await icon("move-right", 44, "#9aa3d9", 1.6)}</div>
    <div class="cmd"><code class="mono">npm run update-helpers</code><span>skills, agents, commands</span></div>
    <div class="arr">${await icon("move-right", 44, "#9aa3d9", 1.6)}</div>
  </div>
  <div class="cls">${await clone("Module A")}${await clone("Module B")}${await clone("Module C")}</div>
</div>
<div class="two">
  <div class="panel pad"><div class="ph">${await icon("refresh-cw", 22, "var(--accent)")}<b>Replaced by an update</b></div>
    <ul><li>The engine, routes and build scripts.</li><li>The built-in widgets and widget helpers.</li><li>The rulebook, README and root config.</li><li>The AI skills, agents and commands (helpers only).</li></ul></div>
  <div class="panel pad keep"><div class="ph">${await icon("shield-check", 22, "var(--accent)")}<b>Never touched</b></div>
    <ul><li>Everything in <code>content/</code> and <code>public/content/</code>.</li><li>Your widgets and <code>registry.ts</code>.</li><li>Your settings file and the files in <code>sources/</code>.</li><li>Skills and agents that exist only in your copy.</li></ul></div>
</div>
<p class="foot">Both commands need a clean git tree. The update arrives as one staged diff: review it, commit it, or undo it with <code class="mono">git reset --hard HEAD</code>.</p>`, `
.map{display:grid;grid-template-columns:400px 1fr 400px;gap:0;align-items:center;margin-bottom:44px}
.tpl{border:2px solid var(--accent);border-radius:20px;padding:28px;background:var(--asoft)}
.th{display:flex;gap:12px;align-items:center;margin-bottom:20px}.th b{font-size:24px;font-weight:600}
.tpl ul,.panel ul{list-style:none;display:grid;gap:12px}
.tpl li{display:flex;gap:12px;align-items:center;font-size:18px;color:var(--prose);padding:0}.tpl li:before{display:none}
.mid{display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 24px}
.cmd{text-align:center}.cmd code{display:block;font-size:17px;font-weight:600;background:var(--dark);color:var(--dacc);padding:9px 16px;border-radius:10px;margin-bottom:8px}.cmd span{font-size:15.5px;color:var(--muted)}
.cls{display:grid;gap:14px}.cl{border:1px solid var(--border);border-radius:16px;padding:16px 20px;background:#fff}
.ch{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.ch b{font-size:19px;font-weight:600}
.cc{display:flex;gap:8px;flex-wrap:wrap}
.two{display:grid;grid-template-columns:1fr 1fr;gap:26px}.pad{padding:26px 28px}
.ph{display:flex;align-items:center;gap:12px;margin-bottom:18px}.ph b{font-size:20px;font-weight:600}
.panel li{font-size:17px;line-height:1.45;color:var(--prose);padding-left:20px;position:relative}.panel li:before{content:"";position:absolute;left:0;top:.55em;width:7px;height:7px;border-radius:50%;background:var(--accent)}
.keep{background:var(--asoft);border-color:var(--aborder)}
.panel code{font-family:"JetBrains Mono",monospace;font-size:14px;color:var(--muted)}
.foot{font-size:17px;color:var(--prose);margin-top:26px}
`);
} };

/* 6. Architecture, second version: the build as a left-to-right flow, the zones underneath */
designs["architecture-v2"] = { h: 1800, html: async () => {
  const step = async (n, ic, t, d, cls = "") => `<div class="s ${cls}"><div class="st"><span class="sn">${n}</span>${await icon(ic, 26)}</div><b>${t}</b><p>${d}</p></div>`;
  const zone = async (ic, name, paths, who, text, cls = "") => `<div class="z ${cls}"><div class="zi">${await icon(ic, 24)}</div><span class="chip ${cls === "lock" ? "dk" : cls === "own" ? "a" : ""}">${who}</span><b>${name}</b><div class="mono zp">${paths}</div><p>${text}</p></div>`;
  const ar = `<div class="ar">${await icon("arrow-right", 28, "#9aa3d9")}</div>`;
  return page(`
<div class="head"><h1>Content in,<br>static site out.</h1><p class="lede">The engine never changes between modules. Everything a module owns sits in two folders.</p></div>
<div class="ct">What happens on build</div>
<div class="flow">
  ${await step(1, "files", "Your files", "MDX, JSON and images in <code>content/</code>.")}${ar}
  ${await step(2, "shield-check", "Validate", "Zod schemas for every file, then every MDX string is compiled. Any error stops the build.", "acc")}${ar}
  ${await step(3, "cog", "Engine renders", "Next.js static export with an MDX pipeline, KaTeX math, the widget registry and the screens.", "eng")}${ar}
  ${await step(4, "folder-output", "out/", "Plain HTML, CSS and JS. No server, no backend.")}${ar}
  ${await step(5, "globe", "Any static host", "Upload the folder, or open it offline. Progress, marks, cards and theme stay in the browser.")}
</div>
<div class="ct" style="margin-top:56px">Where things live</div>
<div class="zones">
  ${await zone("file-text", "Content", "content/<br>public/content/", "You write", "Lessons, quizzes, cards, exercises, images. Never touched by updates.", "own")}
  ${await zone("puzzle", "Extension zone", "components/interactive/*<br>registry.ts", "You write", "Your own widgets, one per file, registered by name.", "own")}
  ${await zone("package", "Template-owned", "components/interactive/<br>builtin.ts  lib/", "Template", "MathBlock, CodePlayground, StepReveal and the helpers to build new ones.")}
  ${await zone("lock", "Engine", "engine/  app/<br>scripts/  root config", "Locked", "Loader, schemas, MDX pipeline, screens, components, styles. Refreshed by <span style=\"white-space:nowrap\">update-engine</span>.", "lock")}
  ${await zone("bot", "AI helpers", ".claude/<br>sources/", "Clone-owned", "Skills, agents, commands, settings and your course files.")}
</div>
<div class="stack">${["Next.js 16", "React 19", "Tailwind 4", "MDX", "KaTeX", "Zod", "TypeScript"].map((t) => `<span class="chip">${t}</span>`).join("")}</div>`, `
.ct{font-size:19px;font-weight:600;margin-bottom:18px}
.flow{display:grid;grid-template-columns:1fr 34px 1fr 34px 1fr 34px 1fr 34px 1fr}
.ar{display:flex;align-items:center;justify-content:center}
.s{border:1px solid var(--border);border-radius:18px;padding:22px 20px 24px}
.s.acc{background:var(--asoft);border-color:var(--aborder)}
.s.eng{background:var(--dark);border-color:var(--dark);color:var(--dfg)}
.st{display:flex;justify-content:space-between;align-items:center;margin-bottom:26px;color:var(--accent)}.eng .st{color:var(--dacc)}
.sn{font-family:"Source Serif 4",serif;font-weight:700;font-size:38px;line-height:1;color:var(--fg)}.eng .sn{color:var(--dfg)}
.s b{display:block;font-size:21px;font-weight:600;margin-bottom:8px}.s p{font-size:16px;line-height:1.5;color:var(--prose)}.eng p{color:var(--dmuted)}
.s code{font-family:"JetBrains Mono",monospace;font-size:13.5px;color:var(--accent)}
.zones{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}
.z{border:1px solid var(--border);border-radius:18px;padding:22px 20px;display:flex;flex-direction:column;align-items:flex-start}
.z.own{background:var(--asoft);border-color:var(--aborder)}.z.lock{border-color:#c9cdd6;border-width:2px;padding:21px 19px}
.zi{width:48px;height:48px;border-radius:12px;background:var(--soft);display:flex;align-items:center;justify-content:center;margin-bottom:18px}.own .zi{background:#fff;color:var(--accent)}
.own .chip{background:#fff}
.z b{font-size:20px;font-weight:600;margin:14px 0 8px}
.zp{font-size:12.5px;color:var(--muted);line-height:1.7;margin-bottom:10px;overflow-wrap:anywhere}.z p{font-size:15.5px;line-height:1.5;color:var(--prose)}
.stack{display:flex;gap:10px;justify-content:center;margin-top:40px;padding-top:30px;border-top:1px solid var(--border)}
`);
} };

const only = process.argv.slice(2);
for (const [name, d] of Object.entries(designs)) {
  if (only.length && !only.includes(name)) continue;
  const file = path.join(tmp, `${name}.html`);
  fs.writeFileSync(file, await d.html());
  const png = path.join(out, `${name}.png`);
  execFileSync("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000", "--force-device-scale-factor=2", `--window-size=1600,${d.h}`, "--virtual-time-budget=4000", `--screenshot=${png}`, pathToFileURL(file).href], { stdio: "pipe" });
  // The window is taller than the card: crop to the card (alpha bounding box).
  execFileSync("python3", ["-c", "import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGBA');i.crop(i.getchannel('A').getbbox()).save(sys.argv[1],optimize=True)", png]);
  console.log(`✔ docs/${name}.png`);
}
