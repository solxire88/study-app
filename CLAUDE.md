# Sílabo: rulebook

This repo is Sílabo, a reusable study-site template. Each clone holds **one university module**.
Filling a module means writing files in `/content`, and sometimes adding a widget in
`/components/interactive`. Nothing else.

## 1. The three zones

| Zone | Path | Status |
| --- | --- | --- |
| Engine | `/engine`, `/app`, `/scripts`, root config files, `CLAUDE.md`, `README.md` | **LOCKED.** Never edit when filling a module. |
| Built-in widgets | `components/interactive/builtin.ts` + the widget files it imports, `components/interactive/lib/` | **TEMPLATE-OWNED.** Never edit in a module clone. |
| Extension | `/components/interactive` (everything else, incl. `registry.ts`) | **EXTENSION ZONE.** Add widgets here, one per file. |
| Content | `/content` (+ `/public/content` for images) | **FILLED PER CLONE.** All module text lives here. |
| AI helpers | `/.claude` (agents and skills), `/sources` (course files) | **CLONE-OWNED.** Set up once, then tune per module. `update-engine` never touches them. |

`/app` only holds thin route files that re-export from `/engine`. It is part of the locked zone.

`npm run update-engine` overwrites the locked and template-owned files from the template repo, so any edit
made there in a clone is lost on the next update. Module-specific work belongs in `/content` and in your own
widgets.

If a task seems to need an engine change, stop and tell the user. Do not work around it inside `/engine`.

## 2. Hard rules (never)

- **Never edit `/engine`** (or `/app`, `/scripts`, `next.config.ts`, `package.json`) while filling a module.
- **Never edit `components/interactive/builtin.ts`** or the built-in widgets (`MathBlock`, `CodePlayground`,
  `StepReveal`) in a module clone. Need a variant? Make a new widget with a new name.
- **Never put two widgets in one file.** One widget per file in `/components/interactive`.
- **Never write untyped widget props.** Export a `<Name>Props` interface; no `any`.
- **Never make a widget non-deterministic or online.** No `fetch`, no CDN scripts, no analytics,
  no `Math.random()`/`Date.now()` in rendered output. Widgets must work offline.
- **Never deploy.** Build and run locally only; deployment is the owner's call.
- No emoji, no gradients, no difficulty labels, no gamification (streaks, points, badges).

## 3. Content layout

```
content/
  module.config.ts          # title, optional accent, chapter order
  exam.mdx                  # optional: exam exercises (same format as a TD)
  chapters/<slug>/
    lesson.mdx              # frontmatter + MDX body
    quiz.json               # STRICT: validated, build fails if wrong
    cards.json              # STRICT: flashcards for the global /cards deck
    td.mdx                  # optional exercises (frontmatter only + optional intro)
    tp.mdx                  # optional exercises
    cheatsheet.mdx          # formula cards and notes
```

Add a chapter with `npm run new-chapter <slug> "Chapter title"`. It stamps every file and adds the
chapter to `module.config.ts`. Slugs are kebab-case. Run `npm run validate` after each change.

Visibility rules:
- Lesson, quiz and cheatsheet always appear and show a placeholder when they are empty.
- `cards.json` feeds the module-wide `/cards` page (not a chapter tab). A chapter without cards is simply absent from the deck.
- TD/TP appear only when they contain at least one exercise. Delete the file or leave
  `exercises: []` to hide them.
- `/exam` lists `content/exam.mdx` plus the TD/TP exercises of chapters marked `examEligible: true`.

### module.config.ts

```ts
const config = {
  title: "Deep Learning",            // shown in sidebar and browser tab
  // accent: "#3D5AF1",              // optional: recolours the whole app (light and dark)
  // lang: "fr",                     // optional: content language, BCP 47 tag (default "en")
  chapters: [
    { slug: "nn-basics", title: "Neural Network Basics", examEligible: true },
    // new-chapter:insert            // keep this marker: new-chapter inserts above it
  ],
};
export default config;
```

### lesson.mdx

Every frontmatter field is optional. Each box is hidden when its field is absent.

```mdx
---
objectives:            # "Learning objectives" box (open by default)
  - Describe what a neuron computes.
prerequisites:         # "Prerequisites" box
  - "Linear algebra: dot products."
tldr: One or two sentences. Math allowed, $y = \sigma(Wx + b)$.
readingMinutes: 6      # shows "≈ 6 min read"
title: Optional override of the chapter title
---

## Section heading       <- every ## and ### feeds the right-hand table of contents

Markdown, GFM tables, $inline$ and $$display$$ math, and widgets.
```

Do not put an `# h1` in the body: the page renders the title itself.

### quiz.json (strict)

```json
{
  "questions": [
    {
      "id": "sigmoid-range",
      "prompt": "What is the range of the sigmoid?",
      "choices": ["$(0, 1)$", "$[0, \\infty)$"],
      "answerIndex": 0,
      "explanation": "Optional. Shown after answering."
    }
  ]
}
```

- `prompt` is required, `choices` needs at least 2 entries, and `answerIndex` is a 0-based integer
  within range. `id` (unique) and `explanation` are optional. No other keys are allowed.
- Strings are MDX, so math works. In JSON, **double every backslash**: `"\\frac{1}{2}"`.

### cards.json (strict)

```json
{
  "cards": [
    {
      "id": "sigmoid-range",
      "front": "Range of the sigmoid?",
      "back": "$(0, 1)$",
      "tags": ["activation"]
    }
  ]
}
```

- `id` (required, unique in the file, kebab-case), `front` and `back` (MDX strings, math works) are required.
  `tags` is optional. No other keys.
- **Never rename or reuse an `id` once the module ships**: the learner's progress and hidden cards are keyed by it.
- Each card must make sense alone, because `/cards` mixes the chapters the learner selects.
- The learner can hide cards, add their own and export a backup. All of that stays in the browser (localStorage);
  the content files are never changed by the app.
- In JSON, double every backslash, as in `quiz.json`.

### td.mdx / tp.mdx / exam.mdx

Exercises live in the frontmatter. Everything below the frontmatter is an optional MDX intro.

```mdx
---
exercises:
  - id: forward-pass          # optional, stable deep-link id (#forward-pass)
    title: Forward pass       # optional, defaults to "Exercise N"
    statement: |
      A neuron has inputs $x = (1, 2)$ ...
    hints:                    # optional, revealed one at a time
      - Start with $z = Wx + b$.
    solutionSteps:            # numbered on the right, hidden behind "Show solution"
      - |
        **Weighted sum.** $Wx = 0$.
      - |
        **Activation.** $y = \sigma(0.5) \approx 0.622$.
    finalAnswer: $y \approx 0.622$
---
```

- Start each step with a bold short title: `**Title.** content`.
- YAML quoting: use `|` block scalars for anything with `\` and keep backslashes single.
  In `"double-quoted"` YAML strings, backslashes must be doubled (`"\\frac"`). Wrap strings that
  start with `` ` `` or contain `: ` in quotes or a block scalar.

### cheatsheet.mdx

Built-in components (always available, no import):

```mdx
<Formulas title="Key formulas">
  <Formula label="Sigmoid" tex="\sigma(z) = \frac{1}{1 + e^{-z}}" />
</Formulas>

<Cards>
  <Card title="Definitions">
    - **Weight**: how much an input matters.
  </Card>
</Cards>

<Note title="Learning rate">Plain text or Markdown.</Note>
<Note tone="warning" title="Traps">Quiet high-contrast box for common mistakes.</Note>
```

Cards flow into columns, so short cards never leave gaps. A card that holds a table spans the full width by
itself; add `wide` to `<Card>` to force that for any card. Every titled `Formulas`, `Card` and `Note` appears in
the "On this page" list on the right.

In JSX attribute strings (`tex="..."`), write TeX exactly as in LaTeX, with single backslashes.

## 4. Widgets (extension zone)

Available tags in any MDX file:

| Tag | Props | Notes |
| --- | --- | --- |
| `<MathBlock tex label? />` | `tex: string`, `label?: string` | Server-rendered KaTeX, no JS shipped. |
| `<CodePlayground title?>` + fenced code | `code: string`, `title?: string` | JavaScript only. Editor loads lazily; code runs in a local Web Worker, 3 s limit. |
| `<StepReveal title?>` with `<Step title?>` children | `title?: string` | Reveals one step at a time. |

CodePlayground: put the code in a fenced block inside the tag. MDX strips indentation inside
`code={`...`}` template literals, and the engine turns a lone fenced child into the `code` prop.

````mdx
<CodePlayground title="Sigmoid">
```js
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
console.log(sigmoid(0));
```
</CodePlayground>
````

### Widget helpers and samples

- `components/interactive/lib/` (template-owned) holds helpers for building widgets, not widgets themselves:
  `WidgetFrame` (the titled card every interactive widget sits in; its body is a size container, so lay out
  with `@lg:`/`@xl:`/`@2xl:`, which works in a lesson and in a narrow solution panel), `Slider`, `Button`,
  `Segmented`, `Stat` (`Controls.tsx`), `LiveTex` (KaTeX for math that changes with state, loaded lazily),
  `TexPanel` (rows of live equations that reflow at narrow widths)
  and pure functions in `math.ts` (`scale`, `linspace`, `fmt`, `tex`...). Import them; do not copy them.
- `components/interactive/samples/` holds the sample module's demo widgets (`MatrixTransform`,
  `EigenExplorer`, `SortRace`, `BinarySearchTrace`, `PatternSwitcher`, `ClassDiagram`). They are registered between
  `// sample:start` and `// sample:end` in `registry.ts`; `reset-content` deletes the folder and those lines.
  Read them as worked examples of the ritual below.
- A widget works anywhere MDX does, including TD/TP/exam `solutionSteps` (an interactive solution):
  put the tag on its own line inside the `|` block scalar, after a blank line.

### Widget ritual (adding a new widget)

1. Create `components/interactive/<Name>.tsx`: **one widget per file**, PascalCase filename = component name.
2. Export `interface <Name>Props` with typed props (no `any`) and a JSDoc usage comment at the top.
3. Add `"use client"` only if it needs state/effects. Prefer server-rendered widgets.
4. Keep it deterministic and offline: no network, no randomness, no time-dependence.
   Heavy libraries load lazily (`next/dynamic` with `ssr: false` and/or IntersectionObserver).
5. Style with the design tokens only (`bg-accent-soft`, `text-muted-foreground`, `border`, `rounded-xl`...).
   No hard-coded colours, which would break dark mode and the accent knob.
   Touch targets ≥ 44px; `aria-label` on icon-only buttons.
   Wrap the widget in `WidgetFrame`, or put `data-widget` on its outer element, so the app's keyboard shortcuts
   ignore keys pressed inside it.
6. Register it: import it in `components/interactive/registry.ts` and add one line to `registry`.
   Engine components (`Formulas`, `Formula`, `Cards`, `Card`, `Note`) win name clashes, so pick another name.
7. Use it in MDX, then run `npm run typecheck && npm run validate && npm run build`.

## 5. Converting course material (PDF / PPTX / DOC) to MDX

1. **Extract** the text first; never invent content. PDF: `pdftotext -layout file.pdf -`. PPTX/DOCX:
   unzip and read `ppt/slides/*.xml` / `word/document.xml`, or use `pandoc file.docx -t gfm`.
   Note slide/page numbers so the owner can check the result.
2. **Map** the material to files:
   - Lecture slides/notes → `lesson.mdx`. One `##` per major topic, `###` for subtopics.
     Objectives, prerequisites and TL;DR go in the frontmatter.
   - Exercise sheets (TD) / lab sheets (TP) → `td.mdx` / `tp.mdx`: one entry per exercise;
     split given solutions into `solutionSteps` and put the result in `finalAnswer`.
   - Past exams → `exam.mdx`.
   - Formula sheets/summary slides → `cheatsheet.mdx` (`<Formula>` cards plus `<Card>` lists).
   - Check-your-understanding questions → `quiz.json`. Every question needs a sure answer key.
3. **Math**: rewrite equations as LaTeX (`$...$` inline, `<MathBlock>` or `$$...$$` for display).
   Do not paste equation images.
4. **Language**: keep the course's language and set `lang` in `module.config.ts` to match (e.g. `"fr"`):
   it drives the screen-reader voice and hyphenation. UI labels are English and stay in the engine.
5. **Keep it short**: bullet points and short paragraphs. Drop slide boilerplate (titles, page numbers, logos).
6. **Images**: put them in `public/content/<slug>/` and reference them as `/content/<slug>/fig.png` with alt text.
7. Run `npm run validate`, then `npm run dev`, and read every converted page once.

## 5b. AI helpers: agents and skills

`.claude/` holds one skill and one agent per content type. They follow the rules above and add the method:
read the source, map what it covers, write the file, run the checks, look at the page in a browser.

| Content | Skill | Agent (one chapter per run) | Reads from `sources/<slug>/` |
| --- | --- | --- | --- |
| `lesson.mdx` | `study-app-lesson` | `study-app-lesson-writer` | `lecture/` |
| `quiz.json` | `study-app-quiz` | `study-app-quiz-writer` | `lecture/`, `exams/` (style only) |
| `cards.json` | `study-app-cards` | `study-app-cards-writer` | `lecture/` |
| `td.mdx` | `study-app-td` | `study-app-td-writer` | `td/`, `solution/` |
| `tp.mdx` | `study-app-tp` | `study-app-tp-writer` | `tp/` |
| `cheatsheet.mdx` | `study-app-cheatsheet` | `study-app-cheatsheet-writer` | `lecture/`, `summaries/` |
| `exam.mdx` | `study-app-exam` | `study-app-exam-writer` (one exam folder or all) | `sources/exams/` |
| the whole module | `study-app-module` | `study-app-module-builder` (runs the rows above for every chapter, then the exam) | all of `sources/` |
| LaTeX PDF of a TD | `solve-td` | none | `td/`, `lecture/` |
| sort `sources/inbox/`, write `sources/PLAN.md` | `study-app-intake` | `study-app-intake` | `sources/inbox/` |
| check the filled module, write `sources/REVIEW.md` | `study-app-review` | `study-app-reviewer` (report only) | `sources/`, `content/` |

Module settings (language, widget policy, lab format, id pattern, parallel) live in `.claude/module.settings.json`,
written by `npm run init`; it overrides the "Module settings" block of each skill. The slash command `/fill-module`
runs the whole pipeline: intake, plan (you approve), module builder, reviewer. `npm run status` shows progress.
`npm run update-helpers` pulls newer skills, agents and commands from the template (never your settings file).

To fill everything in one go, run `study-app-module-builder` once (after `reset-content`, with the course files in
`sources/`). It is resumable: filled files are skipped.

Order per chapter: lesson first, then quiz, cards, TD, TP and cheatsheet (they read the finished lesson).
Each skill starts with a "Module settings" block: edit it in a clone to match the course (folders, language,
lab format). Keep the method below it. Agents never edit the locked zones, deploy, commit or push.

Other coding agents: `AGENTS.md` points here, and `PIPELINE.md` is the `/fill-module` pipeline without
Claude Code features (no slash command, subagents or `AskUserQuestion`). The skills are plain Markdown.

## 6. Commands

```bash
npm install
npm run dev            # http://localhost:3000
npm run validate       # schema-check /content (also runs before every build)
npm run typecheck
npm run build          # static export to /out; fails loudly on invalid content
npm run preview        # serve /out locally
npm run new-chapter <slug> "Title"
npm run reset-content "Module title" [lang]   # new clone only: deletes all content; asks to type "reset"
npm run update-engine [remote] [branch]       # pull template-owned files from the template repo
npm run update-helpers [remote] [branch]      # pull newer AI skills, agents, commands (.claude/) from the template
npm run init                                  # new clone: title, language, accent, .claude/module.settings.json, sources/inbox
npm run fill [-- --plan]                      # terminal wizard that runs the fill pipeline with any agent CLI
npm run web                                   # the same wizard in the browser, local server only (npm start is an alias)
npm run status [-- --json]                    # what is filled per chapter
npm run inbox                                 # unpack zips in sources/inbox (--no-extract to skip), list files with a text sample
npm run parallel -- prepare|collect|clean     # side-by-side chapter filling in .parallel/ (see study-app-module)
```

Never run `reset-content` on a module that already has content unless the user asked for it.
