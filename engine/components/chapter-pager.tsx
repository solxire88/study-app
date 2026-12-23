// LOCKED (engine zone). "Previous chapter / Next chapter" at the end of a chapter page. It stays on the same kind of
// page (quiz to quiz, TD to TD) and falls back to the lesson when the other chapter has no such page.
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getCheatsheet, getExercises, getModule, getQuiz, type SectionKind } from "@/engine/content/loader";
import { cn, sectionHref, SECTION_LABELS } from "@/engine/lib/utils";

function hasSection(slug: string, section: SectionKind): boolean {
  switch (section) {
    case "lesson":
      return true;
    case "quiz":
      return !!getQuiz(slug)?.questions.length;
    case "cheatsheet":
      return !!getCheatsheet(slug)?.body;
    default:
      return getExercises(slug, section) !== null;
  }
}

export function ChapterPager({ slug, section }: { slug: string; section: SectionKind }) {
  const { chapters } = getModule();
  const index = chapters.findIndex((c) => c.slug === slug);

  const link = (i: number, dir: "prev" | "next") => {
    const ch = chapters[i];
    if (!ch) return null;
    const target = hasSection(ch.slug, section) ? section : "lesson";
    const Icon = dir === "prev" ? ArrowLeft : ArrowRight;
    return (
      <Link
        href={sectionHref(ch.slug, target)}
        rel={dir}
        className={cn(
          "group flex min-h-16 min-w-0 items-center gap-3 rounded-xl border bg-background px-4 py-3 transition-[background-color,border-color] duration-150 ease-out hover:border-accent-border hover:bg-accent-faint",
          dir === "next" && "flex-row-reverse text-right sm:col-start-2",
        )}
      >
        <Icon className="size-[18px] shrink-0 text-muted-foreground transition-colors duration-150 group-hover:text-accent" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-[12.5px] text-muted-foreground">
            {dir === "prev" ? "Previous" : "Next"} chapter · {SECTION_LABELS[target]}
          </span>
          <span className="block text-[14px] leading-snug font-semibold">{ch.title}</span>
        </span>
      </Link>
    );
  };

  if (chapters.length < 2) return null;
  return (
    <nav aria-label="Previous and next chapter" className="mt-10 grid gap-3 sm:grid-cols-2" data-print-hide>
      {link(index - 1, "prev")}
      {link(index + 1, "next")}
    </nav>
  );
}
