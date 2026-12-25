#!/usr/bin/env node
// Usage: npm run fill [-- --plan]     terminal wizard
//        npm run web  (or npm start)   the same flow in the browser; add -- --no-open or -- --port 4000 if needed
// Guided terminal flow that fills a study-app module with a coding agent: Setup, Files, Plan, Build, Review, Done.
// Enter always runs the highlighted next action. Zero dependencies (plain ANSI). Code lives in scripts/fill/.
//
// The tool writes no course content itself. It runs an agent CLI headless, one task at a time, and judges each
// result with `npm run status`. The agent command is a template in .claude/module.settings.json under "agent".
//   --plan   print the task list and the agent command, then exit (no TTY needed)
// Never commits, pushes or deploys.
const args = process.argv.slice(2);
if (args.includes("--web")) {
  const { startWeb } = await import("./fill/web.mjs");
  const i = args.indexOf("--port");
  await startWeb({ open: !args.includes("--no-open"), port: i >= 0 ? Number(args[i + 1]) || 0 : 0 });
} else {
  const { main, printPlan } = await import("./fill/app.mjs");
  if (args.includes("--plan")) printPlan();
  else main();
}
