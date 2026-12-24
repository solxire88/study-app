---
name: study-app-quiz
description: Use when writing the quiz of a study-app chapter (content/chapters/<slug>/quiz.json) from a course lecture and its finished lesson, or when the user asks to "make the quiz", "write questions for chapter N" or "fill quiz.json". Quizzes only, not lessons, TD, TP or cheatsheets.
---

# Study-app quiz from a lecture

## Module settings (edit these when you clone the template for a module)

**Settings file wins.** If `.claude/module.settings.json` exists (made by `npm run init`), read it first: `lang`, `widgets` (widget policy), `labFormat`, `examIdPattern`, `readingLevel`, `pieces`, `slugStyle` and `notes` there override the matching rows below. Missing keys keep the table values.

Defaults work for any module. In a clone, change only the right-hand column to fit the course;
the method below stays the same. Rules about the repo's locked zones live in `CLAUDE.md`.

| Setting | Value |
| --- | --- |
| Sources | Lecture in `sources/<slug>/lecture/`, finished `lesson.mdx` of the chapter |
| Exam style samples | `sources/<slug>/exams/` (optional). Copy the style only, never a question |
| Content language | `lang` in `content/module.config.ts` (default `en`). Keep the course's own term once in parentheses when it differs |
| Questions per `##` section | 3 to 5 (a typical chapter has 12 to 25) |
| Choices per question | 3 or 4, one correct |
| Question mix | Distinction, application, calculation, process or order, recall (in this order of preference) |


## Overview

Turn one chapter into one `quiz.json` that **checks the student understood the lecture**: every question
has one sure answer taken from the course, wrong choices a student could really believe, and a short
explanation that points back to the lesson.

The lecture is the source of truth. The lesson is the map. Never test what the course does not say.

Read the repo's `CLAUDE.md` first: it holds the strict `quiz.json` schema.

## Inputs

- Chapter slug. Its `lecture` PDF/PPTX and its finished `lesson.mdx` (write the lesson first if empty).
- Optional: past exams in `sources/<slug>/exams/`. Use them only to copy the **style** of questions (what the
  professor asks, how they phrase it), never to copy questions.

## Step 1. Build the question map

Read `lesson.mdx` section by section and check each claim against the lecture text (the lesson may
have a mistake). List, per `##`:

- Definitions and terms worth recognising.
- Distinctions the course makes (X vs Y, two families of cases, before vs after).
- Processes and orders (steps of a method, steps of an algorithm).
- Formulas and calculations the exam asks for (with the numbers worked out).
- Facts and numbers stated in a figure (read them from the image).
- Named algorithms and what each is used for.

Skip: history, motivation, applications that are only context, anything in a "Not in the slides" note.

## Step 2. Choose question count

- About **3-5 questions per `##` section**, scaled to its teaching content. Typical chapter: 12-25.
- Every definition, distinction, process and formula in the map gets at least one question.
- Mix kinds, in this order of preference:
  1. **Distinction**: "Which of these is an example of X, not Y?"
  2. **Application**: a small scenario, "A team has this situation and this goal. Which method fits?"
  3. **Calculation**: small numbers, one clean result, worked in the explanation.
  4. **Process / order**: "What is the step after the second one?"
  5. **Recall**: a definition, only for the key terms.
- Use the lecture's own example data when it has one.

## Step 3. Write each question

| Part | Rule |
|---|---|
| `id` | kebab-case, unique, names the topic: `method-step-after-measuring` |
| `prompt` | One question, one idea, simple English. No negatives ("which is NOT") unless the contrast is the point, then put NOT in bold. |
| `choices` | 3 or 4. Same length and style. Each wrong choice is a real misconception, a neighbouring concept or a plausible number (a sign error, a swapped term), not a joke. |
| `answerIndex` | One correct choice only. Spread the correct position across 0..n-1 over the quiz. |
| `explanation` | Always write it. 1-2 sentences: why the answer is right, and why the tempting wrong one fails. Name the lesson section: "See 3.3." |

Never use: "all of the above", "none of the above", "both A and B", trick wording, two defensible answers,
questions answerable without knowing the course, difficulty labels, points or streaks.

Calculations: compute with a tool (`python3 -c`), do not do it in your head. Show the steps in the
explanation. Round as the course does.

Figures: a prompt is MDX, so `![alt](/content/<slug>/fig.png)` works when the question is about a
figure already in the lesson. Use sparingly.

## Step 4. JSON and MDX rules

- Strict schema (`CLAUDE.md`): keys `id`, `prompt`, `choices`, `answerIndex`, `explanation` only.
- Strings are MDX: math with `$...$`. In JSON **double every backslash**: `"$\\frac{1}{2}$"`.
- Keep `answerIndex` 0-based and in range.
- Write the file with a script or `python3 json.dump(..., ensure_ascii=False, indent=2)` so quotes and
  backslashes are always valid.

## Step 5. Check, then report

1. Each map line is covered by at least one question, or listed as left out.
2. Per question, ask: is the key sure from the lecture? Are two choices both defensible? Fix or drop.
3. Position spread: count `answerIndex` values. No value above ~40%.
4. `npm run validate && npm run build`. Fix every error.
5. Open the quiz page in a browser (Playwright), answer one question right and one wrong, check that math
   and images render and the explanation shows.
6. Report, short:
   - Question count per `##`.
   - Map items left without a question, and why.
   - Any answer you are not 100% sure of: quote the slide page and ask.

## Common mistakes

| Mistake | Fix |
|---|---|
| Questions from your general knowledge | Every key must be provable from the lecture. |
| Absurd distractors | Use the misconception a tired student would pick. |
| Correct choice always longest or always first | Balance length and position. |
| Explanation says only "Correct" | Say why, and point to the lesson section. |
| Unchecked arithmetic | Compute with a tool, show the steps. |
| One topic hogging the quiz | Follow the per-section count. |
| Single backslash in JSON | Double it, or build the file with `json.dump`. |
| Copying an exam question | Imitate its style only. |
