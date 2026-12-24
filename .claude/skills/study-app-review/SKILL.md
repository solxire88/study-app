---
name: study-app-review
description: Use after a study-app module (or one chapter) is filled, or when the user asks to "review the content", "check the answers", "verify the module" or "find mistakes". Checks the generated content against the sources: quiz answer keys, card correctness, lesson coverage, TD solutions against given solutions, math, and every page in a browser. Writes sources/REVIEW.md with a fix list. Report only: it changes no content unless told "fix".
---

# Review a filled study-app module

## Module settings

**Settings file wins.** If `.claude/module.settings.json` exists, read it first: `lang` and `notes` apply.

| Setting | Value |
| --- | --- |
| Scope | The whole module, or the chapter slugs the user names |
| Mode | Report only. With the word `fix` in the request, fix objective errors (wrong answer key, wrong digit, broken math) and nothing else |
| Output | `sources/REVIEW.md` and a short summary in chat |
| Sample size for the browser check | Every chapter: lesson, quiz, TD or TP (if any), cheatsheet. Plus `/cards` and `/exam` |

## Method

1. Run `npm run status -- --json` and `npm run validate`. Fix nothing yet: note any failure.
2. For each chapter in scope, read the finished files and the matching `sources/<slug>/` files. Check:

   | Piece | Check |
   | --- | --- |
   | quiz | Solve every question yourself from the lecture. The `answerIndex` must be the right choice, exactly one choice must be right, and the explanation must agree. Report each mismatch |
   | cards | Each card is true and stands alone (the `/cards` deck mixes chapters). No two cards ask the same thing. Ids are kebab-case and unique |
   | lesson | Coverage: list the lecture's section headings and find each in the lesson. Report missing teaching content. Check every formula against the lecture page, not the text dump. Every figure the text cites is shown |
   | td, tp, exam | Exercise statements match the source word for word (numbers, units, given values). Recompute the final answers with a tool. With a given solution, compare: any difference is reported with both values. Steps start with a bold title |
   | cheatsheet | Every formula appears in the lesson. Nothing in the cheatsheet contradicts the lesson. Traps use `tone="warning"` |
   | widgets | Each widget used in MDX is registered, has a typed `<Name>Props`, and matches the rule list in `CLAUDE.md` (no fetch, no random, tokens only, `WidgetFrame`) |

3. **Browser check.** Build (`npm run build`), serve `out/` with `python3 -m http.server <port>` in the
   background, and open every page in scope with a browser tool. Per page: console errors, visible
   `$` or `\frac` (unrendered math), overflowing tables or formulas, empty widgets, missing images. Screenshot
   one lesson, one TD solution and the cheatsheet. Stop the server by its process id.
4. Write `sources/REVIEW.md`:

   ```markdown
   # Review

   Date: <today>   Scope: <chapters>

   ## Must fix
   | # | File | Problem | Evidence | Fix |
   |---|------|---------|----------|-----|

   ## Should fix
   (same table)

   ## Checked and fine
   <one line per chapter: what was verified>

   ## Could not check
   <unreadable pages, missing solution files, things needing the teacher>
   ```

   `Must fix` = wrong answer, wrong number, broken page, missing teaching content. `Should fix` = unclear
   wording, thin explanation, weak distractor, layout glitch. Every row carries evidence: the quoted source
   line and page, or the command output. No evidence, no row.
5. Report in chat: counts per table and the three most serious problems. With `fix`, apply the `Must fix`
   rows, re-run `npm run validate`, and mark each row `fixed`.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| Trusting an answer key because it looks right | Solve it yourself from the source |
| Comparing to the text dump of a formula | Compare to the page image |
| Reporting style opinions as errors | `Should fix` at most, and only when a student would be confused |
| A finding with no evidence | Drop it or find the evidence |
| Changing content in report mode | Report only, unless the request says `fix` |
| Leaving the server running | Stop it by process id |
