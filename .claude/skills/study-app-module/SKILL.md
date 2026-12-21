---
name: study-app-module
description: Use when the user wants the whole module filled in one run ("fill the whole module", "build everything from sources/", "run it for all chapters", "automate the template"). Reads sources/, creates the chapters, then fills lesson, quiz, cards, TD, TP and cheatsheet of every chapter and finally the exam page, by running the per-type skills and agents in order. Not for a single chapter or a single file: use the per-type skill then.
---

# Fill a whole study-app module in one run

## Module settings (edit these when you clone the template for a module)

Defaults work for any module. In a clone, change only the right-hand column.

| Setting | Value |
| --- | --- |
| Sources | `sources/<slug>/{lecture,td,solution,tp,summaries}/` per chapter, `sources/exams/<exam>/` for the exam page |
| Pieces to build | lesson, quiz, cards, td, tp, cheatsheet, exam (drop any you do not want) |
| Order per chapter | lesson, then quiz, cards, td, tp, cheatsheet (they read the finished lesson) |
| Chapter order | The order of `sources/` folder names (sorted naturally), unless `content/module.config.ts` already lists chapters: then that order |
| Skip rule | Skip a file that already holds real content. Redo it only when the user said `force` |
| `examEligible` | `true` for every chapter that has a TD or TP |
| Parallelism | None: one agent at a time (see "Why sequential") |

## What this skill does

One run goes from "course files dropped in `sources/`" to "every chapter filled and checked". It does no
writing itself: each file is written by the per-type skill or agent (`study-app-lesson`, `-quiz`, `-cards`,
`-td`, `-tp`, `-cheatsheet`, `-exam`), which hold the method. This skill is the plan, the order, the
resume logic and the final report.

If you have the Agent tool, dispatch the `study-app-<type>-writer` agent for each step (one chapter per
run, wait for its report). If you do not (you are already a subagent), invoke the matching skill with the
Skill tool and do the step yourself. The result is the same.

## Step 0. Preflight (stop and report on any failure)

1. Read `CLAUDE.md` and `content/module.config.ts`. Note the module title, `lang`, and listed chapters.
2. **Sample content check.** If the config still lists the template's sample chapters (`nn-basics`,
   `training-backprop`) or `components/interactive/samples/` exists, stop and tell the user to run
   `npm run reset-content "<Module title>" [lang]` first. Never run `reset-content` yourself unless the
   user's message said to.
3. Inventory `sources/`: one line per chapter folder and per exam folder, listing which sub-folders hold
   files. If `sources/` is missing or empty, stop and say where to put the files.
4. Run `npm install` if `node_modules` is missing. Run `npm run validate` once: it must pass before you
   start, so a later failure is yours.

## Step 1. Create the chapters

For each `sources/<slug>/` folder not yet in `module.config.ts`:

1. Title: the lecture's own title (first slide or heading, in the course language). If you cannot find one,
   use the folder name in sentence case and list it in the report.
2. `npm run new-chapter <slug> "Title"`. Slugs are kebab-case. This stamps every file.
3. Set `examEligible: true` on chapters with a TD or TP (edit `module.config.ts`).
4. Set `lang` in `module.config.ts` from the lecture's language if it is not English and not yet set.

Then `npm run validate`.

## Step 2. Fill each chapter

For each chapter in order, run these steps. Before each one, apply the skip rule: read the target file; if it
holds more than the stamped placeholder, skip the step and log "skipped (already filled)".

| # | Piece | Needs in `sources/<slug>/` | If missing |
|---|---|---|---|
| 1 | lesson | `lecture/` | Stop this chapter (every later piece needs the lesson). Log it. |
| 2 | quiz | `lecture/` | n/a |
| 3 | cards | `lecture/` | n/a |
| 4 | td | `td/` | Skip, log "no TD sheet". Leave `td.mdx` as stamped. |
| 5 | tp | `tp/` | Skip, log "no TP". |
| 6 | cheatsheet | `lecture/` (plus `summaries/` if present) | n/a |

After each chapter: `npm run validate`. If it fails, fix the file you just wrote (or re-run its agent with
the error) before moving on. Do not leave a chapter broken and continue.

## Step 3. Exam page

If `sources/exams/` has folders: run `study-app-exam` (agent `study-app-exam-writer`) once for all of them.
Chapters marked `examEligible: true` also feed `/exam` automatically. No exams: skip, log it.

## Step 4. Final check and report

1. `npm run typecheck && npm run validate && npm run build`. Fix every error.
2. Serve `out/` (`python3 -m http.server <port>` in the background), open one lesson, quiz, cards, TD, TP,
   cheatsheet and exam page with a browser tool, check for console errors, screenshot at least the cheatsheet
   and one widget. Stop the server by its process id.
3. Report, short, as a table per chapter: lesson, quiz (question count), cards (count), TD (exercises),
   TP (tasks), cheatsheet (blocks), each as `done`, `skipped (reason)` or `failed (reason)`. Then:
   - Exam: exercise count per exam folder.
   - Widgets built, by chapter.
   - Unreadable digits or pages the agents quoted, and disagreements with any given solution.
   - Titles you had to guess.
   - Anything you could not do and what the user must provide.

Never commit, push or deploy. Never edit the locked zones.

## Why sequential

Every piece may add a widget, and every widget edits `components/interactive/registry.ts`. Builds also write
to the same `out/` and `.next/` folders. Two agents at once would overwrite each other. One at a time is
slower but safe. A full module can take hours: it is a one-time run, and the skip rule makes it resumable.
If the run stops (limit, crash), run it again: finished files are skipped.

## Common mistakes

| Mistake | Fix |
|---|---|
| Running `reset-content` on a module that has content | Never, unless the user said so. |
| Writing files yourself instead of running the per-type skill | The skills hold the quality bar. Use them. |
| Starting quiz, cards or TD before the lesson is done | They read the finished lesson. |
| Running two agents at the same time | They collide on `registry.ts` and `out/`. |
| Continuing after `npm run validate` fails | Fix the chapter first. |
| Inventing a TD or exam that has no source file | Skip and log it. |
| Overwriting a filled file | Apply the skip rule. Only `force` overrides it. |
