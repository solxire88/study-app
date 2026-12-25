# Fill a module by hand

### 1. Make a copy

On GitHub, use "Use this template" (or clone the repo), then `npm install`. Use one copy per module.

### 2. Clear the sample module

```bash
npm run reset-content "Computer Networks" en
```

The second argument is the language of your course content (`fr`, `en`, `es`, `pt-BR`...). The command
lists what it will delete and waits for you to type `reset`. It removes the sample chapters, the
exam and the sample widgets, and keeps the built-in ones.

Optionally, set `accent` in `content/module.config.ts` to give the module its own colour.

### 3. Add chapters

```bash
npm run new-chapter ip-addressing "IP addressing"
npm run new-chapter routing "Routing"
```

Each command creates `content/chapters/<slug>/` with an empty lesson, quiz, cards, TD, TP and cheatsheet, and
adds the chapter to `module.config.ts`, in order.

### 4. Write the content, by hand or with an AI assistant

You can write the files yourself: the formats are short and listed [below](content-format.md#content-format-at-a-glance).

The faster way is to let an AI coding assistant such as Claude Code convert your course material.
[CLAUDE.md](../CLAUDE.md) is a rulebook written for exactly that: it explains every file format, what the
assistant may and may not change, and a step-by-step method for turning PDF, PPTX and DOC files into
lessons, quizzes and exercises without inventing content. Put your files in a folder of the repo
(for example `sources/`) and ask:

```text
Read sources/lecture-03-routing.pdf and fill the "routing" chapter:
lesson.mdx from the slides, cheatsheet.mdx from the summary slide.
Note the slide numbers so I can check.
```

```text
sources/td3.pdf is the exercise sheet for chapter "routing" and sources/td3-correction.pdf
has the solutions. Put every exercise in td.mdx with hints and step-by-step solutions.
```

```text
Write 8 quiz questions for "routing" that check the main ideas of the lesson.
Each needs one clearly correct answer and a short explanation.
```

```text
Add the past exams in sources/exams/ to content/exam.mdx and mark chapters 1 to 4 as exam material.
```

```text
Make an interactive widget for "routing" that runs Dijkstra's algorithm step by step
on a small graph, and use it in the lesson and in the solution of exercise 2.
```

Read the result against your course: the assistant is told to extract, not invent, but you know the
material best.

### 5. Check and build

```bash
npm run validate   # schema-checks every file
npm run dev        # read every page once
npm run build      # the same check, then the static site in /out
```

The validator names the file and the field that is wrong:

```text
✖ Content validation failed (1 error)

[content] Invalid content in content/chapters/<slug>/quiz.json
  - questions[0].answerIndex: answerIndex 9 is out of range (question has 4 choices, valid: 0-3)
```

The build stops on the same errors, and on a lesson that uses a widget that does not exist, so a broken
page never reaches you in the middle of revision.
