---
name: study-app-cheatsheet
description: Use when filling the cheatsheet of a study-app chapter (content/chapters/<slug>/cheatsheet.mdx) from its finished lesson and lecture, or when the user asks to "make the cheatsheet", "summary sheet", "formula sheet" or "revision card" for a chapter. Cheatsheets only, not lessons, quizzes, TD or TP.
---

# Study-app cheatsheet from a chapter

## Module settings (edit these when you clone the template for a module)

**Settings file wins.** If `.claude/module.settings.json` exists (made by `npm run init`), read it first: `lang`, `widgets` (widget policy), `labFormat`, `examIdPattern`, `readingLevel`, `pieces`, `slugStyle` and `notes` there override the matching rows below. Missing keys keep the table values.

Defaults work for any module. In a clone, change only the right-hand column to fit the course;
the method below stays the same. Rules about the repo's locked zones live in `CLAUDE.md`.

| Setting | Value |
| --- | --- |
| Sources | Lecture in `sources/<slug>/lecture/`, finished `lesson.mdx`, optional chapter `td.mdx` |
| Extra summary sheets | `sources/<slug>/summaries/` (optional): a second view of what the professor stresses; never copy wording or errors |
| Content language | `lang` in `content/module.config.ts` (default `en`). Keep the course's own term once in parentheses when it differs |
| Size | At most one screen per topic, about 15 to 25% of the lesson's word count |
| Components | Built-in only: `Formulas`/`Formula`, `Cards`/`Card`, `Note` |


## Overview

Turn one chapter into one `cheatsheet.mdx`: the page a student opens the night before the exam. It holds
**only what must be remembered**: formulas, definitions, steps of algorithms, comparisons and traps. No
explanations, no examples longer than one line.

The lecture is the source of truth, the lesson is the map. A cheatsheet repeats nothing the course does
not say, and misses no formula the course gives.

Read the repo's `CLAUDE.md` first: it holds the components and their exact syntax.

## Inputs

- Chapter slug, its finished `lesson.mdx`, and the lecture (PDF/PPTX) to check formulas against.
- Optional: files in `sources/<slug>/summaries/` or other summary sheets the user gave (HTML cheat sheets). Use them as a
  second source of what the professor stresses. Do not copy their wording or their errors.
- Optional: the chapter's TD, to add the exam-style calculation recipes it trains.

## Step 1. Harvest

Read the lesson section by section and list, per `##`:

- **Formulas**: every equation the lecture states, with its symbols.
- **Definitions**: terms the exam asks to define, one line each.
- **Processes**: algorithm steps and method lists, in order.
- **Comparisons**: X vs Y pairs, taxonomies, "when to use which".
- **Traps**: where students lose points (units, sign, base of a log, order of operations, a look-alike term).
- **Calculation recipes**: the exact method for a computation the TD or exam asks.

Check every formula against the lecture page image, not the text dump. Garbled math is read from the image.

## Step 2. Choose components

Use only the built-in components (no import, see `CLAUDE.md`):

| Content | Component |
|---|---|
| Equations | `<Formulas title="..."><Formula label="..." tex="..." /></Formulas>` |
| Definitions, lists, steps, comparisons | `<Cards><Card title="...">markdown</Card></Cards>` |
| A trap or one rule to never forget | `<Note tone="warning" title="Traps">...</Note>` (plain `<Note>` for other remarks) |

- `tex="..."` takes TeX with single backslashes, exactly as in LaTeX.
- Group by topic, in the lesson's order. A `<Formulas>` block then a `<Cards>` block per topic.
- Names the exam uses stay (the course's terms, kept in the module's language, with the slide's original
  word once in parentheses when it differs).
- A comparison of 3+ properties becomes a Markdown table inside a `Card` (it spans the full width on its own).
- Give every `Formulas`, `Card` and `Note` a short, unique `title`: they feed the "On this page" list.

## Step 3. Write it

Quality bar:

| Do | Instead of |
|---|---|
| One line per item, bullets, fragments | Sentences and paragraphs |
| Label every formula with its name; define each symbol once in the label or a line under it | A bare equation |
| Numbered steps for each algorithm, 3-7 steps | Prose |
| A one-line numeric example only when the formula is easy to misuse | Worked examples (those belong to TD) |
| "When to use" next to each method | Methods with no use case |
| Order by how often the exam asks | Lecture order for its own sake |

Size: **at most 1 screen per topic**, about 15-25% of the lesson's word count. If longer, cut explanations,
not formulas.

Every formula, definition and algorithm named in the lesson's main sections appears, or is reported as
left out on purpose. Nothing is added that the course does not say. Additions go in a `<Note title="Not in the
slides">` and are reported.

## Step 4. Check, then report

1. Coverage: walk the harvest list. Every formula and definition is on the sheet or reported.
2. Re-read each formula against the lecture image: symbols, indices, signs, log base, limits.
3. A number in an example? Compute it with a tool.
4. `npm run typecheck && npm run validate && npm run build`. Fix every error.
5. Open the page in a browser (Playwright): formulas render, no raw `\` or `$` visible, cards do not
   overflow at phone width (resize to ~390px), dark mode readable. Screenshot, then stop the server.
6. Report, short:
   - Count of formulas, cards, notes.
   - Lesson items left off on purpose.
   - Any formula not 100% readable: quote it with the page and ask.
   - Additions beyond the slides.

## Common mistakes

| Mistake | Fix |
|---|---|
| Copying the lesson in shorter form | A cheatsheet is for recall: formulas, steps, traps. |
| Formula with no symbol meaning | Say what each symbol is. |
| Formula taken from a garbled text dump | Read it from the page image. |
| Dropping a formula because it looks minor | The harvest list decides. Report if left out. |
| Escaping backslashes twice in `tex=""` | JSX strings take single backslashes. |
| Long explanatory Cards | One line per item. Details live in the lesson. |
| Emoji, colour tricks, difficulty labels | Not allowed in this repo. |
| Leaving the placeholder text in the file | Replace it fully when filled. |
