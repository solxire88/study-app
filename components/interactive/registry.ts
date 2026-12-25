// EXTENSION ZONE. Maps the tag name used in MDX -> widget component.
// Built-in widgets come from ./builtin (template-owned, refreshed by `npm run update-engine`).
// To add a widget for this module: create components/interactive/<Name>.tsx, import it here, add one line below.
import { builtinWidgets } from "./builtin";
// sample:start (demo widgets of the sample Sílabo tour module; `npm run reset-content` removes these lines)
import { BinarySearchTrace } from "./samples/BinarySearchTrace";
import { ClassDiagram } from "./samples/ClassDiagram";
import { EigenExplorer } from "./samples/EigenExplorer";
import { MatrixTransform } from "./samples/MatrixTransform";
import { PatternSwitcher } from "./samples/PatternSwitcher";
import { SortRace } from "./samples/SortRace";
// sample:end

export const registry = {
  ...builtinWidgets,
  // sample:start
  BinarySearchTrace,
  ClassDiagram,
  EigenExplorer,
  MatrixTransform,
  PatternSwitcher,
  SortRace,
  // sample:end
  // MyWidget,
} as const;
