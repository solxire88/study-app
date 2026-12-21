// LOCKED (engine zone). Route helpers shared by the thin files in /app.
// Every route file under /app only re-exports from here, so /app never needs editing either.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapterRef, getChapterSections, getModule, type SectionKind } from "@/engine/content/loader";
import { SECTION_LABELS } from "@/engine/lib/utils";
import { LessonScreen } from "@/engine/screens/lesson";
import { QuizScreen } from "@/engine/screens/quiz";
import { ExerciseScreen } from "@/engine/screens/exercises";
import { CheatsheetScreen } from "@/engine/screens/cheatsheet";

export type ChapterParams = { params: Promise<{ slug: string }> };

/** Static export needs at least one param; "_" renders a 404, is never linked, and scripts/postbuild.mjs deletes it from /out. */
const PLACEHOLDER = "_";

function staticParams(section: SectionKind) {
  return () => {
    const slugs = getModule()
      .chapters.map((c) => c.slug)
      .filter((slug) => getChapterSections(slug).includes(section));
    return (slugs.length ? slugs : [PLACEHOLDER]).map((slug) => ({ slug }));
  };
}

function metadata(section: SectionKind) {
  return async ({ params }: ChapterParams): Promise<Metadata> => {
    const { slug } = await params;
    const ref = getChapterRef(slug);
    if (!ref) return {};
    return { title: section === "lesson" ? ref.title : `${SECTION_LABELS[section]} · ${ref.title}` };
  };
}

function resolve(slug: string, section: SectionKind) {
  if (!getChapterRef(slug) || !getChapterSections(slug).includes(section)) notFound();
}

function page(section: SectionKind) {
  return async function ChapterPage({ params }: ChapterParams) {
    const { slug } = await params;
    resolve(slug, section);
    switch (section) {
      case "lesson":
        return <LessonScreen slug={slug} />;
      case "quiz":
        return <QuizScreen slug={slug} />;
      case "td":
      case "tp":
        return <ExerciseScreen slug={slug} kind={section} />;
      case "cheatsheet":
        return <CheatsheetScreen slug={slug} />;
    }
  };
}

export function chapterRoute(section: SectionKind) {
  return { Page: page(section), generateStaticParams: staticParams(section), generateMetadata: metadata(section) };
}
