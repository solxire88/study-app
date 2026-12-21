"use client";
// LOCKED (engine zone). Small client-side pieces that read/write progress or call browser APIs.
import { Check, ChevronRight, Printer } from "lucide-react";
import { Button } from "@/engine/ui/button";
import { useProgress } from "@/engine/lib/progress";

export function MarkDoneButton({ slug }: { slug: string }) {
  const { isDone, setDone } = useProgress();
  const done = isDone(slug);
  return (
    <Button variant={done ? "soft" : "outline"} aria-pressed={done} onClick={() => setDone(slug, !done)}>
      <Check aria-hidden="true" className={done ? "" : "opacity-50"} />
      {done ? "Chapter done" : "Mark chapter as done"}
    </Button>
  );
}

/** Green check when the chapter is done, otherwise a chevron (home page rows). */
export function ChapterDoneMark({ slug }: { slug: string }) {
  const { isDone } = useProgress();
  return isDone(slug) ? (
    <span className="flex size-[22px] shrink-0 animate-fade-in items-center justify-center rounded-full bg-correct-soft" aria-label="Done">
      <Check className="size-[13px] text-correct" strokeWidth={3} aria-hidden="true" />
    </span>
  ) : (
    <ChevronRight
      className="size-[18px] shrink-0 text-muted-foreground transition-[color,transform] duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-accent"
      aria-hidden="true"
    />
  );
}

export function PrintButton() {
  return (
    <Button variant="outline" onClick={() => window.print()}>
      <Printer aria-hidden="true" />
      Print / PDF
    </Button>
  );
}
