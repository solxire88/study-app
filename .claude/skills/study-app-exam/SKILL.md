---
name: study-app-exam
description: Use when filling the exam page of a study-app (content/exam.mdx) from past exams, tests or exam scans (PDF, JPEG pages, photos), or when the user asks to "add the exams", "fill the exam page", "solve the past exam" or "copy the exam exercises". Exams only, not chapter TDs, TPs, lessons, quizzes or cheatsheets.
---

# Study-app exam page from past exams

## Module settings (edit these when you clone the template for a module)

**Settings file wins.** If `.claude/module.settings.json` exists (made by `npm run init`), read it first: `lang`, `widgets` (widget policy), `labFormat`, `examIdPattern`, `readingLevel`, `pieces`, `slugStyle` and `notes` there override the matching rows below. Missing keys keep the table values.

Defaults work for any module. In a clone, change only the right-hand column to fit the course;
the method below stays the same. Rules about the repo's locked zones live in `CLAUDE.md`.

| Setting | Value |
| --- | --- |
| Exams folder | `sources/exams/`, one sub-folder per exam (for example `2024-2025_Exam`, `2025-2026_Test1`) |
| Solutions | A solution file in an exam folder is the main source. None: solve it yourself |
| Content language | `lang` in `content/module.config.ts` (default `en`). If the exam is in another language, keep the original sentence once, then the translation |
| Exercise id | `<year>-<kind>-ex<N>` in kebab-case, for example `2024-2025-exam-ex2` |
| Widget policy | `every exercise` (default here) or `where useful`: see Step 4 |
| Calculation tool | `python3 -I -c` (or the module's own tool) |

## Overview

Turn every past exam and test into exercises in `content/exam.mdx`. Each exercise is **copied faithfully,
then solved step by step** so a student can practise it like a real exam and check the solution after.
Exams are scans or photos most of the time: reading them carefully is half the job.

`exam.mdx` uses the same format as a TD (`exercises:` in the frontmatter, see `CLAUDE.md`). The `/exam`
page lists it together with the TD/TP exercises of chapters marked `examEligible: true`.

This skill reuses the TD method: read `.claude/skills/study-app-td/SKILL.md` (Steps 1 to 5 and its
common mistakes) and follow it for every exercise. This file only adds what is specific to exams.

## Inputs

- The exams folder (see Module settings): a clean PDF, scans, photos, sometimes a solution.
- The finished chapter lessons (`content/chapters/*/lesson.mdx`) and the existing widgets
  (`components/interactive/registry.ts`).
- If `content/exam.mdx` already has exercises, keep them and add or fix only what was asked.

## Step 1. Inventory the exams

List every exam folder and every file in it:

```
2024-2025_Exam: clean PDF (4 pages) + original scans | solution: none
2021-2022_Exam: one JPEG | solution: none
```

- Prefer the **clean version** of an exam for the text, and check it against the scans (the scan may hold
  handwritten corrections or a different version).
- View every page as an image (`pdftoppm -r 120 -jpeg`, or open the JPEG/photo at full size, zoom, rotate).
  Tables, graphs, diagrams, matrices and datasets are part of the statement: transcribe them or crop them
  into `public/content/exam/` and reference them with alt text.
- Note every digit or word you cannot read. Never guess: ask in the report.

## Step 2. Map each exercise to the course

For each exam exercise and sub-question, one line:

```
2024-2025_Exam Ex2 (a) <topic> | chapter <slug>, lesson section <name> | solution: none | widget: <Name> (reuse)
```

- Name the chapter and lesson section it tests. Put it in the exercise as a short **Recall.** first
  solution step with the formula and a lesson pointer.
- Mark exercises that belong to no chapter (topic not in the course): keep them, flag them in the report.

## Step 3. Write exam.mdx

One entry per exam exercise, in the frontmatter. Keep the exams in order, newest first.

- `id`: see Module settings. Stable: never rename.
- `title`: `<Exam name> - Exercise N: <short topic>`. The student sees the origin and the topic.
- `statement`: copy the wording, data and numbers exactly, including the points per question if given.
- `hints`: name the idea or the chapter section, never the result.
- `solutionSteps`: full step-by-step, each starting with a bold title. Every number computed with a tool,
  never in the head. Same quality bar as a TD.
- `finalAnswer`: the result of every sub-question.
- Put an intro above the exercises (below the frontmatter) as 2-4 bullets: which exams are here, the
  duration and total points if the paper says so.

YAML pitfalls: use `|` block scalars with single backslashes, quote strings that start with a backtick
or contain `: `.

## Step 4. Widgets

- Widget policy `every exercise`: every exercise has at least one widget that makes its solution easy to see.
- Widget policy `where useful`: use the TD skill's Step 4 table; zero widgets is valid.

Either way:
1. Check `registry.ts` first. Exam exercises usually repeat what a chapter TD or lesson already shows:
   **reuse the widget** and pass the exam's data through props. If it has no props for that, make a new
   widget with a new name; never edit a template-owned widget.
2. Otherwise build a new one (a step calculator is always enough): one file, typed `<Name>Props`,
   deterministic, offline, tokens only, registered in `registry.ts` (widget ritual in `CLAUDE.md`).
3. Default state = the exam's exact data, ending on the `finalAnswer`.
4. Put it in the relevant `solutionSteps` entry, on its own line after a blank line, with 1-2 sentences
   above it saying what to move and what to notice.

## Step 5. Check, then report

1. Compare statement numbers with the scan, digit by digit, exercise by exercise.
2. Re-run every calculation and compare with `finalAnswer`.
3. Walk each solution as a student who forgot the course: any jump gets a step.
4. `npm run typecheck && npm run validate && npm run build`. Fix every error.
5. Serve the static `out/` folder (`python3 -m http.server <port>`) and open `/exam/` with a browser tool:
   exercises list, statements and figures show, hints reveal one by one, "Show solution" works,
   math renders, every widget works. Stop the server by its process id.
6. Report, short:
   - Per exam: exercise count and the solution source (given file / mine).
   - Chapter each exercise tests, and exercises outside the course.
   - Widget per exercise (reused or built).
   - Unreadable digits or words (quote, ask), and disagreements with any given solution.
   - Anything changed beyond layout.

## Common mistakes

| Mistake | Fix |
|---|---|
| Typing the exam from the clean PDF without looking at the scan | The scan may differ. Compare both. |
| Skipping an exam because it is only a photo | Read it at full size. A photo is an exam. |
| Dropping the points or the exam origin | Keep both in the statement and title. |
| Solving without naming the chapter | Add a **Recall.** step with the lesson pointer. |
| A new widget when one exists | Reuse by props, or a new name if props are missing. |
| An exercise with no widget under policy `every exercise` | Build a step calculator at minimum. |
| Renaming an exercise id later | Ids are stable. Add, never rename. |
| Guessing an unreadable digit | Report it with the page and ask. |
| Editing locked zones to fit a widget | Stop and tell the user. |
