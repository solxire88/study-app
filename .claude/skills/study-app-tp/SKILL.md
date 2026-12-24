---
name: study-app-tp
description: Use when filling the TP (lab / practical work, "travaux pratiques", Jupyter notebook) of a study-app chapter (content/chapters/<slug>/tp.mdx), when the user asks to "fill the TP", "convert the notebook", "explain the lab" or "write the TP solutions" for a chapter. TP only, not lessons, quizzes, TD or cheatsheets.
---

# Study-app TP from a notebook

## Module settings (edit these when you clone the template for a module)

**Settings file wins.** If `.claude/module.settings.json` exists (made by `npm run init`), read it first: `lang`, `widgets` (widget policy), `labFormat`, `examIdPattern`, `readingLevel`, `pieces`, `slugStyle` and `notes` there override the matching rows below. Missing keys keep the table values.

Defaults work for any module. In a clone, change only the right-hand column to fit the course;
the method below stays the same. Rules about the repo's locked zones live in `CLAUDE.md`.

| Setting | Value |
| --- | --- |
| Lab source | `sources/<slug>/tp/` (notebook `*.ipynb` by default; scripts or a worksheet also work) |
| Lab language and runtime | Python in a scratch virtualenv by default. For another language, run it with that language's own tool, still in a scratch folder |
| Datasets | Copied to `public/content/<slug>/` and linked, unless they hold personal data |
| Content language | `lang` in `content/module.config.ts` (default `en`). Keep the course's own term once in parentheses when it differs |
| Order per code cell | Goal, Code, Line by line, Output, Reading the output |

The steps below say "notebook" and show Python. For another lab format or language, follow the same steps
with that format's equivalents.


## Overview

Turn one lab notebook into one `tp.mdx` where every task is **copied faithfully, then explained so a
student can redo the lab alone**: what each code cell does line by line, what its output means, and why
the step is done.

The site cannot run Python (CodePlayground is JavaScript only, offline). So the TP page **shows** code and
saved outputs as text and explains them. Do not fake execution.

Solution source, in order of trust:
1. The notebook's own code cells and **saved outputs**: main source. Use its method, its names, its numbers.
2. A cell left empty or a task with no code: write the solution yourself, run it for real (Step 3), and show
   your output.

Read the repo's `CLAUDE.md` first: `tp.mdx` has the same exercise format as `td.mdx`.

## Inputs

- Chapter slug, the lab (see Module settings), its datasets (for example CSV), and the chapter's `lesson.mdx`.
- The lab's runtime in a scratch environment (default: Python and the libraries the notebook imports, in a
  scratch virtualenv) if the lab has to be re-run. Do not install into the repo.

## Step 1. Read the notebook completely

```bash
python3 -I - <<'PY'
import json,sys
nb=json.load(open(sys.argv[1] if len(sys.argv)>1 else "nb.ipynb"))
for i,c in enumerate(nb["cells"]):
    print(f"--- [{i}] {c['cell_type']}"); print("".join(c["source"]))
    for o in c.get("outputs",[]):
        print("  >>", o.get("output_type"), "".join(o.get("text",[]))[:600] or list(o.get("data",{}).keys()))
PY
```

- Read markdown cells (the tasks), code cells and outputs in order.
- Plots saved as `image/png` outputs: extract them (base64) to `public/content/<slug>/`, view them, and
  show them in the TP. Check the plot says what the explanation claims.
- Note cells with errors (`output_type: error`), empty cells, hard-coded paths, and missing files.

## Step 2. Task map

One line per task (usually a markdown question followed by code cells):

```
T1 load data.csv, show shape and head | code: cell 2 | output: saved | needs: pandas read_csv
T4 fill missing values | code: cell 9 | output: saved | lesson 2.4
```

Per task: what is asked, code source (cell numbers, or none), output (saved or must run), prerequisite
concepts, and whether a widget helps.

## Step 3. Verify by running

- Copy the notebook and its data to a scratch folder and run it top to bottom with
  `jupyter nbconvert --to notebook --execute` or by exporting the code with `jupyter nbconvert --to script`
  and running that. Fix paths only in the scratch copy.
- Compare the real output with the notebook's saved output. If they differ (library version, random
  seed, errors), use the real one and say so in the report.
- A cell that errors in the original (for example a `NameError`): **never copy the error as the solution**.
  Find the smallest fix, run it, show the fixed code, and add a `**Note.**` step saying the original
  notebook failed here and what changed. Flag it in the report.
- Missing dataset: stop and report. Never invent data.

## Step 4. Write tp.mdx

```yaml
---
exercises:
  - id: load-data
    title: Load and inspect the dataset
    statement: |
      Copy of the task, same numbering and wording. Dataset file: [data.csv](/content/<slug>/data.csv).
    hints:
      - Which pandas function reads a CSV?
    solutionSteps:
      - |
        **Goal.** What this step achieves and why it comes first.
      - |
        **Code.**
        ```python
        df = pd.read_csv("data.csv")
        print(df.shape)
        ```
      - |
        **Line by line.**
        - `pd.read_csv(...)` reads the file into a table called a DataFrame.
        - `df.shape` gives (rows, columns).
      - |
        **Output.**
        ```
        (120, 8)
        ```
        120 rows, 8 columns: 7 features and the class.
    finalAnswer: The dataset has 120 rows and 8 columns.
---
```

### Statement
- Copy the task wording, numbering and data names exactly. Tidy layout only. Translate other languages to simple
  words in the module's `lang`, keeping the original word once in parentheses.
- Put each dataset in `public/content/<slug>/` and link it, so the student can download it. Datasets that
  hold personal data are checked first: report them instead of publishing.

### Solution steps: complete, never summarised
- Every step starts with a bold short title. Order per code cell: **Goal**, **Code**, **Line by line**,
  **Output**, **Reading the output**.
- Show the code in a fenced `python` block (display only). Explain **every line**: what it calls, what it
  takes, what it returns, why. Name the library function the first time and say what it does in plain words.
- Show the output as text exactly as produced. Tables are shown as Markdown tables. For long outputs, show
  the first rows and say how many are cut.
- **Reading the output**: say what the numbers mean for the task ("23 missing values in column X, so we
  must fill or drop them").
- When the TP applies a course concept (a cleaning step, scaling, a metric), add a `**Recall.**` step
  with a pointer to the lesson section.
- Parameters: say what changing them does (`n=3` vs `n=5`, `test_size=0.3`, `random_state`).
- Use simple words in the module's language, short sentences, bullets for lists.
- `finalAnswer`: the task's result in one line, equal to the last output.

### Widgets
Same rule as the TD skill: build only when moving a value or stepping through shows what text cannot
(a before/after view of a transformation on a few real rows, a split slider, a threshold or parameter
slider, a table of counts to metrics). Use the TP's own data (a small slice, embedded as JSON in the widget props).
Follow the widget ritual in `CLAUDE.md`. Check `registry.ts` first and reuse. Zero widgets is valid.

## Step 5. Check, then report

1. Every task in the map has a statement, hints, steps and a final answer.
2. Every shown output equals a real run (Step 3).
3. YAML: block scalars `|`, code fences inside the block keep their indentation, quote strings with `: `.
4. `npm run typecheck && npm run validate && npm run build`.
5. Browser: open the TP page, check code blocks, tables, plot images, dataset download links and widgets.
   Stop the server.
6. Report, short:
   - Task count and the code source for each (notebook cell / mine).
   - Cells that failed in the original and the fix.
   - Outputs that differ from the saved ones.
   - Datasets published, and any left out as personal data.
   - Widgets built or reused, or "none" and why.

## Common mistakes

| Mistake | Fix |
|---|---|
| Copying a failing cell as the solution | Fix it, run it, flag it. |
| Showing an output you never ran | Run the notebook (Step 3). |
| "This line cleans the data" | Say exactly what each line does and returns. |
| Code with no explanation of the output | Always add **Reading the output**. |
| Plot shown without saying what it shows | One line: axes, trend, what to conclude. |
| Pretending Python runs on the page | It does not: show code and outputs only. |
| Invented dataset values | Use the real CSV or stop. |
| Installing packages into the repo | Use a scratch virtualenv. |
