---
description: Fill the whole study-app module from the files in sources/inbox/: sort, plan, approve, build, review
---

Run the full pipeline for this repo. Follow the steps in order and stop where a step says stop.

1. **Check setup.** Run `npm run status -- --json`.
   - If `settings` is false or `sample` is true, tell the user to run `npm run init` first (it asks for the title, language and accent and clears the sample). Stop.
2. **Inbox.** Run `npm run inbox`. If the inbox is empty and `sources/PLAN.md` does not exist, tell the user to drop the course files in `sources/inbox/` and run `/fill-module` again. Stop. If the inbox is empty but a plan exists, continue to step 4.
3. **Sort and plan.** Run the `study-app-intake` agent. Show its summary: chapters with titles, gaps and guesses. Then ask the user with AskUserQuestion: approve the plan, or stop to edit `sources/PLAN.md`. Never continue without the answer. On approve, set `Status: approved` in `sources/PLAN.md`. On edit, stop and say to run `/fill-module` again when done.
4. **Build.** If `Status: approved` is not in `sources/PLAN.md`, stop and say so. Otherwise run the `study-app-module-builder` agent (it reads the plan and `.claude/module.settings.json`). If `parallel` is true in the settings file and there are more than three chapters, tell the agent to use parallel mode. Wait for its report.
5. **Review.** Run the `study-app-reviewer` agent for the whole module (report only).
6. **Report.** Give the user: the builder's table, the reviewer's counts and the three worst problems, the path `sources/REVIEW.md`, and the next commands: `npm run dev` to look, then commit when happy. Do not commit, push or deploy.

If a step fails, stop and report the error. The run can be repeated: finished files are skipped and `npm run status` shows what is left.
