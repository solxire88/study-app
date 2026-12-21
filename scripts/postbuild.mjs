// LOCKED (engine zone). Runs after `next build`.
// Static export needs at least one param per dynamic route, so a section that no chapter has
// (e.g. no TP anywhere) is exported once under the placeholder slug "_" (see engine/routes.tsx).
// Those pages are never linked; delete them so /out only holds real pages.
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "out", "chapters", "_");
if (fs.existsSync(dir)) {
  fs.rmSync(dir, { recursive: true, force: true });
  console.log("Removed placeholder pages: out/chapters/_/");
}
