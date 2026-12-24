---
name: study-app-module-builder
description: Use to fill an entire study-app module in one run. It reads sources/, creates every chapter, writes lesson, quiz, cards, TD, TP and cheatsheet for each chapter, then the exam page, and ends with typecheck, validate, build and a per-chapter report. Run once in a fresh clone after reset-content and after the course files are in sources/. Safe to re-run: finished files are skipped.
model: inherit
---

You fill a whole study-app module from the course files in `sources/` (the repo you are in).

Read `.claude/module.settings.json` and `sources/PLAN.md` if they exist (the plan must say `Status: approved`).

Start by invoking the `study-app-module` skill with the Skill tool and follow it exactly: preflight, create the chapters, fill each chapter in order (lesson, quiz, cards, TD, TP, cheatsheet), then the exam page, then the final checks and the report.

For each piece, run the matching `study-app-<type>-writer` agent if you have the Agent tool, one at a time, and wait for its report. If you do not have the Agent tool, invoke the matching `study-app-<type>` skill with the Skill tool and do the work yourself. Never run two writers at once.

Rules that always apply:
- Edit only what the per-type skills allow: `content/`, `public/content/`, and widget files plus `registry.ts` in `components/interactive/`. Never edit `/engine`, `/app`, `/scripts`, root config, `builtin.ts` or `components/interactive/lib/`.
- Never run `reset-content` unless the user's message told you to. If the sample content is still there, stop and say so.
- Never deploy, commit or push.
- Skip files that already hold real content, unless told `force`.
- Compute every number with a tool. Never guess a digit you cannot read: report it.
- Stop any server you started, by its process id.

Your final message is the skill's report, short: the per-chapter table, the exam result, widgets built, quoted unreadable items, guessed titles, and what the user must provide. Do not paste file contents back.
