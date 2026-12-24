# Study app template

<p align="center">
  <img src="docs/banner.png" alt="Your course, turned into a study site. Five steps per chapter: read the lesson, check with a quiz, work the exercises, revise the formulas, sit the exam. Plus interactive widgets, light, dark and phone layouts, static offline output, and a rulebook for AI conversion of slides and PDFs.">
</p>

[![Next.js 16](https://img.shields.io/badge/Next.js-16-1a1c21)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3d5af1)](https://www.typescriptlang.org)
[![Static export](https://img.shields.io/badge/output-static%20HTML-3d5af1)](#deploy-to-vercel-later-reference-only)
[![Offline](https://img.shields.io/badge/works-offline-3d5af1)](#interactive-widgets)
[![No backend](https://img.shields.io/badge/backend-none-3d5af1)](#quick-start)

**[Use this template](https://github.com/solxire88/study-app/generate)** to start a study site for your
next module, or read on to see what it does.

Turn any university module into a clean, offline study site: lessons with live math, quizzes with
instant feedback, exercise sheets with step-by-step solutions, cheatsheets and an exam page. You write
plain MDX and JSON files; the app does the rest.

Each copy of this repo holds **one module**. It ships with a small sample module, "Deep Learning", so
you can see everything working before you write a line of your own.

- **Any subject.** Maths, networking, law, biology: if it fits in text, tables, formulas and exercises,
  it fits here. Content can be in any language (`lang: "fr"`, `"en"`, `"pt-BR"`...).
- **Static and private.** No backend, no account, no tracking. Progress stays in your browser.
  The build is a folder of static files that any web server can host.
- **Fast to fill.** One folder per chapter, a validator that tells you exactly what is wrong, and a
  rulebook ([CLAUDE.md](./CLAUDE.md)) that lets an AI assistant convert your slides and PDFs for you.

## Contents

- [What a module looks like](#what-a-module-looks-like)
- [Interactive widgets](#interactive-widgets)
- [Quick start](#quick-start)
- [Make a study site for your own module](#make-a-study-site-for-your-own-module) (including the [ready-made AI agents](#ready-made-agents-and-skills))
- [How to study with it](#how-to-study-with-it)
- [Content format at a glance](#content-format-at-a-glance)
- [Writing your own widget](#writing-your-own-widget)
- [Commands](#commands)
- [Project layout](#project-layout)
- [Getting engine updates into a module](#getting-engine-updates-into-a-module)
- [Sharing a widget between modules](#sharing-a-widget-between-modules)
- [Deploy to Vercel later (reference only)](#deploy-to-vercel-later-reference-only)

## What a module looks like

### Home

Every chapter with its lesson, quiz, exercises and cheatsheet, plus your progress through the module and a
"Continue" link to the last page you were reading.

![Home page listing the chapters and overall progress](docs/screenshots/home.png)

### Lessons

Markdown with headings, tables, inline and display math (KaTeX), learning objectives, prerequisites,
a TL;DR and an estimated reading time. Every `##` and `###` heading feeds the table of contents on the
right. Click any image to see it full screen, and click it again for its real size. Mark a chapter as done when
you have finished it.

![A lesson page: chapter text, a live neuron playground and the table of contents](docs/screenshots/lesson.png)

### Cards

One deck for the whole module. Each chapter can ship a `cards.json`; the **Cards** page mixes the chapters
you pick. Flip a card, then mark it missed or knew it. Missed cards come back later in the round, and a
simple three-box schedule retires cards you have got right twice. You can remove any card, add your own
(math works) or add a quiz question to your deck from the quiz page, and export everything as a backup.
Deleting one of your cards or importing a backup can be undone, and an import shows what it would change before
you choose to merge it with your deck or replace the deck. Your choices and progress stay in the browser.

![The Cards page: a card turned over, with Missed and Knew it buttons](docs/screenshots/cards.png)

### Quizzes

One question per screen, instant feedback with an explanation, and a score at the end. A wrong answer
shows the right one and why, so the quiz teaches as well as tests.

![A quiz question answered wrongly: the right choice in green, the explanation below](docs/screenshots/quiz.png)

### TD and TP: exercises with step-by-step solutions

Each exercise has a statement, optional hints revealed one at a time, and a numbered solution hidden
behind "Show solution", ending with the final answer. Try first, then check each step.

![A TD exercise in dark mode with the solution open](docs/screenshots/td-dark.png)

Solutions are MDX too, so a solution step can contain a live widget. Here the backpropagation
exercise ends with a graph you can step through, node by node, with the exercise's own numbers:

<p align="center">
  <img src="docs/screenshots/td-interactive-dark.png" width="380" alt="An interactive backpropagation graph inside a TD solution, in dark mode">
</p>

### Cheatsheets and all formulas

Formula cards, definitions and notes for each chapter. The "All formulas" page puts every cheatsheet on
one page, and both have a print / PDF button.

![A chapter cheatsheet with formula cards, definitions and notes](docs/screenshots/cheatsheet.png)

### Exam

Past exam exercises plus the TD and TP exercises of every chapter you mark as exam material, in one
place, in the same problem and solution format. An exercise marked as done on its TD or TP page is also done here.

![The exam page with exercises grouped by source and a solution open](docs/screenshots/exam.png)

### Dark mode and phones

Light and dark themes, and a layout that works on a phone: a bottom bar to switch between the lesson,
quiz, exercises and cheatsheet, and widgets that rearrange themselves for narrow screens. On a computer, the
sidebar can be hidden for more reading room; the choice is remembered on that device.

<p align="center">
  <img src="docs/screenshots/mobile-lesson.png" width="300" alt="A lesson widget on a phone">
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-quiz-dark.png" width="300" alt="A quiz question on a phone in dark mode">
</p>

## Interactive widgets

Widgets are React components you drop into any MDX file as a tag. Three are built in and available
in every module:

| Tag | What it does |
| --- | --- |
| `<MathBlock tex="..." label="..." />` | A display equation, rendered at build time. |
| `<CodePlayground>` | A JavaScript editor that runs code in the browser (Web Worker, 3 s limit). |
| `<StepReveal>` with `<Step>` | A derivation or proof revealed one step at a time. |

The Deep Learning sample adds five more to show what a module-specific widget can do. They are
deterministic, work offline, and use the app's colour tokens, so they follow dark mode and the accent
colour.

**Decision boundary.** Tune a neuron's weights by hand, or let the perceptron rule train it one point
at a time. Try AND, OR, and XOR, which one neuron cannot separate.

![Decision boundary widget trained on AND](docs/screenshots/widget-decision-boundary.png)

**Gradient descent.** Step along a loss curve and see the effect of the learning rate: smooth
convergence, overshooting, or divergence.

![Gradient descent widget with the learning rate at 0.2](docs/screenshots/widget-gradient-descent.png)

**Loss surface.** Gradient descent on two parameters, drawn over the contour lines of the loss. Tap the
plot to choose a starting point.

![Loss contour widget with a descent path](docs/screenshots/widget-loss-contour.png)

**Backpropagation, step by step.** The forward pass, then the gradients flowing back through each node,
then the update, with every equation shown live.

![Backpropagation widget during the backward pass](docs/screenshots/widget-backprop.png)

The fifth, **Neuron playground**, is the one in the [lesson screenshot](#lessons) above. The source of all five
is in `components/interactive/samples/`; read it as worked examples when you write your own.

## Quick start

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and look around the sample module.

To check the production build locally:

```bash
npm run build      # validates /content, then writes a static site to /out
npm run preview    # serves /out locally
```

## Make a study site for your own module

### Fastest way: five steps with Claude Code

```bash
npm install
npm run init            # title, language, accent; clears the sample module
```

1. Drop every course file (slides, TD sheets, solutions, lab notebooks, past exams, scans) into
   `sources/inbox/`. Names and folders do not matter.
2. In Claude Code, run `/fill-module`.
3. It sorts the files by reading them, shows you a plan (`sources/PLAN.md`: chapters, titles, gaps) and
   waits for your approval.
4. It fills every chapter (lesson, quiz, cards, TD, TP, cheatsheet), then the exam page.
5. A reviewer agent checks the answer keys, solutions and every page, and writes `sources/REVIEW.md`.

`npm run status` shows at any time what is filled and what is still empty, so a stopped run resumes where it
left off. Settings (language, widget policy, lab format) live in one file, `.claude/module.settings.json`.
The rest of this section is the manual route, step by step.

### 1. Make a copy

On GitHub, use "Use this template" (or clone the repo), then `npm install`. Use one copy per module.

### 2. Clear the sample module

```bash
npm run reset-content "Computer Networks" en
```

The second argument is the language of your course content (`fr`, `en`, `es`, `pt-BR`...). The command
lists what it will delete and waits for you to type `reset`. It removes the Deep Learning chapters, the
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

#### Ready-made agents and skills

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

### 5. Check and build

```bash
npm run validate   # schema-checks every file
npm run dev        # read every page once
npm run build      # the same check, then the static site in /out
```

The validator names the file and the field that is wrong:

```text
✖ Content validation failed (1 error)

[content] Invalid content in content/chapters/nn-basics/quiz.json
  - questions[0].answerIndex: answerIndex 9 is out of range (question has 4 choices, valid: 0-3)
```

The build stops on the same errors, and on a lesson that uses a widget that does not exist, so a broken
page never reaches you in the middle of revision.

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

## Content format at a glance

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
  - Describe what a neuron computes.
tldr: A neuron computes $y = \sigma(Wx + b)$.
readingMinutes: 6
---

## The weighted sum

Markdown, tables, $inline$ and $$display$$ math, and widgets.

<MathBlock tex="z = \sum_i w_i x_i + b" label="Weighted sum" />
```

A quiz question (in JSON, double every backslash):

```json
{
  "questions": [
    {
      "prompt": "What is the range of the sigmoid?",
      "choices": ["$(0, 1)$", "$[0, \\infty)$"],
      "answerIndex": 0,
      "explanation": "It approaches 0 and 1 but never reaches them."
    }
  ]
}
```

An exercise in `td.mdx`, `tp.mdx` or `exam.mdx`:

```mdx
---
exercises:
  - title: Forward pass
    statement: |
      A neuron has inputs $x = (1, 2)$, weights $W = (0.5, -0.25)$ and bias $b = 0.5$.
    hints:
      - Start with $z = Wx + b$.
    solutionSteps:
      - |
        **Weighted sum.** $z = 0.5 - 0.5 + 0.5 = 0.5$.
      - |
        **Activation.** $y = \sigma(0.5) \approx 0.622$.
    finalAnswer: $y \approx 0.622$
---
```

A cheatsheet:

```mdx
<Formulas title="Key formulas">
  <Formula label="Sigmoid" tex="\sigma(z) = \frac{1}{1 + e^{-z}}" />
</Formulas>

<Cards>
  <Card title="Definitions">
    - **Weight**: how much an input matters.
  </Card>
</Cards>
```

A TD or TP tab appears only when it has at least one exercise. The full rules (every field, YAML
quoting, visibility, images) are in [CLAUDE.md](./CLAUDE.md).

## Writing your own widget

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
npm run status                                # what is filled and what is empty, per chapter (--json for agents)
npm run inbox                                 # list the files in sources/inbox with a text sample
npm run parallel -- prepare|collect|clean     # fill chapters side by side in private copies
```

## Project layout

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

## Getting engine updates into a module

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

## Sharing a widget between modules

A widget written inside one module lives only there. To make it available everywhere, move it into the
template repo: put the file in `components/interactive/`, add it to `builtinWidgets` in
`components/interactive/builtin.ts`, and commit. Every module gets it on its next `npm run update-engine`
and can drop its own copy (and the line in its `registry.ts`).

## Deploy to Vercel later (reference only)

The build is a plain static export in `/out`, so any static host works. On Vercel: import the repo,
keep the detected Next.js preset (build command `npm run build`, output handled automatically), and
deploy. Nothing in this repo deploys automatically.
