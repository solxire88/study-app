// Thin route file: all logic lives in /engine. Do not edit when filling a module.
import { FormulasScreen } from "@/engine/screens/cheatsheet";

export const metadata = { title: "All formulas" };

export default function Page() {
  return <FormulasScreen />;
}
