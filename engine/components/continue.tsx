"use client";
// LOCKED (engine zone). Remembers the last page and section on this device, and offers it on the home page.
import { useCallback, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, History } from "lucide-react";
import { useNav } from "./nav-context";
import { useActiveRoute } from "./use-active-route";
import type { NavData } from "@/engine/content/loader";
import { usePersisted, writeKey } from "@/engine/lib/persisted";
import { hashId, SECTION_LABELS } from "@/engine/lib/utils";

const MODULE_PAGES: Record<string, string> = { "/exam/": "Exam", "/cards/": "Cards", "/formulas/": "All formulas" };

interface Place {
  path: string;
  /** Element or exercise id, "" for the top of the page. */
  hash: string;
  /** Heading or exercise title, "" when unknown. */
  label: string;
}

/** Returns a function that stores the current page with a section inside it. */
export function useRememberPlace() {
  const { storageKey } = useNav();
  const { path } = useActiveRoute();
  return useCallback(
    (hash = "", label = "") => {
      const place: Place = { path, hash, label };
      writeKey(`${storageKey}:last`, JSON.stringify(place), true);
    },
    [storageKey, path],
  );
}

/** Title and section name of a page, or null when it is not part of the module (any more). */
function describe(path: string, { chapters }: NavData): { title: string; section: string } | null {
  if (MODULE_PAGES[path]) return { title: MODULE_PAGES[path], section: "" };
  for (const ch of chapters) {
    const section = ch.sections.find((s) => path === `/chapters/${ch.slug}/${s === "lesson" ? "" : `${s}/`}`);
    if (section) return { title: ch.title, section: SECTION_LABELS[section] };
  }
  return null;
}

/** Mounted once in the layout: every page except the home page becomes the last visited page. */
export function RememberPage() {
  const nav = useNav();
  const { path } = useActiveRoute();
  const remember = useRememberPlace();
  useEffect(() => {
    if (describe(path, nav)) remember(hashId());
  }, [path, nav, remember]);
  return null;
}

function parse(raw: string): Place | null {
  try {
    const v = JSON.parse(raw) as Partial<Place>;
    if (typeof v?.path !== "string") return null;
    return { path: v.path, hash: typeof v.hash === "string" ? v.hash : "", label: typeof v.label === "string" ? v.label : "" };
  } catch {
    return null;
  }
}

export function ContinueRow() {
  const nav = useNav();
  const [raw] = usePersisted(`${nav.storageKey}:last`);
  const place = raw ? parse(raw) : null;
  const page = place && describe(place.path, nav);
  if (!place || !page) return null;
  const detail = [page.section, place.label].filter(Boolean).join(" · ");
  return (
    <Link
      href={`${place.path}${place.hash ? `#${encodeURIComponent(place.hash)}` : ""}`}
      className="group mb-4 flex min-h-14 animate-fade-in items-center gap-3.5 rounded-[14px] border bg-background px-5 py-3 transition-[background-color,border-color] duration-150 ease-out hover:border-accent-border hover:bg-accent-faint"
    >
      <History className="size-[22px] shrink-0 text-accent" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold">Continue: {page.title}</span>
        {detail ? <span className="block truncate text-[12.5px] text-muted-foreground">{detail}</span> : null}
      </span>
      <ArrowRight className="size-[18px] shrink-0 text-muted-foreground transition-colors duration-150 group-hover:text-accent" aria-hidden="true" />
    </Link>
  );
}
