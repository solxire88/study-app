// LOCKED (engine zone). Home: featured tiles + chapter list.
import Link from "next/link";
import { BookMarked, ClipboardCheck, Layers } from "lucide-react";
import { getCards, getModule, getNav } from "@/engine/content/loader";
import { getExamSources } from "./exercises";
import { ChapterDoneMark } from "@/engine/components/actions";
import { ContinueRow } from "@/engine/components/continue";
import { capsClass } from "@/engine/components/page-header";
import { cn, sectionSummary } from "@/engine/lib/utils";

export function HomeScreen() {
  const nav = getNav();
  const mod = getModule();
  const examCount = getExamSources().reduce((n, s) => n + s.set.exercises.length, 0);
  const cardCount = mod.chapters.reduce((n, c) => n + (getCards(c.slug)?.cards.length ?? 0), 0);

  return (
    <div className="mx-auto max-w-[920px] px-5 py-8 sm:px-8 lg:px-[52px] lg:py-10">
      <h1 className="text-[1.625rem] font-bold tracking-[-0.02em] sm:text-[1.8125rem]">{mod.title}</h1>
      <p className="mt-2.5 mb-[26px] max-w-[620px] text-[15px] leading-[1.55] text-muted-foreground">
        Lessons, quizzes, TDs, TPs, exam exercises and cheatsheets — the whole module in one place. A TD is an exercise sheet to solve on paper; a TP is a practical lab.
      </p>

      <ContinueRow />

      <div className="mb-[30px] grid gap-4 md:grid-cols-3">
        <Link
          href="/exam/"
          className="flex min-h-[72px] items-center gap-3.5 rounded-[14px] bg-accent px-5 py-[18px] text-accent-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-accent/90 active:scale-[0.99]"
        >
          <ClipboardCheck className="size-[22px] shrink-0" aria-hidden="true" />
          <span>
            <span className="block text-[15px] font-semibold">Exam</span>
            <span className="block text-[12.5px] opacity-90">
              {examCount > 0 ? `${examCount} exercise${examCount > 1 ? "s" : ""} with step-by-step solutions` : "Exercises with step-by-step solutions"}
            </span>
          </span>
        </Link>
        <Link
          href="/formulas/"
          className="flex min-h-[72px] items-center gap-3.5 rounded-[14px] border border-accent-border bg-accent-soft px-5 py-[18px] transition-[border-color,transform] duration-150 ease-out hover:border-accent active:scale-[0.99]"
        >
          <BookMarked className="size-[22px] shrink-0 text-accent" aria-hidden="true" />
          <span>
            <span className="block text-[15px] font-semibold">All formulas</span>
            <span className="block text-[12.5px] text-muted-foreground">Every chapter cheatsheet on one page</span>
          </span>
        </Link>
        <Link
          href="/cards/"
          className="flex min-h-[72px] items-center gap-3.5 rounded-[14px] border border-accent-border bg-accent-soft px-5 py-[18px] transition-[border-color,transform] duration-150 ease-out hover:border-accent active:scale-[0.99]"
        >
          <Layers className="size-[22px] shrink-0 text-accent" aria-hidden="true" />
          <span>
            <span className="block text-[15px] font-semibold">Cards</span>
            <span className="block text-[12.5px] text-muted-foreground">
              {cardCount > 0 ? `${cardCount} flashcard${cardCount > 1 ? "s" : ""} for the whole module` : "Flashcards for the whole module"}
            </span>
          </span>
        </Link>
      </div>

      <div className="mb-3.5 flex items-baseline justify-between">
        <h2 className={capsClass}>Chapters</h2>
        <span className="text-[12.5px] text-muted-foreground">
          {nav.chapters.length} chapter{nav.chapters.length === 1 ? "" : "s"}
        </span>
      </div>

      <ol className="space-y-[9px]">
        {nav.chapters.map((ch) => (
          <li key={ch.slug}>
            <Link
              href={`/chapters/${ch.slug}/`}
              className={cn(
                "group flex min-h-16 items-center gap-4 rounded-xl border bg-background px-[18px] py-[13px] transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-accent-border hover:bg-accent-faint active:scale-[0.995]",
              )}
            >
              <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-accent-soft text-[13.5px] font-semibold text-accent tabular-nums">
                {String(ch.number).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-semibold">{ch.title}</span>
                <span className="mt-0.5 block text-[12.5px] text-muted-foreground">{sectionSummary(ch.sections)}</span>
              </span>
              <ChapterDoneMark slug={ch.slug} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

