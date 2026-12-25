# Architecture

<p align="center">
  <img src="architecture.png" alt="Architecture: content and widgets are written by you, the engine is locked and refreshed from the template. On build, files are validated, rendered by the engine into plain static HTML in out/, which any static host serves. Progress stays in the browser.">
</p>

The app is a Next.js static export. Four rules keep every module identical underneath:

- **One module per repo.** Everything a module owns lives in `content/`, `public/content/`, its own widgets
  and `sources/`.
- **The engine is locked.** `engine/`, `app/`, `scripts/` and the root config come from the template and are
  refreshed by `npm run update-engine`. A module never edits them.
- **Content is validated, not trusted.** Every file is checked against a Zod schema and every MDX string is
  compiled before the build runs. A mistake stops the build with the file and the field.
- **No backend.** Progress, marks, flashcards and the theme live in the browser (`localStorage`).

### Project layout

```text
content/                    your module: the only folder you normally edit
public/content/             images used by the content
sources/<slug>/             your original course files, read by the AI helpers (optional)
.claude/agents, skills/     AI helpers that fill a chapter from its sources (clone-owned)
components/interactive/
  registry.ts               the widgets available in MDX
  builtin.ts                built-in widgets (template-owned)
  lib/                      widget helpers (template-owned)
  samples/                  sample module widgets (removed by reset-content)
engine/                     the app itself: pages, layout, MDX, validation (locked)
app/                        thin Next.js route files (locked)
scripts/                    validate, new-chapter, reset-content, update-engine
docs/                       the banner and screenshots in this README, and the social preview image
CLAUDE.md                   the rulebook for filling a module, for people and AI assistants
```

Stack: Next.js (App Router, static export), TypeScript, Tailwind CSS, shadcn/ui primitives, MDX
(next-mdx-remote), Zod, KaTeX, Sandpack. Progress is saved in `localStorage` only.
