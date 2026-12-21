// EXTENSION ZONE. Maps the tag name used in MDX -> widget component.
// Built-in widgets come from ./builtin (template-owned, refreshed by `npm run update-engine`).
// To add a widget for this module: create components/interactive/<Name>.tsx, import it here, add one line below.
import { builtinWidgets } from "./builtin";
// sample:start (demo widgets of the sample Deep Learning module; `npm run reset-content` removes these lines)
import { BackpropGraph } from "./samples/BackpropGraph";
import { DecisionBoundary } from "./samples/DecisionBoundary";
import { GradientDescentLab } from "./samples/GradientDescentLab";
import { LossContour } from "./samples/LossContour";
import { NeuronPlayground } from "./samples/NeuronPlayground";
// sample:end

export const registry = {
  ...builtinWidgets,
  // sample:start
  BackpropGraph,
  DecisionBoundary,
  GradientDescentLab,
  LossContour,
  NeuronPlayground,
  // sample:end
  // MyWidget,
} as const;
