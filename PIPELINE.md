# Fill a module with any coding agent

This is the `/fill-module` pipeline for agents without Claude Code's slash commands, subagents or
`AskUserQuestion`. Read `CLAUDE.md` first: its rules apply to every step.

Method files are plain Markdown and work in any agent. Where a step says "follow a method file", open it and
do what it says yourself, one chapter at a time:

| Step | Method file |
| --- | --- |
| Sort inbox, write plan | `.claude/skills/study-app-intake/SKILL.md` |
| Whole-module order and resume logic | `.claude/skills/study-app-module/SKILL.md` |
| Lesson / quiz / cards / TD / TP / cheatsheet / exam | `.claude/skills/study-app-<type>/SKILL.md` |
| Review | `.claude/skills/study-app-review/SKILL.md` |

Where a method file says "dispatch an agent" or "use the Skill tool", ignore that and do the work inline.
If your tool can run parallel sub-sessions, give each one a single chapter. Otherwise go sequentially.

## Steps

1. **Check setup.** Run `npm run status -- --json`. If `settings` is false or `sample` is true, ask the
   user to run `npm run init` (it asks for title, language and accent and clears the sample). Stop.
2. **Inbox.** Run `npm run inbox`. If the inbox is empty and `sources/PLAN.md` does not exist, ask the user
   to drop the course files in `sources/inbox/`. Stop.
3. **Sort and plan.** Follow the intake method file. It moves files into `sources/<slug>/...` (never
   deletes) and writes `sources/MANIFEST.md` and `sources/PLAN.md` with `Status: draft`.
4. **Approval gate.** Show the user the chapter list, the gaps and the guesses. Ask in plain text whether to
   approve. Do not continue without an explicit yes. On yes, set `Status: approved` in `sources/PLAN.md`.
   The agent never approves its own plan.
5. **Build.** Follow the module method file. Per chapter, in this order: lesson, quiz, cards, TD, TP,
   cheatsheet. Then the exam page. Skip any file that already holds real content. Settings in
   `.claude/module.settings.json` (language, widget policy, lab format, id pattern) override defaults.
   Run `npm run validate` after every file and `npm run typecheck && npm run build` at the end.
6. **Review.** Follow the review method file. Report only: write `sources/REVIEW.md`, change no content
   unless the user says "fix".
7. **Report.** Tell the user what is filled (`npm run status`), the worst problems from `REVIEW.md`, and
   the next commands: `npm run dev` to look, then commit if happy. Do not commit, push or deploy.

## Resume

Safe to repeat. Finished files are skipped, and `npm run status` shows what is left.

## Parallel chapters

`npm run parallel -- prepare` makes a private copy of the repo per chapter in `.parallel/<slug>/`. Run one
session per copy, then `npm run parallel -- collect` merges the results and `clean` removes the copies.
