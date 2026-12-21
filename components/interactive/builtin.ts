// TEMPLATE-OWNED. The widgets every module gets. `npm run update-engine` overwrites this file and the files it
// imports, so do not edit them in a module clone: add your own widgets to registry.ts instead.
// To share a widget with every future module, add it here in the template repo.
import { CodePlayground } from "./CodePlayground";
import { MathBlock } from "./MathBlock";
import { Step, StepReveal } from "./StepReveal";

export const builtinWidgets = {
  CodePlayground,
  MathBlock,
  StepReveal,
  Step,
} as const;
