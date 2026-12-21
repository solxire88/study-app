// Validates every file in /content against the engine schemas, then compiles every MDX string.
// Runs automatically before `npm run build` (prebuild) and on `npm run validate`.
import { validateAllContent } from "@/engine/content/loader";
import { checkAllMdx } from "@/engine/mdx/check";

const { errors, warnings } = validateAllContent();
// Only compile MDX when the files themselves parsed; otherwise the schema errors come first.
if (errors.length === 0) errors.push(...(await checkAllMdx()));

for (const w of warnings) console.warn(`\x1b[33mwarning\x1b[0m ${w}`);

if (errors.length) {
  console.error(`\n\x1b[31m✖ Content validation failed (${errors.length} error${errors.length > 1 ? "s" : ""})\x1b[0m\n`);
  for (const e of errors) console.error(e + "\n");
  process.exit(1);
}

console.log(`\x1b[32m✔ Content OK\x1b[0m${warnings.length ? ` (${warnings.length} warning${warnings.length > 1 ? "s" : ""})` : ""}`);
