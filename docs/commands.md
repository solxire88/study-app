# Commands

```bash
npm run dev                                   # dev server at http://localhost:3000
npm run validate                              # check every content file against its schema
npm run typecheck
npm run build                                 # validate, then static export to /out
npm run preview                               # serve /out locally
npm run new-chapter <slug> "Title"            # scaffold a chapter and register it
npm run reset-content "Module title" [lang]   # empty /content for a new module (asks to confirm)
npm run update-engine [remote] [branch]       # pull engine updates from the template repo
npm run update-helpers [remote] [branch]      # pull newer AI skills, agents and commands (--dry-run to preview)
npm run init                                  # set up a new clone: title, language, accent, settings, inbox
npm run fill                                  # full-screen terminal wizard: inbox, plan, build with progress, review
npm run web                                   # the same wizard in your browser (npm start does the same)
npm run status                                # what is filled and what is empty, per chapter (--json for agents)
npm run inbox                                 # unpack zips in sources/inbox, list the files with a text sample
npm run parallel -- prepare|collect|clean     # fill chapters side by side in private copies
```
