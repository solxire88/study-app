---
name: solve-td
description: Solve a TD (tutorial / exercise sheet) the way the course teaches it. First explains the course prerequisites needed, then solves every exercise step by step with an explanation per step, and outputs a LaTeX-compiled PDF. Use when the user asks to solve, correct, or write the solution ("corrigé") of a TD / exercise / exercice, or to explain how to solve one.
---

# solve-td

## Module settings (edit these when you clone the template for a module)

Defaults work for any module. In a clone, change only the right-hand column to fit the course;
the method below stays the same. Rules about the repo's locked zones live in `CLAUDE.md`.

| Setting | Value |
| --- | --- |
| TD and course location | `sources/<slug>/td/` and `sources/<slug>/lecture/` |
| Output files | `<TD name>_solution.tex` and `.pdf`, next to the TD file |
| Language | Same as the TD (English TD gives an English PDF, French TD a French PDF) |
| LaTeX template | `template.tex` next to this file; set the module title there |


Produce a PDF solution of a TD (exercise sheet) using **the method and notation of the matching course**, not generic textbook methods.

## Inputs
- A TD PDF (e.g. `sources/<slug>/td/TD1.pdf`) or a single exercise (text/PDF/image).
- Matching course PDFs, normally in `sources/<slug>/lecture/`. If none are there, look in sibling folders; if still none, say so and solve with standard methods, stating that the course was unavailable.

## Workflow

1. **Read the TD fully.** `pdftotext -layout <TD>.pdf -`. Read tables carefully (extraction may scramble columns; verify against `pdftoppm -png` + Read if in doubt). List every exercise and sub-question.
2. **Read the course(s) fully, not by grep.** `pdftotext -layout <Course>.pdf -`. Note:
   - definitions, formulas, and **notation** exactly as the course writes them (its symbols, indices and parameter names);
   - the **method/algorithm** the course uses for each kind of problem (e.g. the closed form the course derives, an update rule, a worked example in the slides);
   - worked examples in the slides: mirror their layout (e.g. a table with the same columns).
   - Slide text can lose symbols in extraction (e.g. a missing square root). Cross-check with the math; if a slide formula looks wrong, use the correct one and note it.
3. **Map each exercise to the course section** that teaches it. If an exercise is not covered by any available course, flag it in the PDF ("not covered by provided course") and solve with the standard method.
4. **Compute with code, not by hand.** Use `python3 -I` to compute every number. Follow the TD's rounding instructions (e.g. "4 digits after the decimal point"): round intermediate values the way a student would by hand (e.g. round `X̄`, `Ȳ`, `β̂1` to 4 d.p. before reusing) and say so. Keep all intermediate values to show in the PDF.
5. **Write the LaTeX** from `template.tex` (same folder as this file). Structure:
   - **Part I – Prerequisites**: only what is needed for *this* TD. For each concept: short definition, formula in course notation, when it's used, and a 1–2 line intuition. Include a quick "Notation" table. Cite the course (`Lecture 2, slide 9`).
   - **Part II – Solution**, one section per exercise, one subsection per question. Each question uses this pattern:
     1. *Goal* – what is asked, in one sentence.
     2. *Method* – which course formula/algorithm, and why it applies.
     3. *Computation* – formula, then substitution with actual numbers, then result. Use tables for sums.
     4. *Result* – boxed (`\answer{...}`).
     5. *Interpretation / check* (`\interp{...}`) – what the number means; sanity check (e.g. a total that must equal 1 or 0).
   - Answer conceptual questions ("which kind of problem is this?") with the reasoning from the course's taxonomy, not just the label.
6. **Compile**: `pdflatex -interaction=nonstopmode -halt-on-error <file>.tex` **twice**, in the folder of the TD file. Fix every error/overfull box that hurts readability. Remove `.aux .log .out .toc` afterwards; keep the `.tex` and `.pdf`.
7. **Verify**: `pdftotext` the output and check numbers match the code results; `pdftoppm -png -r 60` and Read a page or two to check layout. Never report done without compiling successfully.

## Rules
- Course method and notation first. Do not substitute a different method (e.g. a library function or a different derivation) for what the course does.
- Every step explained in words; no "it is easy to see".
- Show formulas with substituted numbers, not only results.
- State assumptions and rounding.
- If the TD is ambiguous (e.g. "initialize with previous values"), state the interpretation used.
- Language: match the TD (English TD → English PDF; French TD → French PDF).
- Output files: `<TD folder>/<TDname>_solution.tex` and `.pdf`. Never commit or push, never deploy.
