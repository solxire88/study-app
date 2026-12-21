// Thin route file: all logic lives in /engine. Do not edit when filling a module.
import { CardsScreen } from "@/engine/screens/cards";

export const metadata = { title: "Cards" };

export default function Page() {
  return <CardsScreen />;
}
