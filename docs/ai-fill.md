# Fill a module with AI

<p align="center">
  <img src="fill-pipeline.png" alt="The /fill-module pipeline: you drop the files, the intake agent sorts them and writes a plan, you approve the plan, the module builder fills every chapter, the reviewer checks the result.">
</p>

After `npm run init`, drop every course file (slides, exercise sheets, solutions, lab notebooks, past exams,
scans) into `sources/inbox/`. Names and folders do not matter. In Claude Code, run:

```text
/fill-module
```

1. **Sort and plan.** The intake agent reads each file, files it under its chapter in `sources/<slug>/`,
   and writes `sources/MANIFEST.md` (where every file went) and `sources/PLAN.md` (chapters, titles, gaps).
2. **You approve.** Fix anything in `PLAN.md`, then the command continues with `Status: approved`.
3. **Build.** The module builder fills every chapter in order (lesson, quiz, cards, TD, TP, cheatsheet), then
   the exam page, and finishes with typecheck, validate and build.
4. **Review.** The reviewer re-solves every answer key, compares exercises and solutions with the sources,
   opens every page in a browser, and writes `sources/REVIEW.md`. It reports; it does not change content.

**Not using Claude Code?** Any coding agent works. Point it at `AGENTS.md`: it sends the agent to the rulebook
(`CLAUDE.md`) and to [PIPELINE.md](../PIPELINE.md), the same pipeline written as plain steps. The skills in
`.claude/skills/` are plain Markdown method files. Only the `/fill-module` shortcut and the named subagents
need Claude Code. The build validates every file, so any agent's mistakes are caught.

**Prefer a screen to a chat?** Two guided versions of the same pipeline, with no dependencies: `npm run fill` in the
terminal, and `npm run web` (or just `npm start`) in your browser. A stepper shows where you are (Setup, Files, Plan, Build, Review, Done) and **Enter always runs the
highlighted next action**, so you never need to know the pipeline:

- **Setup:** a short form (title, language, accent, widgets, agent). It detects which agent CLIs are installed.
- **Files:** drag files onto the terminal window (or copy them into `sources/inbox/`). The list updates by itself.
- **Plan:** one plain sentence per chapter, with the agent's doubts highlighted. Rename, drop a chapter or switch exam
  on or off in place, then approve.
- **Build:** a progress bar, time left, and a chapter-by-piece grid. A failed task shows its last log lines and never
  stops the run. Pause, skip, stop, and retry. Close the window any time: the next run continues.
- **Review:** the problems from `sources/REVIEW.md` as a list. Fix one, or fix all and re-check once.
- **Done:** start the preview and open it in the browser.

The agent runs headless with no permission prompts, so the flow asks once and remembers the answer for that agent
command. The command is a template in `.claude/module.settings.json` under `agent` (presets `claude`, `codex`,
`gemini`, `opencode`, `copilot`). Setup also has an optional model field (saved as `agent.model`, passed with the agent's own flag such as `--model`; empty uses the agent default). `npm run fill -- --plan` prints the task list without starting anything.
Setup lists first-run checks (Node, packages, folders, agent). Build shows a time estimate and can write one chapter first (`t` in the terminal) so you can look before you commit to the whole run. A reopened session says where it stopped. Logs go to `.fill-logs/`. It never commits, pushes or deploys. `npm run test:fill` runs a keyboard-driven test
and a browser-API test with a fake agent (needs Python 3).

The browser version has the same six steps and the same safeguards, and adds drag and drop of files, zips and whole
folders, a plan table you edit in place, and a log panel. It is a small local server, separate from the study site,
so nothing in it can be deployed with your site. It listens on `127.0.0.1` only and every request needs the random
token in the link it prints, so no other web page can start the agent. `npm run web -- --no-open` skips opening the
browser, `-- --port 4000` picks a port. Stop it with Ctrl+C.

`npm run status` shows at any time what is filled and what is empty, so a stopped run resumes where it left
off. Settings (language, widget policy, lab format, id pattern, parallel mode) live in one file,
`.claude/module.settings.json`, written by `npm run init`. The helpers never commit, push or deploy.

### The agents and skills

The template includes one skill and one agent per content type in `.claude/`, so you do not have to write
those prompts yourself. Drop the course files into `sources/<slug>/` (see [sources/README.md](../sources/README.md)),
then ask Claude Code to run an agent for one chapter at a time:

| Content | Agent | Reads from `sources/<slug>/` |
| --- | --- | --- |
| Lesson | `study-app-lesson-writer` | `lecture/` |
| Quiz | `study-app-quiz-writer` | `lecture/`, `exams/` (style only) |
| Cards | `study-app-cards-writer` | `lecture/` |
| TD with step-by-step solutions | `study-app-td-writer` | `td/`, `solution/` |
| TP from a lab notebook | `study-app-tp-writer` | `tp/` |
| Cheatsheet | `study-app-cheatsheet-writer` | `lecture/`, `summaries/` |
| Whole module, every chapter then the exam | `study-app-module-builder` | all of `sources/` |
| Exam page from past exams | `study-app-exam-writer` | `sources/exams/` (module-wide) |
| Sort the inbox, write the plan | `study-app-intake` | `sources/inbox/` |
| Review the finished module | `study-app-reviewer` | all of `sources/` and `content/` |

```text
Use the study-app-lesson-writer agent on the chapter "routing".
```

Do the lesson first, since the quiz, cards and cheatsheet read it. Each agent reads the source page by page,
lists everything it must cover, writes the file, runs `typecheck`, `validate` and `build`, checks the page
in a browser, and ends with a short report of what it covered, what it left out and what it could not read.
There is also a `solve-td` skill that turns a TD into a LaTeX PDF.

The helpers are generic. Settings live in `.claude/module.settings.json` (made by `npm run init`); each skill
also has a "Module settings" block with defaults. `update-engine` never overwrites `.claude/`: pull newer
helpers with `npm run update-helpers` (your settings file is kept). Big modules can fill several chapters
side by side with `parallel: true` in the settings file.
