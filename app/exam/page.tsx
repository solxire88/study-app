// Thin route file: all logic lives in /engine. Do not edit when filling a module.
import { ExamScreen } from "@/engine/screens/exercises";

export const metadata = { title: "Exam" };

export default function Page() {
  return <ExamScreen />;
}
