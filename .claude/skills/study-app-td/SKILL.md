---
name: study-app-td
description: Use when filling the TD (tutorial / exercise sheet, "travaux dirigés") of a study-app chapter (content/chapters/<slug>/td.mdx, or exam.mdx), when the user asks to "fill the TD", "copy the exercises", "write the solutions" or "explain the TD step by step" for a chapter. TD only, not lessons, quizzes, TP or cheatsheets.
---

# Study-app TD from an exercise sheet

## Module settings (edit these when you clone the template for a module)

**Settings file wins.** If `.claude/module.settings.json` exists (made by `npm run init`), read it first: `lang`, `widgets` (widget policy), `labFormat`, `examIdPattern`, `readingLevel`, `pieces`, `slugStyle` and `notes` there override the matching rows below. Missing keys keep the table values.

Defaults work for any module. In a clone, change only the right-hand column to fit the course;
the method below stays the same. Rules about the repo's locked zones live in `CLAUDE.md`.

| Setting | Value |
| --- | --- |
| Exercise sheet | `sources/<slug>/td/` (PDF or DOCX) |
| Given solutions | `sources/<slug>/solution/`, including `handwritten/` photos and scans (the main source when present) |
| Content language | `lang` in `content/module.config.ts` (default `en`). Keep the course's own term once in parentheses when it differs |
| Hints per exercise | 1 to 3, from vague to precise, never the result |
| Rounding | Follow the sheet; otherwise the course's convention, stated in the solution |
| Calculation tool | `python3 -I -c` (or the module's own tool) |
| Widget policy | `where useful` (default: only when Step 4 says so, zero is fine) or `every exercise` (each exercise gets at least one widget; a step calculator is the minimum) |


## Overview

Turn one exercise sheet into one `td.mdx` where every exercise is **copied faithfully, then solved so a
student who is lost can follow every step**. The goal is that studying is easy: statement, hints,
full step-by-step solution, final answer.

Solution source, in order of trust:
1. A solution in the repo folder (typed PDF, scan, handwritten photos): **main source**. Read it, follow
   its method and numbers, then explain it.
2. No solution: solve it yourself the way the course teaches it, with every step shown.

Read the repo's `CLAUDE.md` first: it holds the exact `td.mdx` format and the widget ritual.
(The `solve-td` skill makes a LaTeX PDF. This skill fills the website instead.)

## Inputs

- Chapter slug, its TD file (PDF/DOCX), its solution files if any (see Module settings, including
  `handwritten/` photos and scans), and the chapter's `lesson.mdx`.
- If a solution exists for only some exercises, treat each exercise on its own.

## Step 1. Read everything, including images

```bash
pdftotext -layout td.pdf -                    # statement words
pdftoppm -r 100 -jpeg td.pdf /tmp/<scratch>/t # every page as an image
pdfimages -list td.pdf                        # tables, graphs, trees drawn as images
```

- Look at every statement page image: tables, datasets, graphs and diagrams are part of the statement.
- Solutions that are scans or handwritten photos have no text: **view every page** (zoom with
  `pdftoppm -r 150` or `convert -resize`). Read digit by digit. Rotate if needed.
- Match each solution page to its exercise. Note pages you cannot read.

## Step 2. Exercise map (before writing)

One line per exercise and sub-question:

```
Ex1 (a) classify each case as type A or type B | solution: typed p2 | lesson 3.3
Ex2 (b) compute the total from the table | solution: none | needs: the sum formula, lesson 4.2
```

For each: data given, what is asked, solution source (file and page, or none), prerequisite concepts, and
whether a calculation needs a widget.

## Step 3. Write td.mdx

Format (from `CLAUDE.md`), exercises in the frontmatter:

```yaml
---
exercises:
  - id: total-cost
    title: Total cost of an order
    statement: |
      Copy of the exercise, with $math$ and tables.
    hints:
      - First nudge, no result.
      - Second nudge, names the formula.
    solutionSteps:
      - |
        **Recall.** What the step needs from the course.
      - |
        **Compute.** The step with numbers.
    finalAnswer: $T = 42.5$
---
```

### Statement: copy, do not paraphrase

- Keep the sheet's numbering, wording, data and numbers **exactly**. One exercise per entry, titles from
  the sheet. Sub-questions become a lettered list inside `statement`.
- Datasets become Markdown tables. Equations become LaTeX. A figure that holds data (graph, tree, table
  image) goes to `public/content/<slug>/` and is shown with `![alt](/content/<slug>/fig.png)`.
- Tidy the layout only. If the sheet is in another language than the module's `lang`, translate to simple
  words and keep the original word once in parentheses.
- Frontmatter `id` is kebab-case, unique, stable (it is a deep link).

### Hints (new, always)

- 1-3 hints per exercise, ordered from vague to precise. Hint 1 names the idea, hint 2 names the formula
  or method, never the result. A student should be able to unstick without opening the solution.

### Solution steps: detailed, never summarised

- Every step starts with a bold short title: `**Title.** content`.
- **One action per step.** Never skip a line of algebra or arithmetic. Show the formula, then the formula
  with the numbers put in, then the result.
- **Recall before use.** If a step uses a concept or formula from the course, open the solution with a
  `**Recall.**` step: one or two lines and a pointer ("see lesson 4.2"). Do not assume memory.
- **Say why**, not only what: "We use base 2 because the result is measured in bits."
- Simple words in the module's language, short sentences, bullets inside a step when listing. Technical terms from the course
  stay, with a plain explanation the first time.
- Sub-questions: each gets its own labelled steps (`**(a) ...**`).
- When there is a solution file:
  - Follow its method and its numbers. Re-derive each step yourself and fill in what it skips
    (handwritten solutions skip lines). Explain every jump.
  - If its result disagrees with your own recomputation, **do not silently pick one**: use the solution's
    method, and flag it in the report with the page, both values and which you think is right.
- Close the solution with a `**Check.**` step when a quick sanity check exists (probabilities sum to 1,
  units, sign, a second method, reasonable range).
- `finalAnswer`: the result only, with units or class names. It must equal the last step.

### Calculations

- Compute every number with a tool (`python3 -c`), never in your head. Keep full precision, round only
  at the end, and say the rounding used in the course.
- Intermediate numbers in a table, one row per step, when there are many (partial sums, probabilities,
  group averages).

## Step 4. Interactive visualisations (when a calculation needs more than text)

Ask per exercise: **would stepping through or changing a value show something a table of numbers
cannot?** Build a widget when the exercise has:

| Build when | Examples |
|---|---|
| An algorithm that iterates | rounds of a method, a search, gradient steps |
| A geometric idea | distances, a boundary between regions, a fitted line over points |
| A quantity that depends on a split or threshold | a mean on each side of a cut-off, a gain |
| A parameter whose change flips the answer | a threshold, a number of groups, a rate |
| A count-based metric | a table of counts to rates (accuracy, error rate) |

Do not build one for: simple arithmetic, definitions, a single formula plug-in (a table is clearer).

Rules:
- Use the **exercise's own data** and numbers, so the widget ends on the same answer as the solution.
- Place it inside the relevant `solutionSteps` entry, on its own line after a blank line, in the `|` block.
- Reuse a widget from `components/interactive/registry.ts` if one fits (earlier chapters, other TDs).
- New widget: follow the widget ritual in `CLAUDE.md` exactly (one file, typed `<Name>Props`,
  deterministic, offline, tokens only, registered). Build on `components/interactive/lib/`.
- Explain it in 1-2 sentences above it: what to move and what to notice.
- Widget policy `where useful`: zero widgets is a valid answer for a TD. Say so in the report.
- Widget policy `every exercise`: every exercise gets at least one. When the exercise has no iteration or geometry,
  build a **step calculator** (the exercise's numbers, one step per click, ending on the final answer).

## Step 5. Check, then report

1. Map check: every exercise and sub-question has a statement, hints, steps and a final answer. Compare
   statement numbers with the sheet one by one.
2. Re-run every calculation and compare with `finalAnswer`.
3. Walk each solution as a student who forgot the course: is any step a jump? Add the missing step.
4. YAML pitfalls: use `|` block scalars, single backslashes inside them, quote any plain string that
   starts with `` ` `` or contains `: `. In `"double-quoted"` YAML double the backslashes.
5. `npm run typecheck && npm run validate && npm run build`. Fix every error.
6. Open the TD page in a browser (Playwright): check every statement table and figure, hints reveal one by
   one, "Show solution" works, math renders, every widget works. Screenshot widgets. Stop the server.
7. Report, short:
   - Exercises count, and the solution source for each (typed / handwritten page / scan / mine).
   - Disagreements between a given solution and my recomputation.
   - Pages or digits I could not read for sure: quote and ask.
   - Widgets built or reused, and where. Or "none" and why.
   - Anything in the sheet I changed beyond layout (translation, fixed typo).

## Common mistakes

| Mistake | Fix |
|---|---|
| Paraphrasing the statement | Copy wording, data and numbers exactly. |
| A solution that says "we get 42.5" | Show formula, numbers in, result. |
| Skipping the solution file because "I can solve it" | The given solution is the main source. Read it first. |
| Trusting handwriting without looking | View every page, digit by digit. |
| Silently fixing a solution's error | Flag it in the report with both values. |
| Assuming the student remembers the formula | Add a `**Recall.**` step with a lesson pointer. |
| Hints that give the answer | Hints name the idea, never the result. |
| Mental arithmetic | Compute with a tool. |
| A widget for a plain plug-in | Use a table. Widgets are for iterations, geometry, splits, parameters. |
| A widget with made-up data | Use the exercise's data so it matches the answer. |
| Unquoted YAML breaking the build | Block scalars, quote `: ` strings, `npm run validate`. |
| Leaving the TD placeholder with TODO comments | Replace the `# TODO` comment when the exercises are filled. |
