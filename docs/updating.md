# Keeping modules up to date

<p align="center">
  <img src="updates.png" alt="One template, many modules: update-engine pulls the engine and update-helpers pulls the AI skills, agents and commands from the template into each module repo. Content, widgets, settings and sources are never touched.">
</p>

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
files, `CLAUDE.md`, `README.md`, `components/interactive/builtin.ts`, the template's `docs/` pages and images (added and refreshed, never deleted), the built-in widgets it imports and
the widget helpers in `components/interactive/lib/`.
It never touches `/content`, `/public/content`, `components/interactive/registry.ts` or your own widgets,
so it cannot conflict with module content. Undo with `git reset --hard HEAD` before committing.

`npm run update-helpers` does the same for the AI helpers: `.claude/skills/study-app-*`,
`.claude/agents/study-app-*`, `.claude/commands/` and `sources/README.md`. It never touches
`.claude/module.settings.json` or skills that exist only in your copy. Add `--dry-run` to preview, and
`--only-new` to add helpers you do not have yet without replacing the ones you do. It also needs a clean tree
and leaves the result staged, so `git reset --hard HEAD` undoes it.

### Sharing a widget between modules

A widget written inside one module lives only there. To make it available everywhere, move it into the
template repo: put the file in `components/interactive/`, add it to `builtinWidgets` in
`components/interactive/builtin.ts`, and commit. Every module gets it on its next `npm run update-engine`
and can drop its own copy (and the line in its `registry.ts`).
