# Study app template

A static study site for one university module: lessons, quizzes, TD/TP exercises with step-by-step
solutions, cheatsheets, an exam page and an all-formulas page. Clone it once per module and fill
`/content`. It ships with a small "Deep Learning" sample module.

Stack: Next.js (App Router, static export), TypeScript, Tailwind CSS, shadcn/ui primitives,
MDX (next-mdx-remote), Zod, KaTeX, Sandpack (code editor). Progress is saved in `localStorage` only.
There is no backend and no account.

## Run locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Production build, checked locally:

```bash
npm run build      # validates /content, then writes a static site to /out
npm run preview    # serves /out at http://localhost:3000
```

Other commands:

```bash
npm run validate                          # check every content file against its schema
npm run typecheck
npm run new-chapter my-chapter "My chapter"  # scaffold a chapter and register it
npm run reset-content "Module title" fr      # empty /content for a new module (asks to confirm)
npm run update-engine                        # pull engine updates from the template repo
```

## Starting a new module

1. Make a copy of this template: on GitHub, use "Use this template" (or clone it), then `npm install`.
2. Empty the sample module and set the title and content language (`fr`, `en`, `pt-BR`...):

   ```bash
   npm run reset-content "Réseaux informatiques" fr
   ```

   It lists what it will delete and waits for you to type `reset`. Optionally set `accent` in
   `content/module.config.ts`.
3. `npm run new-chapter <slug> "Title"` for each chapter, then write the files.
4. `npm run validate` while you write, and `npm run build` before you publish.

All formats, the widget rules and the PDF/PPTX/DOC → MDX workflow are in [CLAUDE.md](./CLAUDE.md).
`/engine` stays untouched when filling a module.

## Getting engine updates into a module

Each module is its own repo, so a fix made later in the template does not reach existing modules by
itself. To pull it in, link the module to the template once:

```bash
git remote add template <url-or-path-of-this-template-repo>
```

Then, whenever the template changes (with a clean working tree):

```bash
npm run update-engine            # or: npm run update-engine <remote> <branch>
npm install                      # only if package.json changed (the script tells you)
npm run typecheck && npm run validate && npm run build
git commit -am "Update engine from template"
```

`update-engine` replaces only the template-owned files: `/engine`, `/app`, `/scripts`, the root config
files, `CLAUDE.md`, `README.md`, `components/interactive/builtin.ts` and the built-in widgets it imports.
It never touches `/content`, `/public/content`, `components/interactive/registry.ts` or your own widgets,
so it cannot conflict with module content. Undo with `git reset --hard HEAD` before committing.

## Sharing a widget between modules

A widget written inside one module lives only there. To make it available everywhere, move it into the
template repo: put the file in `components/interactive/`, add it to `builtinWidgets` in
`components/interactive/builtin.ts`, and commit. Every module gets it on its next `npm run update-engine`
and can drop its own copy (and the line in its `registry.ts`).

## Deploy to Vercel later (reference only)

The build is a plain static export in `/out`, so any static host works. On Vercel: import the repo,
keep the detected Next.js preset (build command `npm run build`, output handled automatically), and
deploy. Nothing in this repo deploys automatically.
