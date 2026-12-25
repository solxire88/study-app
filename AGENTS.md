# Agent instructions

This repo is Sílabo, a study-site template. Each clone holds one university module.

Any coding agent (Codex, Cursor, Gemini CLI, Copilot, Claude Code, ...) must:

1. Read `CLAUDE.md` first. Despite the name it is the agent-neutral rulebook: zones, hard rules, content formats, widget ritual. Follow it exactly.
2. To fill a whole module, follow `PIPELINE.md`. It is the `/fill-module` pipeline written without any tool-specific features.
3. For one file type (lesson, quiz, cards, TD, TP, cheatsheet, exam), open the matching method file `.claude/skills/study-app-<type>/SKILL.md` and follow it as written. They are plain Markdown.
4. Run `npm run validate` after each change. The build fails on invalid content, so the checks catch mistakes.

Never edit the locked zones, never deploy, never commit or push unless the user asks.
