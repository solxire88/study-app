---
name: study-app-intake
description: Use when course files were dropped in sources/inbox/ and need sorting, or when the user asks to "sort the sources", "organise my files", "make a plan for the module" or "what chapters do I have". Classifies every file (lecture, TD, solution, TP, exam, summary), groups them by chapter, moves them into sources/<slug>/..., and writes sources/MANIFEST.md and sources/PLAN.md for the user to approve. Sorting and planning only: it writes no lesson, quiz or other content.
---

# Sort the inbox and write the plan

## Module settings

**Settings file wins.** If `.claude/module.settings.json` exists, read it first: `slugStyle`, `lang`, `pieces` and `notes` override the rows below.

| Setting | Value |
| --- | --- |
| Inbox | `sources/inbox/` (any depth, any file names) |
| Slug style | `chapterN` (`chapter1`, `chapter2`, in course order). The alternative `title` gives kebab-case slugs from the chapter titles |
| Target folders | `sources/<slug>/{lecture,td,solution,tp,summaries}/`, `sources/exams/<year>_<kind>/` |
| Move or copy | Move (`mv`). The inbox is left empty except files you could not place |

## Method

1. Run `npm run inbox`. It lists every file with type, size, page count and the first lines of text. For a
   file with no text layer (scan, photo, handwritten), open it as an image and read it. Never classify from
   the file name alone: names are often wrong, but they are a good tie-breaker.
   Zip files in the inbox are already unpacked into folders of the same name (the zip itself moves to
   `sources/inbox/.archives/`). Classify the files inside those folders. A zip left inside means it was nested
   deeper or failed to unpack: unzip it yourself if it holds course files, keep it zipped if it is a dataset.
2. **Classify each file** by content:

   | Class | Signs |
   | --- | --- |
   | `lecture` | Slides or notes that teach: definitions, theorems, worked examples. Title page with course and chapter name |
   | `td` | Exercise sheet: numbered exercises, "Exercice", "Problem", questions, no worked answers |
   | `solution` | Answers to a TD: "Corrigé", "Solution", the same exercise numbers with answers. Handwritten photos go to `solution/handwritten/` |
   | `tp` | Lab: notebook, script, "TP", data files used by it |
   | `exam` | Past exam, midterm, test, "DS", "Examen", with a date or year, and the matching correction if present |
   | `summary` | Cheat sheet, summary, formula sheet |
   | `unknown` | Cannot tell: leave it in the inbox and list it |

   Data files (`.csv`, images used by a lab) follow the TP they belong to.
3. **Group by chapter.** Use the chapter number or title written in the file ("Chapitre 3", "Cours 3",
   "TD3", "Lab 2"), then the topic. A TD, solution or TP joins the chapter whose lecture covers its topic.
   Order chapters by the course's own numbering; with none, by the order of the lecture topics. Slugs follow
   `slugStyle`.
4. **Exams**: one folder per exam, `sources/exams/<year>_<kind>/` (for example `2024_final`), with the paper
   and its solution together. If an exam's year or kind is not written, use `undated-1` and list it.
5. **Move the files** into place with `mv`, keeping their original file names (add a number prefix only on a
   name clash). Create folders as needed. Never delete a file. Never overwrite one.
6. **Write `sources/MANIFEST.md`**: one table, columns `original path`, `class`, `chapter`, `new path`,
   `confidence` (`sure` or `guess`). Add a section "Not placed" for `unknown` files.
7. **Write `sources/PLAN.md`** (format below). Do not run `new-chapter` or any content step: the plan is
   approved by the user first.
8. Report: chapters found, files per class, the guesses, the gaps. End with the sentence: "Edit
   `sources/PLAN.md` if anything is wrong, then change `Status: draft` to `Status: approved`."

## PLAN.md format

```markdown
# Module plan

Status: draft

Title: <module title, in the course language>
Language: <BCP 47 tag>
Pieces: lesson, quiz, cards, td, tp, cheatsheet, exam

## Chapters

| # | Slug | Title | Lecture | TD | Solution | TP | Summary | examEligible |
|---|------|-------|---------|----|----------|----|---------|--------------|
| 1 | chapter1 | <title from the lecture's first slide> | yes (42 slides) | yes | yes (typed) | no | no | yes |

## Exams

| Folder | Paper | Solution |
|---|---|---|
| 2024_final | yes | scan |

## Gaps and risks

- <chapter 3 has a TD but no solution: the TD writer will solve it itself and say so>
- <chapter 5 lecture is a scan with no text layer: reading will be slower>
- <titles that were guessed>
- <files not placed>

## What will be built

<one line: counts of lessons, quizzes, cards, TDs, TPs, cheatsheets and exam folders>
```

Rules for the table: `Title` is the lecture's own title, never invented. `examEligible` is `yes` when the
chapter has a TD or a TP. A cell says `no` when no file was found: this is what the builder uses to skip.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Sorting by file name only | Read the content (`npm run inbox`, then open scans) |
| Two lectures merged into one chapter | One lecture file set = one chapter, unless the user's notes say otherwise |
| Deleting or overwriting a source file | Move only. Report clashes |
| Inventing a chapter title | Use the lecture's title. If none, sentence-case the topic and list it as a guess |
| Starting to fill content | Stop at the plan. The user approves first |
| Treating a solution as a TD | A sheet with answers filled in is a `solution`; the matching blank sheet is the `td` |
