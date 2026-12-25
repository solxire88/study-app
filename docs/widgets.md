# Interactive widgets

Widgets are React components you drop into any MDX file as a tag, in lessons, cheatsheets and inside exercise
solutions. They are deterministic, work offline, and use the app's colour tokens, so they follow dark mode
and the accent colour. Three are built in and available in every module:

| Tag | What it does |
| --- | --- |
| `<MathBlock tex="..." label="..." />` | A display equation, rendered at build time. |
| `<CodePlayground>` | A JavaScript editor that runs code in the browser (Web Worker, 3 s limit). |
| `<StepReveal>` with `<Step>` | A derivation or proof revealed one step at a time. |

### Writing your own widget

A widget is one React component in one file under `components/interactive/`:

1. Create `components/interactive/<Name>.tsx` and export a typed `<Name>Props` interface.
2. Build it from the helpers in `components/interactive/lib/`: `WidgetFrame` (the titled card),
   `Slider`, `Button`, `Segmented`, `Stat`, `LiveTex` and `TexPanel` for live equations, and small math
   functions in `math.ts`.
3. Keep it deterministic and offline (no network, no randomness), and use the theme's colour tokens so
   dark mode and the accent colour keep working.
4. Register it in `components/interactive/registry.ts`, then use `<Name />` in any lesson, cheatsheet or
   solution step.
5. Run `npm run typecheck && npm run validate && npm run build`.

The sample widgets in `components/interactive/samples/` show the whole pattern, including layouts that
adapt to a narrow solution panel.
