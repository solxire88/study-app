// LOCKED (engine zone).
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** The id in the address bar (#some-id), or "". */
export function hashId(): string {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return "";
  }
}

type Section = "lesson" | "quiz" | "td" | "tp" | "cheatsheet";

export const SECTION_LABELS: Record<Section, string> = {
  lesson: "Lesson",
  quiz: "Quiz",
  td: "TD",
  tp: "TP",
  cheatsheet: "Cheatsheet",
};

export function sectionHref(slug: string, section: Section): string {
  return section === "lesson" ? `/chapters/${slug}/` : `/chapters/${slug}/${section}/`;
}

export interface ChapterTab {
  key: "lesson" | "quiz" | "exercises" | "cheatsheet";
  label: string;
  href: string;
  match: (section: string | null) => boolean;
}

/** The four chapter tabs shared by the sidebar sub-nav and the mobile bottom bar. TD and TP share one tab. */
export function chapterTabs(ch: { slug: string; sections: Section[] }): ChapterTab[] {
  const hasTd = ch.sections.includes("td");
  const hasTp = ch.sections.includes("tp");
  const tabs: ChapterTab[] = [
    { key: "lesson", label: "Lesson", href: sectionHref(ch.slug, "lesson"), match: (s) => s === "lesson" },
    { key: "quiz", label: "Quiz", href: sectionHref(ch.slug, "quiz"), match: (s) => s === "quiz" },
  ];
  if (hasTd || hasTp) {
    tabs.push({
      key: "exercises",
      label: hasTd && hasTp ? "TD · TP" : hasTd ? "TD" : "TP",
      href: sectionHref(ch.slug, hasTd ? "td" : "tp"),
      match: (s) => s === "td" || s === "tp",
    });
  }
  tabs.push({ key: "cheatsheet", label: "Cheatsheet", href: sectionHref(ch.slug, "cheatsheet"), match: (s) => s === "cheatsheet" });
  return tabs;
}

/** "Lesson · Quiz · TD · TP · Cheatsheet" summary line for the home page. */
export function sectionSummary(sections: Section[]): string {
  return sections.map((s) => SECTION_LABELS[s]).join(" · ");
}
