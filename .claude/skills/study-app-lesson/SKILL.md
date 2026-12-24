---
name: study-app-lesson
description: Use when turning a course lecture (PDF or PPTX slides, "cours", lecture notes) into the lesson of a study-app chapter (content/chapters/<slug>/lesson.mdx), or when the user asks to "fill the lesson", "convert course N", or rewrite a lecture in simple words with interactive examples. Lessons only, not quizzes, TD, TP or cheatsheets.
---

# Study-app lesson from a lecture

## Module settings (edit these when you clone the template for a module)

**Settings file wins.** If `.claude/module.settings.json` exists (made by `npm run init`), read it first: `lang`, `widgets` (widget policy), `labFormat`, `examIdPattern`, `readingLevel`, `pieces`, `slugStyle` and `notes` there override the matching rows below. Missing keys keep the table values.

Defaults work for any module. In a clone, change only the right-hand column to fit the course;
the method below stays the same. Rules about the repo's locked zones live in `CLAUDE.md`.

| Setting | Value |
| --- | --- |
| Lecture source | `sources/<slug>/lecture/` (PDF or PPTX) |
| Content language | `lang` in `content/module.config.ts` (default `en`). Keep the course's own term once in parentheses when it differs |
| Reading level | Simple words, short bullets. Raise or lower it for the audience |
| Lesson size | 0.8x to 1.3x of the lecture's teaching text |
| Left out on purpose | Title page, footers, logos, page numbers, grading scheme, bibliography |


## Overview

Turn one lecture into one `lesson.mdx` that says **everything the lecture says, nothing much more**, in
simple words (in the module's language), as short bullets, with an interactive widget only where moving something teaches better
than reading.

The lecture is the contract: same content, same order, about the same size. Simpler words, not more words.

Read the repo's `CLAUDE.md` first: it holds the lesson format, the widget ritual and the locked zones.
This skill adds the method and the quality bar on top of it.

## Inputs

- The lecture file (PDF / PPTX), by default in `sources/<slug>/lecture/`, and the target chapter slug. If either is unclear, ask.
- The study-app repo with that chapter already created (`npm run new-chapter`).

## Step 1. Read the whole lecture, text AND pages

Text extraction alone loses diagrams, tables drawn as shapes, and formulas.

```bash
pdftotext -layout lecture.pdf /tmp/<scratch>/lecture.txt        # the words
pdftoppm -r 50 -jpeg lecture.pdf /tmp/<scratch>/p               # every page as an image
montage /tmp/<scratch>/p-*.jpg -geometry 480x270+3+3 -tile 3x4 /tmp/<scratch>/sheet.jpg   # contact sheets
pdftoppm -r 120 -jpeg -f N -l N lecture.pdf /tmp/<scratch>/zN   # zoom any page with a diagram or formula
```

- Look at every page image. Zoom every page whose text output is short, garbled or missing (diagrams,
  formulas, figure-only slides).
- Garbled math such as `𝑁𝑁𝑢𝑢𝑢𝑢` means the formula is an image or odd font: read it from the zoomed page.
- Note gaps in the page numbering (missing slides) to report later.

## Step 1b. Figure inventory (REQUIRED, before writing)

Text extraction never shows charts, diagrams or table-images. A caption such as "Figure 1 shows..." is
a sign the lecture holds a figure: it is content, not decoration.

```bash
pdfimages -list lecture.pdf                 # embedded images, per page (page column)
pdfimages -png -f N -l N lecture.pdf out/p  # extract the ones on page N
```

- Embedded images with a soft mask (`smask` row) come out transparent or black: composite on white
  (`convert img.png smask.png -compose CopyOpacity -composite -background white -flatten out.png`).
- Vector figures (drawn shapes, not embedded) do not show in `pdfimages`. Find them in the page images
  and crop a 200 dpi render: `pdftoppm -r 200 -png -f N -l N ...` then `convert -crop WxH+X+Y`.
- View every extracted or cropped file before using it. Check that the crop is complete.

Write one line per figure in the coverage list and give it exactly one class:

| Class | Applies to | Lesson gets |
|---|---|---|
| **Rebuilt** | flows, taxonomies, small tables the lesson can state fully as text | list / table / widget, nothing lost |
| **Shown** | charts, Venn and cycle diagrams, pipelines, trees, data tables, any figure the slide refers to by name | the image in `public/content/<slug>/` with alt text, plus its key numbers in a bullet |
| **Decorative** | photos, app screenshots, logos that only illustrate | nothing, but name it in the report with its page |

When unsure between Shown and Decorative, choose Shown. Decorative is never allowed for a figure that the
text refers to ("Figure 1", "see diagram", "the chart") or that carries numbers.

## Step 2. Build the coverage list before writing

Write a scratch list, one line per thing the lecture teaches, with its page number:

```
p9  three key terms: 3 definitions
p12 the method: 6 steps, each with its 1-3 duties
p18 diagram: the full process (input -> stage A -> stage B -> stage C -> output)
p22 two families of cases: A vs B (named only)
```

Every term, definition, list item, table row, diagram, example, application and named algorithm gets a
line. This list is the "do not skip anything" check in Step 5.

**Teaching content is never skipped.** Only non-teaching content may be left out: title page, footers,
logos, page numbers, the grading scheme, the bibliography. List what you left out in the report so the
user can put it back.

## Step 3. Write lesson.mdx

### Structure

- One `##` per main section of the lecture, in the lecture's order and with its numbering
  (`## 2. Data mining`). One `###` per subsection. No `#` h1.
- Frontmatter:
  - `objectives`: the lecture's own objectives slide if it has one, otherwise one line per `##`.
  - `prerequisites`: only if the lecture states or clearly assumes them.
  - `tldr`: 1-2 sentences.
  - `readingMinutes`: lesson words / 200, rounded up.

### Writing style

| Do | Instead of |
|---|---|
| Bullets, at most 2 short sentences each | Paragraphs |
| Everyday words: "uses", "groups", "guess" | "leverages", "partitions", "infer" |
| Keep the course's technical term, then say it plainly: **Throughput**: how much data a link carries per second. | Dropping the term (the exam uses it) |
| A table for any comparison or list of properties | Long parallel bullets |
| A numbered list for any process or algorithm | Prose describing steps |
| `$...$` / `<MathBlock>` for every formula | Pasted equation images |
| Write in the module's language (`lang`). If the slide uses another language, translate and keep the original word once in parentheses: reliable (*fiable*) | Leaving untranslated slide text |

Example, slide text to lesson:

> Slide: "A router is a network device that forwards data packets between computer networks, using
> addressing information to choose the next hop towards the destination."

```mdx
- **Router**: a device that passes data packets from one network to another.
- It reads the destination address to choose the next hop.
```

### Diagrams and figures

- Rebuild a diagram as a numbered list (flows), a table (comparisons, taxonomies), or a widget (Step 4).
- Follow the figure classes of Step 1b. Charts, diagrams, pipelines, trees and data tables are **Shown**:
  put the image in `public/content/<slug>/` (reference `/content/<slug>/name.png`) with descriptive alt
  text, placed where the lecture shows it.
- A Shown chart also gets a bullet with its message and key numbers read from the image.
- A purely decorative photo or app screenshot gets at most one bullet saying what it shows.
- Never cite a figure ("Figure 1 of the slides") without showing it. The reader has no slides.
- If the figure text is in another language, say so in the alt text and keep the original labels.

### Size

The lesson is about the size of the lecture: body word count within **0.8x to 1.3x** of the lecture's
teaching text (count with `wc -w` on the extracted text minus boilerplate). Over 1.3x means you explained
beyond the course: cut. Under 0.8x usually means something was skipped: check the coverage list.

### Additions

Same content as the lecture. One exception: when the lecture **names** something without explaining it
and the lesson cannot be understood without it, add one short bullet inside
`<Note title="Not in the slides">...</Note>`, so the student knows the professor did not say it. Keep
these rare and list each one in the report.

## Step 4. Decide on an interactive example, section by section

For each `##` / `###`, answer: **would changing a value or stepping through it show something that a
table or list cannot?**

| Build a widget when the section has | Examples | No widget for |
|---|---|---|
| A process that runs in steps | an algorithm iteration, a pipeline, a protocol exchange | Definitions, vocabulary |
| A parameter whose effect matters | a rate, a threshold, a window size, a tolerance | Lists of properties or applications |
| A geometric or numeric idea | distances, a boundary between regions, a curve | History, motivation, context |
| A calculation the exam asks for | a subnet mask, a probability, a loan payment | Anything a table already shows clearly |

Rules for widgets:
- Use the lecture's own example data when it has one (its table, its numbers).
- Small: one idea per widget, a few controls, explained in 1-2 bullets right above it.
- Check `components/interactive/registry.ts` first: reuse a widget from an earlier chapter if one fits.
- Follow the widget ritual in `CLAUDE.md` exactly (one file, typed props, deterministic, offline, design
  tokens, register it). Build on `components/interactive/lib/` (`WidgetFrame`, `Slider`, `Button`,
  `Segmented`, `Stat`, `LiveTex`, `TexPanel`).
- A conceptual lecture may need zero widgets. Zero is a valid answer: say so in the report.

## Step 5. Check, then report

1. Walk the coverage list: every line must map to a place in the lesson. Fix any miss.
2. Dangling references: `grep -niE "figure|diagram|chart|graph|slide|above|below|shown|picture" lesson.mdx`.
   For every hit, confirm the reader can see what it refers to inside the lesson. Fix or reword.
3. Figure inventory: every **Shown** figure is referenced in the lesson; count `![` lines against it.
4. Word count against the 0.8x-1.3x band.
5. `npm run typecheck && npm run validate && npm run build`. Fix every error.
6. Look at the built page, not just the build: serve `out/` locally (`npx serve out -l <port>`),
   open the chapter in a browser (Playwright) and screenshot each image and each widget. A figure that
   returns 200 can still be cropped wrong or unreadable. Stop the server afterwards.
7. Report to the user, short:
   - Coverage: each `##` with the pages it covers.
   - Figures: each one with page and class (rebuilt / shown / decorative). List every decorative figure
     skipped so the user can ask for it.
   - Left out (non-teaching) and missing pages in the lecture.
   - Each "Not in the slides" addition.
   - Widgets built (or "none" and why), and where they are used.
   - Anything you could not read for sure (a blurry formula): quote it and ask.

## Common mistakes

| Mistake | Fix |
|---|---|
| Writing from the text extraction only | Diagram-only slides vanish. Read every page image. |
| A caption ("Figure 1 shows...") with no figure in the lesson | Extract the image, show it, give its numbers. Step 1b. |
| Calling a chart or diagram "decorative" to save effort | Only photos and app screenshots are decorative. |
| Trusting the build as proof figures are fine | Open the page and look (Step 5.6). |
| A short lesson that "covers the main ideas" | The coverage list decides, not your sense of what matters. |
| A long lesson with textbook explanations | The lecture is the scope. Cut to 1.3x. |
| A widget for a definition | Use a table. Widgets are for processes, parameters, geometry, calculations. |
| Garbled formula copied as-is | Read it from the zoomed page and rewrite it as LaTeX. |
| Fixing the engine to make a widget work | Stop and tell the user (CLAUDE.md locked zones). |
