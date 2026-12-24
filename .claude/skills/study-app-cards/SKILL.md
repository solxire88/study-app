---
name: study-app-cards
description: Use when writing the flashcards of a study-app chapter (content/chapters/<slug>/cards.json) from a course lecture and its finished lesson, or when the user asks to "make the cards", "flashcards for chapter N" or "fill cards.json". Cards only, not lessons, quizzes, TD, TP or cheatsheets.
---

# Study-app flashcards from a lecture

## Module settings (edit these when you clone the template for a module)

**Settings file wins.** If `.claude/module.settings.json` exists (made by `npm run init`), read it first: `lang`, `widgets` (widget policy), `labFormat`, `examIdPattern`, `readingLevel`, `pieces`, `slugStyle` and `notes` there override the matching rows below. Missing keys keep the table values.

Defaults work for any module. In a clone, change only the right-hand column to fit the course;
the method below stays the same. Rules about the repo's locked zones live in `CLAUDE.md`.

| Setting | Value |
| --- | --- |
| Sources | Lecture in `sources/<slug>/lecture/`, finished `lesson.mdx` and `cheatsheet.mdx` of the chapter |
| Content language | `lang` in `content/module.config.ts` (default `en`) |
| Cards per chapter | 10 to 25 |
| Card kinds | Definition, formula, distinction, process step, "when to use" (in this order of preference) |

## Overview

Turn one chapter into one `cards.json` for the module-wide **Cards** page. A card is one fact the student
must recall without help. The page mixes the cards of every chapter in the learner's deck, so each card
must make sense **on its own**, without the chapter around it.

The lecture is the source of truth. Never write a card the course does not support.

## Inputs

- Chapter slug, its `lecture` files, and its finished `lesson.mdx` (write the lesson first if empty).
- The finished `cheatsheet.mdx` if it exists: its formulas are card material.

## Step 1. Pick what deserves a card

From the lesson, list per `##`:

- Definitions of key terms.
- Formulas the student must write from memory.
- Distinctions (X vs Y) the course draws.
- Steps of a method, in order.
- "When do you use X?" and "Why does X work?" questions.

Skip anything that is only context, history, or too long to recall in one breath.

## Step 2. Write each card

| Part | Rule |
| --- | --- |
| `id` | Required, kebab-case, unique in the file, names the topic (`sigmoid-range`). Saved progress is keyed by it, so **never rename or reuse an id** after the module ships. |
| `front` | One question or cue. Self-contained: name the concept, not "it" or "the previous step". |
| `back` | The shortest correct answer. One to three lines. Math in `$...$`. |
| `tags` | Optional short labels. |

Rules: one idea per card, no "list everything" cards, no yes/no cards, no two answers on one card.
No emoji, difficulty labels or points. Keep the course's own terms.

## Step 3. JSON rules

- Strict schema (`CLAUDE.md`): keys `id`, `front`, `back`, `tags` only.
- Strings are MDX. In JSON **double every backslash**: `"$\\frac{1}{2}$"`.
- Write the file with `python3 json.dump(..., ensure_ascii=False, indent=2)`.

## Step 4. Check, then report

1. Every fact on a card is provable from the lecture. Compute any number with a tool.
2. Each front makes sense alone in a mixed deck.
3. `npm run validate && npm run build`.
4. Open `/cards` in a browser (Playwright): start a round, flip a card, check that math renders.
5. Report, short: card count per `##`, topics left without a card, any card you are unsure of (quote the page).

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Front says "it" or "this step" | Name the concept. |
| Back is a paragraph | Cut to the shortest correct answer. |
| Renamed id after release | Keep ids stable. Add a new card instead. |
| Card copied from a quiz verbatim | Rewrite as a recall cue. |
| Single backslash in JSON | Double it, or build the file with `json.dump`. |
