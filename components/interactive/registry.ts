// EXTENSION ZONE. Maps the tag name used in MDX -> widget component.
// Built-in widgets come from ./builtin (template-owned, refreshed by `npm run update-engine`).
// To add a widget for this module: create components/interactive/<Name>.tsx, import it here, add one line below.
import { builtinWidgets } from "./builtin";

export const registry = {
  ...builtinWidgets,
  // MyWidget,
} as const;
