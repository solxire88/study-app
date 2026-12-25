# Sílabo

<p align="center">
  <img src="docs/banner.png" alt="Your course, turned into a study site. Five steps per chapter: read the lesson, check with a quiz, work the exercises, revise the formulas, sit the exam. Plus interactive widgets, light, dark and phone layouts, static offline output, and a rulebook for AI conversion of slides and PDFs.">
</p>

[![Next.js 16](https://img.shields.io/badge/Next.js-16-1a1c21)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3d5af1)](https://www.typescriptlang.org)
[![Static export](https://img.shields.io/badge/output-static%20HTML-3d5af1)](#deploy-to-vercel-later-reference-only)
[![Offline](https://img.shields.io/badge/works-offline-3d5af1)](#interactive-widgets)

**[Use Sílabo as a template](https://github.com/solxire88/silabo/generate)** to start a study site for your
next module.

Turn any university module into a clean, offline study site: lessons with live math, quizzes with
instant feedback, exercise sheets with step-by-step solutions, flashcards, cheatsheets and an exam page.
You write plain MDX and JSON files, or let the included AI agents write them from your slides and PDFs.
The app does the rest.

Each copy of this repo holds **one module**. It ships with a small sample module so you can see everything
working before you add your own.

- **Any subject.** Maths, networking, law, biology: if it fits in text, tables, formulas and exercises,
  it fits here. Content can be in any language (`lang: "fr"`, `"en"`, `"pt-BR"`...).
- **Static and private.** No backend, no account, no tracking. Progress stays in your browser.
  The build is a folder of static files that any web server can host.
- **Fast to fill.** Drop your course files in one folder, run one command, approve a plan. A validator
  names the file and field of every mistake.

## Contents

- [What learners get](#what-learners-get)
- [Quick start](#quick-start)
- [Fill it with AI: `/fill-module`](#fill-it-with-ai-fill-module)
- [Fill it by hand](#fill-it-by-hand)
- [Architecture](#architecture)
- [What a chapter is made of](#what-a-chapter-is-made-of)
- [Keeping modules up to date](#keeping-modules-up-to-date)
- [Interactive widgets](#interactive-widgets)
- [How to study with it](#how-to-study-with-it)
- [Commands](#commands)
- [Deploy to Vercel later (reference only)](#deploy-to-vercel-later-reference-only)

## What learners get

| Page | What it does |
| --- | --- |
| Lesson | Text with live math, figures, widgets, a table of contents and a "mark as done" button. |
| Quiz | One question at a time, instant feedback and an explanation on every answer. |
| Cards | One flashcard deck across chapters, with missed-card rounds, your own cards and a backup file. |
| TD and TP | Exercises with hints revealed one at a time and a step-by-step solution. Solutions can hold live widgets. |
| Cheatsheet | Formula cards, definitions and warning notes per chapter, plus an "All formulas" page. Prints cleanly. |
| Exam | Past exam exercises and the exercises of the chapters you mark as exam material. |

Light and dark themes, a phone layout, a sidebar you can hide, click-to-enlarge images and keyboard shortcuts
(see [How to study with it](#how-to-study-with-it)). Everything works offline; progress stays on the device.

## Quick start

<p align="center">
  <img src="docs/quick-start.png" alt="Five steps from course files to a study site: copy the template, run npm run init, drop the files in sources/inbox, run /fill-module in Claude Code, then read the site with npm run dev and build it with npm run build.">
</p>

Requires Node.js 20.9 or newer. To look at the sample module first:

```bash
npm install
npm run dev        # http://localhost:3000
```

To check the production build locally:

```bash
npm run build      # validates /content, then writes a static site to /out
npm run preview    # serves /out locally
```

## Fill it with AI: `/fill-module`

<p align="center">
  <img src="docs/fill-pipeline.png" alt="The /fill-module pipeline: you drop the files, the intake agent sorts them and writes a plan, you approve the plan, the module builder fills every chapter, the reviewer checks the result.">
</p>

After `npm run init`, drop every course file (slides, exercise sheets, solutions, lab notebooks, past exams,
scans) into `sources/inbox/`. Names and folders do not matter. In Claude Code, run:

```text
/fill-module
```

1. **Sort and plan.** The intake agent reads each file, files it under its chapter in `sources/<slug>/`,
   and writes `sources/MANIFEST.md` (where every file went) and `sources/PLAN.md` (chapters, titles, gaps).
2. **You approve.** Fix anything in `PLAN.md`, then the command continues with `Status: approved`.
3. **Build.** The module builder fills every chapter in order (lesson, quiz, cards, TD, TP, cheatsheet), then
   the exam page, and finishes with typecheck, validate and build.
4. **Review.** The reviewer re-solves every answer key, compares exercises and solutions with the sources,
   opens every page in a browser, and writes `sources/REVIEW.md`. It reports; it does not change content.

**Not using Claude Code?** Any coding agent works. Point it at `AGENTS.md`: it sends the agent to the rulebook
(`CLAUDE.md`) and to [PIPELINE.md](./PIPELINE.md), the same pipeline written as plain steps. The skills in
`.claude/skills/` are plain Markdown method files. Only the `/fill-module` shortcut and the named subagents
need Claude Code. The build validates every file, so any agent's mistakes are caught.

**Prefer a screen to a chat?** Two guided versions of the same pipeline, with no dependencies: `npm run fill` in the
terminal, and `npm run web` (or just `npm start`) in your browser. A stepper shows where you are (Setup, Files, Plan, Build, Review, Done) and **Enter always runs the
highlighted next action**, so you never need to know the pipeline:

- **Setup:** a short form (title, language, accent, widgets, agent). It detects which agent CLIs are installed.
- **Files:** drag files onto the terminal window (or copy them into `sources/inbox/`). The list updates by itself.
- **Plan:** one plain sentence per chapter, with the agent's doubts highlighted. Rename, drop a chapter or switch exam
  on or off in place, then approve.
- **Build:** a progress bar, time left, and a chapter-by-piece grid. A failed task shows its last log lines and never
  stops the run. Pause, skip, stop, and retry. Close the window any time: the next run continues.
- **Review:** the problems from `sources/REVIEW.md` as a list. Fix one, or fix all and re-check once.
- **Done:** start the preview and open it in the browser.

The agent runs headless with no permission prompts, so the flow asks once and remembers the answer for that agent
command. The command is a template in `.claude/module.settings.json` under `agent` (presets `claude`, `codex`,
`gemini`, `opencode`, `copilot`; only `claude` was tested). Setup also has an optional model field (saved as `agent.model`, passed with the agent's own flag such as `--model`; empty uses the agent default). `npm run fill -- --plan` prints the task list without starting anything.
Setup lists first-run checks (Node, packages, folders, agent). Build shows a time estimate and can write one chapter first (`t` in the terminal) so you can look before you commit to the whole run. A reopened session says where it stopped. Logs go to `.fill-logs/`. It never commits, pushes or deploys. `npm run test:fill` runs a keyboard-driven test
and a browser-API test with a fake agent (needs Python 3).

The browser version has the same six steps and the same safeguards, and adds drag and drop of files, zips and whole
folders, a plan table you edit in place, and a log panel. It is a small local server, separate from the study site,
so nothing in it can be deployed with your site. It listens on `127.0.0.1` only and every request needs the random
token in the link it prints, so no other web page can start the agent. `npm run web -- --no-open` skips opening the
browser, `-- --port 4000` picks a port. Stop it with Ctrl+C.

`npm run status` shows at any time what is filled and what is empty, so a stopped run resumes where it left
off. Settings (language, widget policy, lab format, id pattern, parallel mode) live in one file,
`.claude/module.settings.json`, written by `npm run init`. The helpers never commit, push or deploy.

### The agents and skills

The template includes one skill and one agent per content type in `.claude/`, so you do not have to write
those prompts yourself. Drop the course files into `sources/<slug>/` (see [sources/README.md](./sources/README.md)),
then ask Claude Code to run an agent for one chapter at a time:

| Content | Agent | Reads from `sources/<slug>/` |
| --- | --- | --- |
| Lesson | `study-app-lesson-writer` | `lecture/` |
| Quiz | `study-app-quiz-writer` | `lecture/`, `exams/` (style only) |
| Cards | `study-app-cards-writer` | `lecture/` |
| TD with step-by-step solutions | `study-app-td-writer` | `td/`, `solution/` |
| TP from a lab notebook | `study-app-tp-writer` | `tp/` |
| Cheatsheet | `study-app-cheatsheet-writer` | `lecture/`, `summaries/` |
| Whole module, every chapter then the exam | `study-app-module-builder` | all of `sources/` |
| Exam page from past exams | `study-app-exam-writer` | `sources/exams/` (module-wide) |
| Sort the inbox, write the plan | `study-app-intake` | `sources/inbox/` |
| Review the finished module | `study-app-reviewer` | all of `sources/` and `content/` |

```text
Use the study-app-lesson-writer agent on the chapter "routing".
```

Do the lesson first, since the quiz, cards and cheatsheet read it. Each agent reads the source page by page,
lists everything it must cover, writes the file, runs `typecheck`, `validate` and `build`, checks the page
in a browser, and ends with a short report of what it covered, what it left out and what it could not read.
There is also a `solve-td` skill that turns a TD into a LaTeX PDF.

The helpers are generic. Settings live in `.claude/module.settings.json` (made by `npm run init`); each skill
also has a "Module settings" block with defaults. `update-engine` never overwrites `.claude/`: pull newer
helpers with `npm run update-helpers` (your settings file is kept). Big modules can fill several chapters
side by side with `parallel: true` in the settings file.

## Fill it by hand

### 1. Make a copy

On GitHub, use "Use this template" (or clone the repo), then `npm install`. Use one copy per module.

### 2. Clear the sample module

```bash
npm run reset-content "Computer Networks" en
```

The second argument is the language of your course content (`fr`, `en`, `es`, `pt-BR`...). The command
lists what it will delete and waits for you to type `reset`. It removes the sample chapters, the
exam and the sample widgets, and keeps the built-in ones.

Optionally, set `accent` in `content/module.config.ts` to give the module its own colour.

### 3. Add chapters

```bash
npm run new-chapter ip-addressing "IP addressing"
npm run new-chapter routing "Routing"
```

Each command creates `content/chapters/<slug>/` with an empty lesson, quiz, cards, TD, TP and cheatsheet, and
adds the chapter to `module.config.ts`, in order.

### 4. Write the content, by hand or with an AI assistant

You can write the files yourself: the formats are short and listed [below](#content-format-at-a-glance).

The faster way is to let an AI coding assistant such as Claude Code convert your course material.
[CLAUDE.md](./CLAUDE.md) is a rulebook written for exactly that: it explains every file format, what the
assistant may and may not change, and a step-by-step method for turning PDF, PPTX and DOC files into
lessons, quizzes and exercises without inventing content. Put your files in a folder of the repo
(for example `sources/`) and ask:

```text
Read sources/lecture-03-routing.pdf and fill the "routing" chapter:
lesson.mdx from the slides, cheatsheet.mdx from the summary slide.
Note the slide numbers so I can check.
```

```text
sources/td3.pdf is the exercise sheet for chapter "routing" and sources/td3-correction.pdf
has the solutions. Put every exercise in td.mdx with hints and step-by-step solutions.
```

```text
Write 8 quiz questions for "routing" that check the main ideas of the lesson.
Each needs one clearly correct answer and a short explanation.
```

```text
Add the past exams in sources/exams/ to content/exam.mdx and mark chapters 1 to 4 as exam material.
```

```text
Make an interactive widget for "routing" that runs Dijkstra's algorithm step by step
on a small graph, and use it in the lesson and in the solution of exercise 2.
```

Read the result against your course: the assistant is told to extract, not invent, but you know the
material best.

### 5. Check and build

```bash
npm run validate   # schema-checks every file
npm run dev        # read every page once
npm run build      # the same check, then the static site in /out
```

The validator names the file and the field that is wrong:

```text
✖ Content validation failed (1 error)

[content] Invalid content in content/chapters/<slug>/quiz.json
  - questions[0].answerIndex: answerIndex 9 is out of range (question has 4 choices, valid: 0-3)
```

The build stops on the same errors, and on a lesson that uses a widget that does not exist, so a broken
page never reaches you in the middle of revision.

## Architecture

<p align="center">
  <img src="docs/architecture.png" alt="Architecture: content and widgets are written by you, the engine is locked and refreshed from the template. On build, files are validated, rendered by the engine into plain static HTML in out/, which any static host serves. Progress stays in the browser.">
</p>

The app is a Next.js static export. Four rules keep every module identical underneath:

- **One module per repo.** Everything a module owns lives in `content/`, `public/content/`, its own widgets
  and `sources/`.
- **The engine is locked.** `engine/`, `app/`, `scripts/` and the root config come from the template and are
  refreshed by `npm run update-engine`. A module never edits them.
- **Content is validated, not trusted.** Every file is checked against a Zod schema and every MDX string is
  compiled before the build runs. A mistake stops the build with the file and the field.
- **No backend.** Progress, marks, flashcards and the theme live in the browser (`localStorage`).

### Project layout

```text
content/                    your module: the only folder you normally edit
public/content/             images used by the content
sources/<slug>/             your original course files, read by the AI helpers (optional)
.claude/agents, skills/     AI helpers that fill a chapter from its sources (clone-owned)
components/interactive/
  registry.ts               the widgets available in MDX
  builtin.ts                built-in widgets (template-owned)
  lib/                      widget helpers (template-owned)
  samples/                  sample module widgets (removed by reset-content)
engine/                     the app itself: pages, layout, MDX, validation (locked)
app/                        thin Next.js route files (locked)
scripts/                    validate, new-chapter, reset-content, update-engine
docs/                       the banner and screenshots in this README, and the social preview image
CLAUDE.md                   the rulebook for filling a module, for people and AI assistants
```

Stack: Next.js (App Router, static export), TypeScript, Tailwind CSS, shadcn/ui primitives, MDX
(next-mdx-remote), Zod, KaTeX, Sandpack. Progress is saved in `localStorage` only.

## What a chapter is made of

<p align="center">
  <img src="docs/chapter-files.png" alt="Each chapter is a few plain files: lesson.mdx, quiz.json, cards.json, td.mdx, tp.mdx and cheatsheet.mdx become the lesson, quiz, flashcards, exercises, lab and cheatsheet pages. module.config.ts sets the sidebar order and exam.mdx the exam page.">
</p>

### Content format at a glance

```text
content/
  module.config.ts          title, optional accent and lang, chapter order
  exam.mdx                  optional: exam exercises
  chapters/<slug>/
    lesson.mdx              frontmatter + MDX body
    quiz.json               questions (strictly validated)
    cards.json              flashcards for the module-wide deck (strictly validated)
    td.mdx                  optional exercises
    tp.mdx                  optional exercises
    cheatsheet.mdx          formula cards and notes
public/content/<slug>/      images for that chapter
```

A lesson:

```mdx
---
objectives:
  - State the Pythagorean theorem.
tldr: In a right triangle, $a^2 + b^2 = c^2$.
readingMinutes: 6
---

## The theorem

Markdown, tables, $inline$ and $$display$$ math, and widgets.

<MathBlock tex="a^2 + b^2 = c^2" label="Pythagorean theorem" />
```

A quiz question (in JSON, double every backslash):

```json
{
  "questions": [
    {
      "prompt": "Which side is the hypotenuse?",
      "choices": ["The longest side", "The shortest side"],
      "answerIndex": 0,
      "explanation": "It is opposite the right angle, so it is the longest side."
    }
  ]
}
```

An exercise in `td.mdx`, `tp.mdx` or `exam.mdx`:

```mdx
---
exercises:
  - title: Missing side
    statement: |
      A right triangle has legs $a = 3$ and $b = 4$. Find the hypotenuse $c$.
    hints:
      - Start with $c^2 = a^2 + b^2$.
    solutionSteps:
      - |
        **Sum of squares.** $c^2 = 9 + 16 = 25$.
      - |
        **Square root.** $c = \sqrt{25} = 5$.
    finalAnswer: $c = 5$
---
```

A cheatsheet:

```mdx
<Formulas title="Key formulas">
  <Formula label="Pythagorean theorem" tex="a^2 + b^2 = c^2" />
</Formulas>

<Cards>
  <Card title="Definitions">
    - **Hypotenuse**: the side opposite the right angle.
  </Card>
</Cards>
```

A TD or TP tab appears only when it has at least one exercise. The full rules (every field, YAML
quoting, visibility, images) are in [CLAUDE.md](./CLAUDE.md).

## Keeping modules up to date

<p align="center">
  <img src="docs/updates.png" alt="One template, many modules: update-engine pulls the engine and update-helpers pulls the AI skills, agents and commands from the template into each module repo. Content, widgets, settings and sources are never touched.">
</p>

Each module is its own repo, so a fix made later in the template does not reach existing modules by
itself. To pull it in, link the module to the template once:

```bash
git remote add template <url-or-path-of-this-template-repo>
```

Then, whenever the template changes (with a clean working tree):

```bash
npm run update-engine            # or: npm run update-engine <remote> <branch>
npm install                      # only if package.json changed (the script tells you)
npm run typecheck && npm run validate && npm run build
git commit -am "Update engine from template"
```

`update-engine` replaces only the template-owned files: `/engine`, `/app`, `/scripts`, the root config
files, `CLAUDE.md`, `README.md`, `components/interactive/builtin.ts`, the built-in widgets it imports and
the widget helpers in `components/interactive/lib/`.
It never touches `/content`, `/public/content`, `components/interactive/registry.ts` or your own widgets,
so it cannot conflict with module content. Undo with `git reset --hard HEAD` before committing.

`npm run update-helpers` does the same for the AI helpers: `.claude/skills/study-app-*`,
`.claude/agents/study-app-*`, `.claude/commands/` and `sources/README.md`. It never touches
`.claude/module.settings.json` or skills that exist only in your copy. Add `--dry-run` to preview, and
`--only-new` to add helpers you do not have yet without replacing the ones you do. It also needs a clean tree
and leaves the result staged, so `git reset --hard HEAD` undoes it.

### Sharing a widget between modules

A widget written inside one module lives only there. To make it available everywhere, move it into the
template repo: put the file in `components/interactive/`, add it to `builtinWidgets` in
`components/interactive/builtin.ts`, and commit. Every module gets it on its next `npm run update-engine`
and can drop its own copy (and the line in its `registry.ts`).

## Interactive widgets

Widgets are React components you drop into any MDX file as a tag, in lessons, cheatsheets and inside exercise
solutions. They are deterministic, work offline, and use the app's colour tokens, so they follow dark mode
and the accent colour. Three are built in and available in every module:

| Tag | What it does |
| --- | --- |
| `<MathBlock tex="..." label="..." />` | A display equation, rendered at build time. |
| `<CodePlayground>` | A JavaScript editor that runs code in the browser (Web Worker, 3 s limit). |
| `<StepReveal>` with `<Step>` | A derivation or proof revealed one step at a time. |

### Writing your own widget

A widget is one React component in one file under `components/interactive/`:

1. Create `components/interactive/<Name>.tsx` and export a typed `<Name>Props` interface.
2. Build it from the helpers in `components/interactive/lib/`: `WidgetFrame` (the titled card),
   `Slider`, `Button`, `Segmented`, `Stat`, `LiveTex` and `TexPanel` for live equations, and small math
   functions in `math.ts`.
3. Keep it deterministic and offline (no network, no randomness), and use the theme's colour tokens so
   dark mode and the accent colour keep working.
4. Register it in `components/interactive/registry.ts`, then use `<Name />` in any lesson, cheatsheet or
   solution step.
5. Run `npm run typecheck && npm run validate && npm run build`.

The sample widgets in `components/interactive/samples/` show the whole pattern, including layouts that
adapt to a narrow solution panel.

## How to study with it

A routine that follows the layout of each chapter:

1. **Lesson.** Read it once with the objectives in mind. Play with the widgets: change a value and
   predict the result before you look.
2. **Quiz.** Right after the lesson. Read the explanation of every wrong answer, then retry.
3. **TD / TP.** Do each exercise on paper first. Use a hint only when you are stuck, then compare your
   work with the solution step by step.
4. **Cheatsheet.** Rewrite it from memory, then compare. Print "All formulas" for the last days.
5. **Exam.** Once the chapters are done, work through the exam page under exam conditions.

Mark each chapter as done at the end of its lesson; the sidebar and home page show where you are.

### Keyboard shortcuts

| Key | Where | What it does |
| --- | --- | --- |
| `[` | Every page, on a computer | Hide or show the sidebar |
| `Space` | Cards | Show the answer |
| `1` / `2` | Cards, answer shown | Missed / Knew it |
| `Left` / `Right` | TD, TP and Exam | Previous / next exercise |
| `Escape` | Open image or menu | Close it |

Shortcuts are ignored while you type in a field or use a widget.

## Commands

```bash
npm run dev                                   # dev server at http://localhost:3000
npm run validate                              # check every content file against its schema
npm run typecheck
npm run build                                 # validate, then static export to /out
npm run preview                               # serve /out locally
npm run new-chapter <slug> "Title"            # scaffold a chapter and register it
npm run reset-content "Module title" [lang]   # empty /content for a new module (asks to confirm)
npm run update-engine [remote] [branch]       # pull engine updates from the template repo
npm run update-helpers [remote] [branch]      # pull newer AI skills, agents and commands (--dry-run to preview)
npm run init                                  # set up a new clone: title, language, accent, settings, inbox
npm run fill                                  # full-screen terminal wizard: inbox, plan, build with progress, review
npm run web                                   # the same wizard in your browser (npm start does the same)
npm run status                                # what is filled and what is empty, per chapter (--json for agents)
npm run inbox                                 # unpack zips in sources/inbox, list the files with a text sample
npm run parallel -- prepare|collect|clean     # fill chapters side by side in private copies
```

## Deploy to Vercel later (reference only)

The build is a plain static export in `/out`, so any static host works. On Vercel: import the repo,
keep the detected Next.js preset (build command `npm run build`, output handled automatically), and
deploy. Nothing in this repo deploys automatically.
