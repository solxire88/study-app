# Sílabo

<p align="center">
  <img src="docs/banner.png" alt="Your course, turned into a study site. Five steps per chapter: read the lesson, check with a quiz, work the exercises, revise the formulas, sit the exam. Plus interactive widgets, light, dark and phone layouts, static offline output, and a rulebook for AI conversion of slides and PDFs.">
</p>

<p align="center">
  <a href="https://silabo-demo.vercel.app"><strong>Live demo</strong></a> ·
  <a href="https://silabo.vercel.app"><strong>Documentation</strong></a> ·
  <a href="https://github.com/solxire88/silabo/generate"><strong>Use this template</strong></a>
</p>

Sílabo turns a university module into a study site you can read, quiz yourself on and revise from, online or
offline. You give it your course (slides, exercise sheets, past exams), it gives you:

- lessons with live math and interactive figures
- quizzes with instant feedback
- flashcards across all chapters
- exercises with hints and step-by-step solutions
- a cheatsheet per chapter, and an exam page

You can write the files by hand, or let an AI coding agent write them from your PDFs. There is no backend,
no account and no tracking: your progress stays in your browser, and the finished site is a folder of static
files that any host can serve.

## See it first

The [live demo](https://silabo-demo.vercel.app) is a sample module, "Sílabo tour", with one chapter for each
kind of subject: linear algebra (maths), algorithms (computer science) and software design. It ships with
the template, so you can run it yourself in a minute (see [Quick start](#quick-start)).

<p align="center">
  <a href="https://silabo-demo.vercel.app/chapters/linear-algebra">
    <img src="docs/demo-lesson.png" alt="A lesson page from the demo: the chapter list on the left, a table of matrices, and an interactive widget where sliders and presets change a 2 by 2 matrix and the grid transforms live.">
  </a>
</p>

Every chapter has the same pages. What changes is the widgets, which are written for the subject:

<table>
  <tr>
    <td width="50%"><img src="docs/demo-eigen.png" alt="Linear algebra widget: a slider turns a vector and shows when it lines up with its image, which makes it an eigenvector."></td>
    <td width="50%"><img src="docs/demo-sort.png" alt="Algorithms widget: two sorting algorithms race on the same numbers, with live counts of comparisons and writes."></td>
  </tr>
  <tr>
    <td><strong>Maths.</strong> Turn a vector until it lines up with its image: that direction is an eigenvector.</td>
    <td><strong>Computer science.</strong> Race two sorting algorithms on the same input and count the work.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/demo-patterns.png" alt="Software design widget: a shopping cart priced with if/else or with the Strategy pattern, showing which files change when a new discount rule is added."></td>
    <td width="50%"><img src="docs/demo-quiz.png" alt="A quiz page from the demo: one question at a time with four choices."></td>
  </tr>
  <tr>
    <td><strong>Software design.</strong> Add a new rule to a cart and see which files must change.</td>
    <td><strong>Quiz.</strong> One question at a time, with an explanation after each answer.</td>
  </tr>
</table>

It also works on a phone, in light and dark:

<p align="center">
  <img src="docs/demo-phone-dark.png" width="260" alt="The same lesson on a phone in dark theme, with a bottom bar for Lesson, Quiz, TD and Cheatsheet.">
</p>

## What learners get

| Page | What it does |
| --- | --- |
| Lesson | Text with live math, figures, widgets, a table of contents and a "mark as done" button. |
| Quiz | One question at a time, instant feedback and an explanation on every answer. |
| Cards | One flashcard deck across chapters, with missed-card rounds, your own cards and a backup file. |
| TD and TP | Exercises with hints revealed one at a time and a step-by-step solution. Solutions can hold live widgets. |
| Cheatsheet | Formula cards, definitions and warning notes per chapter, plus an "All formulas" page. Prints cleanly. |
| Exam | Past exam exercises and the exercises of the chapters you mark as exam material. |

## Quick start

You need Node.js 20.9 or newer. Click "Use this template" on GitHub (or clone the repo), then:

```bash
npm install
npm run dev        # http://localhost:3000, shows the demo module
```

To make your own module, follow the five steps:

<p align="center">
  <img src="docs/quick-start.png" alt="Five steps from course files to a study site: copy the template, run npm run init, drop the files in sources/inbox, run /fill-module in Claude Code, then read the site with npm run dev and build it with npm run build.">
</p>

Each copy of the repo holds **one module**. Everything you write goes in `content/`; the rest is the app.

## Fill it with AI

Run `npm run init`, drop your course files into `sources/inbox/` (names and folders do not matter), then in
Claude Code run:

```text
/fill-module
```

An agent sorts the files and writes a plan, you approve it, then agents write every chapter and a reviewer
checks the result. Prefer a screen to a chat? `npm run web` runs the same steps in your browser, and
`npm run fill` runs them in the terminal. Any coding agent works, not only Claude Code.

<p align="center">
  <img src="docs/fill-pipeline.png" alt="The /fill-module pipeline: you drop the files, the intake agent sorts them and writes a plan, you approve the plan, the module builder fills every chapter, the reviewer checks the result.">
</p>

Details: [Fill a module with AI](docs/ai-fill.md).

## Fill it by hand

```bash
npm run reset-content "Computer Networks" en    # clears the demo module (asks you to confirm)
npm run new-chapter routing "Routing"           # creates the files for one chapter
npm run validate                                # names the file and field of any mistake
```

Each chapter is a few plain files (a lesson in MDX, a quiz and cards in JSON, exercises in MDX).
The formats are short: see [Content format](docs/content-format.md) and
[Fill a module by hand](docs/fill-by-hand.md).

<p align="center">
  <img src="docs/chapter-files.png" alt="Each chapter is a few plain files: lesson.mdx, quiz.json, cards.json, td.mdx, tp.mdx and cheatsheet.mdx become the lesson, quiz, flashcards, exercises, lab and cheatsheet pages. module.config.ts sets the sidebar order and exam.mdx the exam page.">
</p>

## Make your own widgets

Widgets are small React components you drop into any lesson or solution as a tag. Three are built in
(`MathBlock`, `CodePlayground`, `StepReveal`), and the demo adds six more you can read as examples. See
[Interactive widgets](docs/widgets.md).

## Keep modules up to date

Fixes made later in the template reach your module with `npm run update-engine` and
`npm run update-helpers`. Your content, widgets and settings are never touched. See
[Keeping modules up to date](docs/updating.md).

## Go deeper

| Topic | Page |
| --- | --- |
| Full documentation site | [silabo.vercel.app](https://silabo.vercel.app) |
| Fill a module with AI (agents, skills, browser and terminal wizards) | [docs/ai-fill.md](docs/ai-fill.md) |
| Fill a module by hand | [docs/fill-by-hand.md](docs/fill-by-hand.md) |
| File formats | [docs/content-format.md](docs/content-format.md) |
| Interactive widgets | [docs/widgets.md](docs/widgets.md) |
| Updating a module | [docs/updating.md](docs/updating.md) |
| How it is built | [docs/architecture.md](docs/architecture.md) |
| How to study with it, keyboard shortcuts | [docs/studying.md](docs/studying.md) |
| All commands | [docs/commands.md](docs/commands.md) |
| Rulebook for AI assistants | [CLAUDE.md](CLAUDE.md) |

## Deploy

`npm run build` writes a plain static site to `out/`, so any static host works. Nothing in this repo deploys
by itself.
