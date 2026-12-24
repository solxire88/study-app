# Course sources

**Quickest:** drop everything into `sources/inbox/` and run `/fill-module` in Claude Code. The `study-app-intake`
agent reads each file, moves it into the layout below, and writes `MANIFEST.md` (where every file went) and
`PLAN.md` (chapters, titles, gaps) for you to approve. `npm run inbox` lists the files with a text sample.
The reviewer later writes `REVIEW.md` here.

Or put the original course files here by hand, one folder per chapter, named like the chapter slug in
`content/module.config.ts`. The AI helpers in `.claude/` read from these folders and write into `content/`.

```text
sources/<slug>/
  lecture/      slides or notes (PDF, PPTX)
  td/           exercise sheet (PDF, DOCX)
  solution/     given solutions: typed PDFs, scans, handwritten photos (handwritten/)
  tp/           lab: notebook (.ipynb), scripts or worksheet, plus its data files
  exams/        past exams (used for question style only)
  summaries/    other summary or cheat sheets you want the cheatsheet to cross-check
```

Past exams for the exam page go in one module-wide folder, one sub-folder per exam:

```text
sources/exams/<year>_<kind>/   clean PDF, scans or photos, and a solution if you have one
```

All folders are optional. A different layout works too: change the "Module settings" block at the top of
each skill in `.claude/skills/` to say where your files are.

Check the licence of the material before you commit it. To keep the files local, add `sources/` to
`.gitignore` in your module repo.
